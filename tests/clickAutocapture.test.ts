import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { TITLE_SETTLE_MS } from '../src/autocapture'
import Client from '../src/Client'
import { FLUSH_INTERVAL_MS } from '../src/EventQueue'
import type { QueuedEvent } from '../src/EventQueue'
import { describeClick } from '../src/elements'
import { MASKED } from '../src/privacy'
import { endSession } from '../src/session'

type ClientParams = ConstructorParameters<typeof Client>[0]

let fetchMock: ReturnType<typeof vi.fn>
let clients: Client[] = []

function sentEvents(): QueuedEvent[] {
  return fetchMock.mock.calls.flatMap(([ , init ]) => JSON.parse(init.body).variables.input.events)
}

function clicks(): QueuedEvent[] {
  return sentEvents().filter((event) => event.event === '$autocapture')
}

function makeClient(autocapture: ClientParams['autocapture'] = { clicks: true }, params: Partial<ClientParams> = {}): Client {
  const client = new Client({ publicKey: 'pk_test', targetEnvironment: 'test', autocapture, ...params })
  clients.push(client)
  return client
}

function render(html: string): void {
  document.body.innerHTML = html
}

function click(selector: string): void {
  document.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
}

async function flushTimers(): Promise<void> {
  await vi.advanceTimersByTimeAsync(TITLE_SETTLE_MS + FLUSH_INTERVAL_MS)
}

// jsdom has no isContentEditable; browsers resolve it from the nearest contenteditable value.
const nativeContentEditable = 'isContentEditable' in HTMLElement.prototype

function shimContentEditable(prototype: HTMLElement): void {
  if ('isContentEditable' in prototype) return
  Object.defineProperty(prototype, 'isContentEditable', {
    configurable: true,
    get() {
      for (let node: Element | null = this; node; node = node.parentElement) {
        const value = node.getAttribute('contenteditable')?.toLowerCase()
        if (value === '' || value === 'true' || value === 'plaintext-only') return true
        if (value === 'false') return false
      }
      return false
    },
  })
}

beforeAll(() => shimContentEditable(HTMLElement.prototype))

afterAll(() => {
  if (!nativeContentEditable) delete (HTMLElement.prototype as { isContentEditable?: boolean }).isContentEditable
})

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
  endSession()
  window.history.replaceState(null, '', '/start')
  document.title = ''
  document.body.innerHTML = ''
  fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: { trackEvents: { success: true } } }) })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  clients.forEach((client) => client.stopAutocapture())
  clients = []
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('click autocapture', () => {
  it('credits a click on a nested node to the button around it', async () => {
    render(`
      <main class="page">
        <section id="plans" class="card">
          <button id="buy" class="btn btn-primary" type="button" data-plan="pro"><span>Buy   now</span></button>
        </section>
      </main>
    `)
    makeClient()
    click('#buy span')
    await flushTimers()

    const [ event ] = clicks()
    expect(event.data).toEqual({
      eventType: 'click',
      tagName: 'button',
      text: 'Buy now',
      elementId: 'buy',
      type: 'button',
      classes: [ 'btn', 'btn-primary' ],
      dataAttributes: { 'data-plan': 'pro' },
      selector: 'main.page > section#plans.card > button#buy.btn.btn-primary',
      path: '/start',
    })
    expect(event.systemContext.page.path).toBe('/start')
    expect(event.systemContext.sessionId).toEqual(expect.any(String))
  })

  it('records links with their masked target', async () => {
    render('<a href="/pricing?gclid=abc&plan=pro">Pricing</a>')
    makeClient({ clicks: true }, { maskPersonalDataProperties: true })
    click('a')
    await flushTimers()

    expect(clicks()[0].data).toMatchObject({
      tagName: 'a',
      text: 'Pricing',
      href: `http://localhost:3000/pricing?gclid=${MASKED}&plan=pro`,
    })
  })

  it('names icon buttons by their aria-label and leaves out javascript: links', async () => {
    render('<a href="javascript:void(0)" aria-label="Close"><svg></svg></a>')
    makeClient()
    click('svg')
    await flushTimers()

    const [ event ] = clicks()
    expect(event.data).toMatchObject({ tagName: 'a', ariaLabel: 'Close' })
    expect(event.data).not.toHaveProperty('href')
    expect(event.data).not.toHaveProperty('text')
  })

  it('ignores clicks on anything that is not interactive', async () => {
    render('<div><p id="copy">Some text</p></div>')
    makeClient()
    click('#copy')
    await flushTimers()

    expect(clicks()).toEqual([])
  })

  it('captures elements marked with data-dx-capture and role=button', async () => {
    render('<div data-dx-capture id="card">Card</div><div role="button" id="fake">Fake</div>')
    makeClient()
    click('#card')
    click('#fake')
    await flushTimers()

    expect(clicks().map((event) => event.data.elementId)).toEqual([ 'card', 'fake' ])
  })

  it('skips anything inside dx-no-capture or data-dx-no-capture', async () => {
    render(`
      <div class="dx-no-capture"><button id="a">A</button></div>
      <section data-dx-no-capture><button id="b">B</button></section>
    `)
    makeClient()
    click('#a')
    click('#b')
    await flushTimers()

    expect(clicks()).toEqual([])
  })

  it('never records what was typed into a field', async () => {
    render(`
      <input id="check" type="checkbox" name="terms" value="secret-value">
      <input id="send" type="submit" value="Send">
      <input id="email" type="email" value="person@example.test">
    `)
    makeClient()
    click('#check')
    click('#send')
    click('#email')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data).toEqual([
      expect.objectContaining({ tagName: 'input', type: 'checkbox', name: 'terms' }),
      expect.objectContaining({ tagName: 'input', type: 'submit', text: 'Send' }),
    ])
    expect(JSON.stringify(data)).not.toContain('secret-value')
  })

  it('drops every value that looks like a card or social security number', async () => {
    render(`
      <button id="text">Pay with 4242 4242 4242 4242</button>
      <input id="value" type="submit" value="4242 4242 4242 4242">
      <button id="label" aria-label="Card 4242-4242-4242-4242"></button>
      <button id="title" title="SSN 123-45-6789"></button>
      <button id="data" name="123-45-6789" data-card="4242424242424242">Go</button>
      <button id="long">${'Lorem ipsum '.repeat(21)}4242 4242 4242 4242</button>
    `)
    makeClient()
    for (const id of [ 'text', 'value', 'label', 'title', 'data', 'long' ]) click(`#${id}`)
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'text', 'value', 'label', 'title', 'data', 'long' ])
    expect(JSON.stringify(data)).not.toMatch(/4242|123-45-6789/)
    expect(data[4]).toMatchObject({ text: 'Go' })
  })

  it('sends no text or aria-label from a clickable holding opted-out content, a field or an editable region', async () => {
    render(`
      <button id="pay" aria-label="Pay Jane Doe" title="Jane Doe">Pay <span class="dx-no-capture">Jane Doe</span></button>
      <button id="save"><b>Sa</b>ve <span data-dx-no-capture>Jane Doe</span><div>now</div></button>
      <div role="button" id="edit">Edit <span contenteditable>Jane Doe</span></div>
      <div role="button" id="pick">Pick <select><option>Jane Doe</option></select></div>
      <div role="button" id="note">Note <textarea>Jane Doe</textarea></div>
      <button id="split">4242 4242 <div class="dx-no-capture">x</div>4242 4242</button>
      <button id="plain">Save <span contenteditable="FALSE">draft</span></button>
    `)
    makeClient()
    for (const id of [ 'pay', 'save', 'edit', 'pick', 'note', 'split', 'plain' ]) click(`#${id}`)
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'pay', 'save', 'edit', 'pick', 'note', 'split', 'plain' ])
    expect(data.map((element) => element.text)).toEqual([ ...Array(6).fill(undefined), 'Save draft' ])
    expect(JSON.stringify(data)).not.toMatch(/Jane|4242/)
  })

  it('sends no text or aria-label when a descendant is slotted into an opted-out wrapper inside a shadow root', async () => {
    const renderSlotted = () => {
      render('<button id="slotted" data-dx-capture-text aria-label="Open Jane Doe"><x-wrap><span>Jane Doe</span></x-wrap></button>')
      document.querySelector('x-wrap')!.attachShadow({ mode: 'open' }).innerHTML = '<div data-dx-no-capture><slot></slot></div>'
    }
    renderSlotted()
    makeClient()
    click('#slotted')
    await flushTimers()
    clients[0].stopAutocapture()
    renderSlotted()
    makeClient({ clicks: true, maskAllText: true })
    click('#slotted')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'slotted', 'slotted' ])
    for (const element of data) {
      expect(element).not.toHaveProperty('text')
      expect(element).not.toHaveProperty('ariaLabel')
    }
  })

  it('sends no text or aria-label for content slotted into a clickable inside a shadow root', async () => {
    render(`
      <x-shell id="opted"><span class="dx-no-capture">Jane Doe</span></x-shell>
      <x-shell id="field"><input value="Jane Doe"></x-shell>
      <x-shell id="plain"><b>Visit</b></x-shell>
    `)
    const roots = Array.from(document.querySelectorAll('x-shell')).map((host) => {
      const root = host.attachShadow({ mode: 'open' })
      root.innerHTML = '<button aria-label="Open">Open <span><slot></slot></span></button>'
      return root
    })
    makeClient()
    for (const root of roots) root.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data).toHaveLength(3)
    for (const element of data.slice(0, 2)) {
      expect(element).not.toHaveProperty('text')
      expect(element).not.toHaveProperty('ariaLabel')
    }
    expect(data[2]).toMatchObject({ text: 'Open', ariaLabel: 'Open' })
  })

  it('charges shared slot ancestry once against the scan budget', async () => {
    render(`<button id="many" aria-label="Open">Open <x-list>${'<span></span>'.repeat(1500)}</x-list></button>`)
    document.querySelector('x-list')!.attachShadow({ mode: 'open' }).innerHTML = '<div><div><div><slot></slot></div></div></div>'
    makeClient()
    click('#many')
    await flushTimers()

    expect(clicks()[0].data).toMatchObject({ text: 'Open', ariaLabel: 'Open' })
  })

  it('sends no text or aria-label for a clicked element that is itself editable', async () => {
    render(`
      <div contenteditable>
        <input id="value" type="button" value="Jane Doe" aria-label="Jane Doe">
        <button id="opted" data-dx-capture-text title="Jane Doe">Jane Doe</button>
      </div>
    `)
    makeClient()
    click('#value')
    click('#opted')
    clients[0].stopAutocapture()
    makeClient({ clicks: true, maskAllText: true })
    click('#opted')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'value', 'opted', 'opted' ])
    expect(JSON.stringify(data)).not.toContain('Jane')
  })

  it('checks nodes adopted from an iframe, whose prototypes belong to that frame', async () => {
    const frame = document.createElement('iframe')
    document.body.appendChild(frame)
    const frameWindow = frame.contentWindow as Window & typeof globalThis
    shimContentEditable(frameWindow.HTMLElement.prototype)
    const source = frame.contentDocument!.createElement('div')
    source.innerHTML = `
      <div contenteditable><button id="edited" aria-label="Jane Doe">Jane Doe</button></div>
      <button id="opted" aria-label="Pay">Pay <span data-dx-no-capture>Jane Doe</span></button>
      <button id="plain">Visit</button>
    `
    const container = document.createElement('section')
    container.append(...Array.from(source.childNodes))
    document.body.appendChild(container)
    expect(container.querySelector('#edited') instanceof HTMLElement).toBe(false)
    makeClient()
    for (const id of [ 'edited', 'opted', 'plain' ]) click(`#${id}`)
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'edited', 'opted', 'plain' ])
    expect(data[2]).toMatchObject({ text: 'Visit' })
    expect(JSON.stringify(data)).not.toMatch(/Jane|Pay/)
  })

  it('charges shadow roots, empty ones included, against the scan budget', async () => {
    render(`
      <button id="over" aria-label="Open">Open${'<x-host></x-host>'.repeat(1000)}</button>
      <button id="fits" aria-label="Open">Open${'<x-host></x-host>'.repeat(999)}</button>
    `)
    document.querySelectorAll('x-host').forEach((host) => host.attachShadow({ mode: 'open' }))
    makeClient()
    click('#over')
    click('#fits')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data[0]).not.toHaveProperty('text')
    expect(data[0]).not.toHaveProperty('ariaLabel')
    expect(data[1]).toMatchObject({ text: 'Open', ariaLabel: 'Open' })
  })

  it('fails closed on a slot assigned more nodes than the scan budget', async () => {
    render(`<x-many>${'<span></span>'.repeat(3000)}</x-many>`)
    const root = document.querySelector('x-many')!.attachShadow({ mode: 'open' })
    root.innerHTML = '<button aria-label="Open">Open <slot></slot></button>'
    makeClient()
    root.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()

    const [ event ] = clicks()
    expect(event.data).toMatchObject({ tagName: 'button' })
    expect(event.data).not.toHaveProperty('text')
    expect(event.data).not.toHaveProperty('ariaLabel')
  })

  it('follows forwarded slots one assignment at a time, and counts fallback content where text comes from textContent', async () => {
    render(`
      <x-outer><span class="dx-no-capture">Jane Doe</span></x-outer>
      <x-outer><input value="Jane Doe"></x-outer>
      <x-outer><b>Visit</b></x-outer>
      <x-fallback></x-fallback>
      <x-fallback><b>Visit</b></x-fallback>
    `)
    const buttons = [
      ...Array.from(document.querySelectorAll('x-outer')).map((outer) => {
        const outerRoot = outer.attachShadow({ mode: 'open' })
        outerRoot.innerHTML = '<x-inner><slot></slot></x-inner>'
        const innerRoot = outerRoot.querySelector('x-inner')!.attachShadow({ mode: 'open' })
        innerRoot.innerHTML = '<button aria-label="Open">Open <slot></slot></button>'
        return innerRoot.querySelector('button')!
      }),
      ...Array.from(document.querySelectorAll('x-fallback')).map((host) => {
        const root = host.attachShadow({ mode: 'open' })
        root.innerHTML = '<button aria-label="Open">Open <slot><input value="Jane Doe"></slot></button>'
        return root.querySelector('button')!
      }),
    ]
    makeClient()
    for (const button of buttons) button.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data).toHaveLength(5)
    for (const index of [ 0, 1, 3, 4 ]) {
      expect(data[index]).not.toHaveProperty('text')
      expect(data[index]).not.toHaveProperty('ariaLabel')
    }
    expect(data[2]).toMatchObject({ text: 'Open', ariaLabel: 'Open' })
  })

  it('never sends the fallback text of a slot with an assigned icon', async () => {
    const renderIconButton = () => {
      render('<x-icon-button><svg class="icon"></svg></x-icon-button>')
      const root = document.querySelector('x-icon-button')!.attachShadow({ mode: 'open' })
      root.innerHTML = '<button data-dx-capture-text><slot><span data-dx-no-capture>Jane Doe</span></slot></button>'
      return root.querySelector('button')!
    }
    makeClient()
    renderIconButton().dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()
    clients[0].stopAutocapture()
    makeClient({ clicks: true, maskAllText: true })
    renderIconButton().dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data).toHaveLength(2)
    expect(JSON.stringify(data)).not.toContain('Jane')
  })

  it('takes text only from innerText where it exists, and checks slot fallback even when something is assigned', async () => {
    // Stands in for innerText: without data-rendered it returns raw text, as browsers do for a button that is not rendered.
    Object.defineProperty(HTMLElement.prototype, 'innerText', {
      configurable: true,
      get() {
        return this.dataset.rendered ?? this.textContent
      },
    })
    try {
      vi.resetModules()
      const { default: FreshClient } = await import('../src/Client')
      render(`
        <x-icon-button><svg class="icon"></svg></x-icon-button>
        <x-fallback><b>Visit</b></x-fallback>
      `)
      const iconRoot = document.querySelector('x-icon-button')!.attachShadow({ mode: 'open' })
      iconRoot.innerHTML = '<button><slot><span data-dx-no-capture>Jane Doe</span></slot></button>'
      const fallbackRoot = document.querySelector('x-fallback')!.attachShadow({ mode: 'open' })
      fallbackRoot.innerHTML = '<button data-rendered="Open Visit">Open <slot><input value="Jane Doe"></slot></button>'
      const client = new FreshClient({ publicKey: 'pk_test', targetEnvironment: 'test', autocapture: { clicks: true } })
      for (const root of [ iconRoot, fallbackRoot ]) {
        root.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
      }
      await flushTimers()
      client.stopAutocapture()
    } finally {
      delete (HTMLElement.prototype as { innerText?: string }).innerText
    }

    const data = clicks().map((event) => event.data)
    expect(data).toHaveLength(2)
    expect(data[0]).not.toHaveProperty('text')
    expect(data[1]).not.toHaveProperty('text')
    expect(JSON.stringify(data)).not.toContain('Jane')
  })

  it('walks the subtree of a shadow ancestor first reached through slot ancestry', async () => {
    const renderCard = () => {
      render('<button id="open" aria-label="Open Jane Doe" data-dx-capture-text>Open <x-card><b>Visit</b></x-card></button>')
      document.querySelector('x-card')!.attachShadow({ mode: 'open' }).innerHTML = (
        '<div><section><slot></slot><span data-dx-no-capture>Jane Doe</span></section></div>'
      )
    }
    renderCard()
    makeClient()
    click('#open')
    await flushTimers()
    clients[0].stopAutocapture()
    renderCard()
    makeClient({ clicks: true, maskAllText: true })
    click('#open')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'open', 'open' ])
    for (const element of data) {
      expect(element).not.toHaveProperty('text')
      expect(element).not.toHaveProperty('ariaLabel')
    }
  })

  it('records svg links that only have xlink:href', async () => {
    render('<svg><a id="docs" xlink:href="/docs"><text>Docs</text></a></svg>')
    makeClient()
    click('#docs text')
    await flushTimers()

    expect(clicks()[0].data).toMatchObject({ tagName: 'a', elementId: 'docs', href: 'http://localhost:3000/docs' })
  })

  it('leaves out the position of an element past the sibling count limit in a structural selector', async () => {
    render(`<ul>${'<li><button>Row</button></li>'.repeat(1002)}</ul>`)
    makeClient({ clicks: true, maskAllElementAttributes: true })
    const buttons = document.querySelectorAll('button')
    buttons[999].dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    buttons[1001].dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()

    expect(clicks().map((event) => event.data.selector)).toEqual([
      'ul:nth-of-type(1) > li:nth-of-type(1000) > button:nth-of-type(1)',
      'ul:nth-of-type(1) > li > button:nth-of-type(1)',
    ])
  })

  it('reads forms through native accessors, so named controls cannot shadow them, in any frame', async () => {
    const members = [
      'nodeType', 'namespaceURI', 'localName', 'tagName', 'id', 'classList', 'getAttribute', 'hasAttribute', 'attributes',
      'parentNode', 'parentElement', 'firstChild', 'nextSibling', 'previousSibling', 'shadowRoot', 'assignedSlot',
      'isContentEditable', 'textContent',
    ]
    const controls = members.map((member) => `<input type="hidden" name="${member}">`).join('')
    // jsdom does not expose a form's named controls as properties the way browsers do, so own properties stand in.
    const shadowMembers = (form: Element) => {
      for (const member of members) {
        Object.defineProperty(form, member, { configurable: true, get: () => form.querySelector(`[name="${member}"]`) })
      }
    }
    const frame = document.createElement('iframe')
    document.body.appendChild(frame)
    const adopted = frame.contentDocument!.createElement('form')
    adopted.id = 'adopted'
    adopted.setAttribute('name', 'adopted')
    adopted.innerHTML = controls
    render(`
      <form id="local" name="local">${controls}</form>
      <div role="button" id="wrap" aria-label="Open">Open <form id="inner">${controls}<span data-dx-no-capture>Jane Doe</span></form></div>
    `)
    document.body.appendChild(adopted)
    for (const form of Array.from(document.querySelectorAll('form'))) shadowMembers(form)
    expect(adopted instanceof HTMLElement).toBe(false)
    makeClient()
    for (const id of [ 'local', 'adopted' ]) {
      document.getElementById(id)!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    }
    click('#wrap')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data).toEqual([
      { eventType: 'submit', tagName: 'form', elementId: 'local', name: 'local', selector: 'form#local', path: '/start' },
      { eventType: 'submit', tagName: 'form', elementId: 'adopted', name: 'adopted', selector: 'form#adopted', path: '/start' },
      { eventType: 'click', tagName: 'div', elementId: 'wrap', role: 'button', selector: 'div#wrap', path: '/start' },
    ])
  })

  it('resolves an svg link from its href attribute', async () => {
    render('<svg><a id="docs" href="/docs"><text>Docs</text></a></svg>')
    Object.defineProperty(document.getElementById('docs')!, 'href', { value: { baseVal: '/docs', animVal: '/docs' } })
    const errors = vi.fn()
    window.addEventListener('error', errors)
    makeClient()
    click('#docs text')
    await flushTimers()
    window.removeEventListener('error', errors)

    expect(errors).not.toHaveBeenCalled()
    expect(clicks()[0].data).toMatchObject({ tagName: 'a', elementId: 'docs', href: 'http://localhost:3000/docs', text: 'Docs' })
  })

  it('drops an event whose description fails instead of throwing into the page', () => {
    render('<a id="go" href="/pricing">Go</a>')
    const results: unknown[] = []
    const listener = (event: Event) => results.push(describeClick(event, () => { throw new Error('mask failed') }))
    document.addEventListener('click', listener)
    click('#go')
    document.removeEventListener('click', listener)

    expect(results).toEqual([ null ])
  })

  it('sends no text from a clickable too large to check', async () => {
    render(`<button id="big">Open ${'<span></span>'.repeat(1999)}</button><button id="fits">Open ${'<span></span>'.repeat(1998)}</button>`)
    makeClient()
    click('#big')
    click('#fits')
    await flushTimers()

    expect(clicks().map((event) => event.data.text)).toEqual([ undefined, 'Open' ])
  })

  it('sends no text for an svg button inside an editable region', async () => {
    render('<div contenteditable><svg id="icon" role="button"><text>Jane Doe</text></svg></div>')
    makeClient()
    click('#icon')
    await flushTimers()

    const [ event ] = clicks()
    expect(event.data).toMatchObject({ tagName: 'svg', elementId: 'icon', role: 'button' })
    expect(event.data).not.toHaveProperty('text')
  })

  it('drops ids and class names that look like card or social security numbers', async () => {
    render(`
      <section id="123-45-6789" class="list 4242-4242-4242-4242">
        <button id="ref-4242-4242-4242-4242" class="btn 123-45-6789 row">Go</button>
      </section>
    `)
    makeClient()
    click('button')
    await flushTimers()

    const [ event ] = clicks()
    expect(event.data).toEqual({
      eventType: 'click',
      tagName: 'button',
      text: 'Go',
      classes: [ 'btn', 'row' ],
      selector: 'section.list > button.btn.row',
      path: '/start',
    })
  })

  it('never records the label of a field named like a card, password or one-time code field', async () => {
    const sensitive = [
      'cc_number', 'ccNumber', 'CCNumber', 'otp_code', 'otp', 'pin', 'cvv', 'ssn', 'password', 'newPassword2',
      'passcode', 'card_number', 'social_security_number', 'step2otpCode', 'oneTimeCode', 'one_time_code',
    ]
    const ordinary = [ 'discard-changes', 'spinner', 'cc-recipients', 'shipping', 'one-time-offer', 'step2' ]
    render([ ...sensitive, ...ordinary ]
      .map((name) => `<input id="f-${name}" type="submit" name="${name}" value="Label ${name}" aria-label="Aria ${name}">`)
      .join(''))
    makeClient()
    for (const name of [ ...sensitive, ...ordinary ]) click(`#f-${name}`)
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ ...sensitive, ...ordinary ].map((name) => `f-${name}`))
    for (const element of data.slice(0, sensitive.length)) {
      expect(element).not.toHaveProperty('text')
      expect(element).not.toHaveProperty('ariaLabel')
    }
    for (const [ index, name ] of ordinary.entries()) {
      expect(data[sensitive.length + index]).toMatchObject({ text: `Label ${name}`, ariaLabel: `Aria ${name}` })
    }
  })

  it('judges fields by their id and standard autocomplete values, and never records a select or textarea', async () => {
    render(`
      <input id="userPin" type="button" value="Jane Doe">
      <input id="csc" type="button" autocomplete="cc-csc" value="Jane Doe">
      <input id="new" type="button" autocomplete="section-a new-password" value="Jane Doe" title="Jane Doe">
      <input id="saveCard" type="checkbox" aria-label="Jane Doe">
      <select id="patient" data-dx-capture><option>Jane Doe</option></select>
      <textarea id="notes" data-dx-capture>Jane Doe</textarea>
      <input id="save" type="submit" value="Save">
    `)
    makeClient()
    for (const id of [ 'userPin', 'csc', 'new', 'saveCard', 'patient', 'notes', 'save' ]) click(`#${id}`)
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'userPin', 'csc', 'new', 'saveCard', 'patient', 'notes', 'save' ])
    expect(JSON.stringify(data)).not.toContain('Jane Doe')
    expect(data[6]).toMatchObject({ text: 'Save' })
  })

  it('leaves 9-digit numbers without dashes alone', async () => {
    render('<button id="order">Order 123456789</button>')
    makeClient()
    click('#order')
    await flushTimers()

    expect(clicks()[0].data).toMatchObject({ text: 'Order 123456789' })
  })

  it('drops numbers written against letters, but not parts of longer digit runs', async () => {
    render(`
      <button id="ssn">SSN123-45-6789</button>
      <button id="card">card_4242424242424242</button>
      <button id="spaced" aria-label="Card4242 4242 4242 4242">Pay</button>
      <button id="ref-1234-1234-1234-1234">Ref</button>
      <button id="long">Ref 12345678901234567890</button>
      <button id="ticket">Ticket 123-45-67890</button>
      <section id="row_4242424242424242"><button id="inner" class="item x_4242424242424242">Open</button></section>
      <button id="550e8400-e29b-41d4-a716-446655440000">Row</button>
      <button id="row_550e8400-e29b-41d4-a716-446655440000" class="x 550e8400-e29b-41d4-a716-446655440000_row">_550e8400-e29b-41d4-a716-446655440000</button>
      <button id="digits" aria-label="42424242-4242-4242-a716-446655440000">Go</button>
    `)
    makeClient()
    const ids = [
      'ssn', 'card', 'spaced', 'ref-1234-1234-1234-1234', 'long', 'ticket', 'inner',
      '550e8400-e29b-41d4-a716-446655440000', 'row_550e8400-e29b-41d4-a716-446655440000', 'digits',
    ]
    for (const id of ids) {
      click(`[id="${id}"]`)
    }
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data[0]).not.toHaveProperty('text')
    expect(data[1]).not.toHaveProperty('text')
    expect(data[2]).not.toHaveProperty('ariaLabel')
    expect(data[3]).not.toHaveProperty('elementId')
    expect(data[4]).toMatchObject({ text: 'Ref 12345678901234567890' })
    expect(data[5]).toMatchObject({ text: 'Ticket 123-45-67890' })
    expect(data[6]).toMatchObject({ elementId: 'inner', classes: [ 'item' ] })
    expect(data[6].selector).not.toContain('4242')
    expect(data[7]).toMatchObject({ elementId: '550e8400-e29b-41d4-a716-446655440000' })
    expect(data[7].selector).toContain('#550e8400-e29b-41d4-a716-446655440000')
    expect(data[8]).toMatchObject({
      elementId: 'row_550e8400-e29b-41d4-a716-446655440000',
      classes: [ 'x', '550e8400-e29b-41d4-a716-446655440000_row' ],
      text: '_550e8400-e29b-41d4-a716-446655440000',
    })
    expect(data[9]).not.toHaveProperty('ariaLabel')
    expect(JSON.stringify(data.slice(0, 7))).not.toMatch(/6789"|4242"|4242 4242/)
  })

  it('leaves out text, aria-label and title with maskAllText', async () => {
    render(`
      <ul class="patients">
        <li><button id="open" class="row" aria-label="Open Jane Doe">Jane Doe, 12 Elm St</button></li>
        <li><a id="profile" href="/patients/1" title="Jane Doe"><svg></svg></a></li>
      </ul>
    `)
    makeClient({ clicks: true, maskAllText: true })
    click('#open')
    click('#profile svg')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data[0]).toEqual({
      eventType: 'click',
      tagName: 'button',
      elementId: 'open',
      classes: [ 'row' ],
      selector: 'ul.patients > li > button#open.row',
      path: '/start',
    })
    expect(data[1]).toMatchObject({ tagName: 'a', elementId: 'profile', href: 'http://localhost:3000/patients/1' })
    expect(JSON.stringify(data)).not.toMatch(/Jane|Elm/)
  })

  it('keeps the text of a clicked element marked data-dx-capture-text under maskAllText, still without card numbers', async () => {
    render(`
      <section data-dx-capture-text><button id="name">Jane Doe</button></section>
      <button id="book" data-dx-capture-text><span>Book now</span></button>
      <button id="close" data-dx-capture-text aria-label="Close"><svg></svg></button>
      <button id="card" data-dx-capture-text>Pay with 4242 4242 4242 4242</button>
    `)
    makeClient({ clicks: true, maskAllText: true })
    click('#name')
    click('#book span')
    click('#close svg')
    click('#card')
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'name', 'book', 'close', 'card' ])
    expect(data[0]).not.toHaveProperty('text')
    expect(data[1]).toMatchObject({ text: 'Book now' })
    expect(data[1]).not.toHaveProperty('dataAttributes')
    expect(data[2]).toMatchObject({ ariaLabel: 'Close' })
    expect(data[3]).not.toHaveProperty('text')
    expect(JSON.stringify(data)).not.toMatch(/Jane|4242/)
  })

  it('drops the text and label of an opted-in element holding a field or opted-out content, and never restores a form label', async () => {
    render(`
      <div id="note" data-dx-capture data-dx-capture-text aria-label="Note for Jane Doe"><span>Add note</span><textarea>Jane Doe</textarea></div>
      <div id="masked" data-dx-capture data-dx-capture-text title="Jane Doe"><span>Patient</span><span data-dx-no-capture>Jane Doe</span></div>
      <div id="editor" data-dx-capture data-dx-capture-text aria-label="Edit Jane Doe"><span>Edit</span><div contenteditable>Jane Doe</div></div>
      <button id="ok" data-dx-capture-text title="Confirm"><input type="button" value="Inner">OK</button>
      <form id="intake" data-dx-capture-text title="Intake for Jane Doe"></form>
    `)
    makeClient({ clicks: true, maskAllText: true })
    click('#note span')
    click('#masked span')
    click('#editor span')
    click('#ok')
    document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushTimers()

    const data = clicks().map((event) => event.data)
    expect(data.map((element) => element.elementId)).toEqual([ 'note', 'masked', 'editor', 'ok', 'intake' ])
    for (const element of data.slice(0, 3)) {
      expect(element).not.toHaveProperty('text')
      expect(element).not.toHaveProperty('ariaLabel')
    }
    expect(data[3]).toMatchObject({ text: 'OK', ariaLabel: 'Confirm' })
    expect(data[4]).not.toHaveProperty('ariaLabel')
    expect(JSON.stringify(data)).not.toContain('Jane')
  })

  it('describes elements by structure alone with maskAllElementAttributes', async () => {
    render(`
      <section id="case-jane-doe" class="patient-p-123">
        <p>Intro</p>
        <a id="report-jane" class="link-jane" href="/reports/jane-doe?signature=abc" name="jane" data-patient-id="p-123" role="menuitem bogus">Report</a>
        <a href="/other" role="jane-doe" type="jane">Other</a>
      </section>
      <form id="intake-jane" name="jane-intake" data-patient-id="p-123"><button type="Button">Send</button></form>
    `)
    makeClient({ clicks: true, maskAllElementAttributes: true })
    click('#report-jane')
    click('a[href="/other"]')
    click('form button')
    document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushTimers()

    expect(clicks().map((event) => event.data)).toEqual([
      {
        eventType: 'click',
        tagName: 'a',
        text: 'Report',
        role: 'menuitem',
        selector: 'section:nth-of-type(1) > a:nth-of-type(1)',
        path: '/start',
      },
      { eventType: 'click', tagName: 'a', text: 'Other', selector: 'section:nth-of-type(1) > a:nth-of-type(2)', path: '/start' },
      {
        eventType: 'click',
        tagName: 'button',
        text: 'Send',
        type: 'button',
        selector: 'form:nth-of-type(1) > button:nth-of-type(1)',
        path: '/start',
      },
      { eventType: 'submit', tagName: 'form', selector: 'form:nth-of-type(1)', path: '/start' },
    ])
  })

  it('sends no element text or identifiers with both masks on', async () => {
    render(`
      <main>
        <section id="case-jane-doe" class="patient-p-123 dynamic-row">
          <div class="card-jane"><button id="book-jane" class="btn-jane" aria-label="Book for Jane Doe" type="button">Book Jane Doe</button></div>
        </section>
      </main>
    `)
    makeClient({ clicks: true, maskAllText: true, maskAllElementAttributes: true })
    click('#book-jane')
    await flushTimers()

    const [ event ] = clicks()
    expect(event.event).toBe('$autocapture')
    expect(event.data).toEqual({
      eventType: 'click',
      tagName: 'button',
      type: 'button',
      selector: 'main:nth-of-type(1) > section:nth-of-type(1) > div:nth-of-type(1) > button:nth-of-type(1)',
      path: '/start',
    })
    expect(JSON.stringify(event)).not.toMatch(/jane|p-123|dynamic-row/i)
  })

  it('keeps text and attributes when the masking options are unset', async () => {
    render('<a id="docs" class="link" href="/docs" name="docs" aria-label="Docs" data-section="help">Read the docs</a>')
    makeClient()
    click('#docs')
    await flushTimers()

    expect(clicks()[0].data).toEqual({
      eventType: 'click',
      tagName: 'a',
      text: 'Read the docs',
      href: 'http://localhost:3000/docs',
      elementId: 'docs',
      name: 'docs',
      ariaLabel: 'Docs',
      classes: [ 'link' ],
      dataAttributes: { 'data-section': 'help' },
      selector: 'a#docs.link',
      path: '/start',
    })
  })

  it('records form submits without their contents', async () => {
    render('<form id="signup" name="signup"><input name="email" value="person@example.test"></form>')
    makeClient()
    document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushTimers()

    const [ event ] = clicks()
    expect(event.data).toEqual({
      eventType: 'submit',
      tagName: 'form',
      elementId: 'signup',
      name: 'signup',
      selector: 'form#signup',
      path: '/start',
    })
  })

  it('records the page view before a click made while it waits for its title', async () => {
    render('<button id="go">Go</button>')
    makeClient()
    window.history.pushState(null, '', '/pricing')
    click('#go')
    await flushTimers()

    expect(sentEvents().map((event) => `${event.event} ${event.data.path}`)).toEqual([
      '$pageview /start',
      '$pageleave /start',
      '$pageview /pricing',
      '$autocapture /pricing',
    ])
  })

  it('credits clicks inside an open shadow root to the inner element', async () => {
    render('<div id="host"></div>')
    const shadow = document.querySelector('#host')!.attachShadow({ mode: 'open' })
    shadow.innerHTML = '<button id="inner">Inside</button>'
    makeClient()
    shadow.querySelector('#inner')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    await flushTimers()

    expect(clicks()[0].data).toMatchObject({
      tagName: 'button',
      elementId: 'inner',
      text: 'Inside',
      selector: 'div#host >>> button#inner',
    })
  })

  it('builds selectors from DOM ancestry within each root, marking shadow boundaries and escaping tag names', async () => {
    render(`
      <main>
        <section id="host"></section>
        <x-card id="card"><button id="slotted">Slotted</button></x-card>
        <x-private.example data-dx-capture id="custom">Custom</x-private.example>
      </main>
    `)
    const shadow = document.querySelector('#host')!.attachShadow({ mode: 'open' })
    shadow.innerHTML = '<p>Intro</p><div class="panel"><button id="inner">Inside</button></div>'
    document.querySelector('x-card')!.attachShadow({ mode: 'open' }).innerHTML = '<div class="frame"><slot></slot></div>'
    const clickInShadow = () => shadow.querySelector('#inner')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))
    makeClient()
    clickInShadow()
    click('#slotted')
    click('#custom')
    clients[0].stopAutocapture()
    makeClient({ clicks: true, maskAllElementAttributes: true })
    clickInShadow()
    click('#slotted')
    click('#custom')
    await flushTimers()

    const selectors = clicks().map((event) => event.data.selector as string)
    expect(selectors).toEqual([
      'main > section#host >>> div.panel > button#inner',
      'main > x-card#card > button#slotted',
      'main > x-private\\.example#custom',
      'main:nth-of-type(1) > section:nth-of-type(1) >>> div:nth-of-type(1) > button:nth-of-type(1)',
      'main:nth-of-type(1) > x-card:nth-of-type(1) > button:nth-of-type(1)',
      'main:nth-of-type(1) > x-private\\.example:nth-of-type(1)',
    ])
    expect(document.querySelector(selectors[2])).toBe(document.querySelector('#custom'))
    expect(document.querySelector(selectors[5])).toBe(document.querySelector('#custom'))
    const [ outer, inner ] = selectors[3].split(' >>> ')
    expect(document.querySelector(outer)!.shadowRoot!.querySelector(inner)).toBe(shadow.querySelector('#inner'))
  })

  it('is off with autocapture: true, clicks: false and after stopAutocapture', async () => {
    render('<button id="go">Go</button>')
    makeClient(true)
    click('#go')
    const client = makeClient({ clicks: false })
    click('#go')
    client.stopAutocapture()
    client.startAutocapture({ clicks: true })
    client.stopAutocapture()
    click('#go')
    await flushTimers()

    expect(clicks()).toEqual([])
    expect(sentEvents().map((event) => event.event)).toContain('$pageview')
  })

  it('lets beforeSend drop clicks', async () => {
    render('<button id="go">Go</button>')
    makeClient({ clicks: true }, { beforeSend: (event) => (event.event === '$autocapture' ? null : event) })
    click('#go')
    await flushTimers()

    expect(clicks()).toEqual([])
    expect(sentEvents().map((event) => event.event)).toEqual([ '$pageview' ])
  })
})
