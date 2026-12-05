export const NO_CAPTURE_CLASS = 'dx-no-capture'

const NO_CAPTURE_ATTRIBUTE = 'data-dx-no-capture'

const CAPTURE_ATTRIBUTE = 'data-dx-capture'

const CAPTURE_TEXT_ATTRIBUTE = 'data-dx-capture-text'

const INTERACTIVE_TAGS = new Set([ 'a', 'button', 'summary' ])

const CLICKABLE_INPUT_TYPES = new Set([ 'button', 'submit', 'reset', 'image', 'checkbox', 'radio' ])

const BUTTON_INPUT_TYPES = new Set([ 'button', 'submit', 'reset' ])

const INTERACTIVE_ROLES = new Set([
  'button',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'tab',
  'checkbox',
  'radio',
  'switch',
  'option',
  'treeitem',
])

const MAX_TEXT_LENGTH = 255

const MAX_SELECTOR_DEPTH = 5

const MAX_CLASSES = 5

const SHADOW_BOUNDARY = ' >>> '

// Card numbers with or without separators, and dashed US social security numbers, bounded by
// non-digits so a letter next to the number does not hide it. Undashed 9-digit numbers are left
// alone, since ordinary order and reference numbers look the same.
const SENSITIVE_TEXT = /(?:^|\D)\d(?:[ -]?\d){12,18}(?!\d)|(?:^|\D)\d{3}-\d{2}-\d{4}(?!\d)/

// A UUID's last groups can look like a dashed card number, so UUIDs are blanked first, matched
// by hex boundaries so `row_<uuid>` counts. One whose first three groups are all digits is left
// in, since it could hide a card number.
const UUID = /(^|[^0-9a-f])([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?![0-9a-f])/gi

const blankUuids = (value: string) => value.replace(UUID, (match: string, before: string, uuid: string) => (
  /^[\d-]{18}/.test(uuid) ? match : `${before} `
))

const containsSensitiveNumber = (value: string) => SENSITIVE_TEXT.test(blankUuids(value))

const FIELD_TAGS = new Set([ 'input', 'select', 'textarea' ])

const SENSITIVE_NAME_TOKENS = new Set([
  'password',
  'passwd',
  'passcode',
  'pwd',
  'pin',
  'otp',
  'cvv',
  'cvc',
  'csc',
  'ssn',
  'secret',
  'card',
  'creditcard',
  'cardnumber',
  'ccnumber',
  'ccnum',
  'onetimecode',
])

const CARD_DETAIL_TOKENS = new Set([ 'number', 'num', 'no', 'exp', 'expiry', 'csc', 'cvc', 'cvv', 'name', 'type' ])

const SENSITIVE_AUTOCOMPLETE = new Set([
  'cc-number',
  'cc-csc',
  'cc-exp',
  'cc-exp-month',
  'cc-exp-year',
  'cc-name',
  'cc-given-name',
  'cc-additional-name',
  'cc-family-name',
  'cc-type',
  'one-time-code',
  'current-password',
  'new-password',
])

const ARIA_ROLES = new Set([
  'alert', 'alertdialog', 'application', 'article', 'banner', 'blockquote', 'button', 'caption', 'cell',
  'checkbox', 'code', 'columnheader', 'combobox', 'complementary', 'contentinfo', 'definition', 'deletion',
  'dialog', 'directory', 'document', 'emphasis', 'feed', 'figure', 'form', 'generic', 'grid', 'gridcell',
  'group', 'heading', 'img', 'image', 'insertion', 'link', 'list', 'listbox', 'listitem', 'log', 'main',
  'mark', 'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'meter',
  'navigation', 'none', 'note', 'option', 'paragraph', 'presentation', 'progressbar', 'radio', 'radiogroup',
  'region', 'row', 'rowgroup', 'rowheader', 'scrollbar', 'search', 'searchbox', 'separator', 'slider',
  'spinbutton', 'status', 'strong', 'subscript', 'superscript', 'switch', 'tab', 'table', 'tablist',
  'tabpanel', 'term', 'textbox', 'time', 'timer', 'toolbar', 'tooltip', 'tree', 'treegrid', 'treeitem',
])

const ELEMENT_TYPES = new Set([
  'button', 'checkbox', 'color', 'date', 'datetime-local', 'email', 'file', 'hidden', 'image', 'month',
  'number', 'password', 'radio', 'range', 'reset', 'search', 'submit', 'tel', 'text', 'time', 'url', 'week',
])

const MAX_PROTECTED_SCAN = 2000

const MAX_SIBLINGS_COUNTED = 1000

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml'

const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink'

export type ElementMasking = {
  maskAllText?: boolean,
  maskAllElementAttributes?: boolean,
}

export type ElementData = {
  eventType: 'click' | 'submit',
  tagName: string,
  text?: string,
  href?: string,
  elementId?: string,
  name?: string,
  role?: string,
  type?: string,
  ariaLabel?: string,
  classes?: string[],
  dataAttributes?: Record<string, string>,
  selector: string,
}

type NativeFunction = (..._args: unknown[]) => unknown

const nativeFunctions = new Map<string, NativeFunction | null>()

// Read off the prototypes, not the node: a form's named controls shadow the form's own members
// (`<input name="nodeType">`). The native functions also accept nodes adopted from another frame.
function nativeFunction(owner: string, property: string): NativeFunction | null {
  const key = `${owner}.${property}`
  if (!nativeFunctions.has(key)) {
    const constructor = (globalThis as unknown as Record<string, { prototype?: object } | undefined>)[owner]
    const descriptor = constructor?.prototype ? Object.getOwnPropertyDescriptor(constructor.prototype, property) : undefined
    const fn: unknown = descriptor?.get ?? descriptor?.value
    nativeFunctions.set(key, typeof fn === 'function' ? fn as NativeFunction : null)
  }
  return nativeFunctions.get(key) ?? null
}

function read<T>(owner: string, property: string, target: object): T | undefined {
  return nativeFunction(owner, property)?.call(target) as T | undefined
}

function invoke<T>(owner: string, method: string, target: object, ...args: unknown[]): T | undefined {
  return nativeFunction(owner, method)?.apply(target, args) as T | undefined
}

const nodeTypeOf = (node: object) => read<number>('Node', 'nodeType', node)
const parentNodeOf = (node: object) => read<ParentNode | null>('Node', 'parentNode', node) ?? null
const parentElementOf = (node: object) => read<Element | null>('Node', 'parentElement', node) ?? null
const firstChildOf = (node: object) => read<Node | null>('Node', 'firstChild', node) ?? null
const nextSiblingOf = (node: object) => read<Node | null>('Node', 'nextSibling', node) ?? null
const previousSiblingOf = (node: object) => read<Node | null>('Node', 'previousSibling', node) ?? null
const tagOf = (element: Element) => (read<string>('Element', 'tagName', element) ?? '').toLowerCase()
const localNameOf = (element: Element) => read<string>('Element', 'localName', element)
const rawIdOf = (element: Element) => read<string>('Element', 'id', element) ?? ''
const attributeOf = (element: Element, name: string) => invoke<string | null>('Element', 'getAttribute', element, name) ?? null
const hasAttribute = (element: Element, name: string) => invoke<boolean>('Element', 'hasAttribute', element, name) === true
const hasXlinkHref = (element: Element) => invoke<boolean>('Element', 'hasAttributeNS', element, XLINK_NAMESPACE, 'href') === true
const hasInnerText = () => nativeFunction('HTMLElement', 'innerText') !== null
const shadowRootOf = (element: Element) => read<ShadowRoot | null>('Element', 'shadowRoot', element) ?? null
const assignedSlotOf = (node: object) => read<Element | null>('Element', 'assignedSlot', node) ?? null
const assignedNodesOf = (slot: Element) => invoke<Node[]>('HTMLSlotElement', 'assignedNodes', slot) ?? []
const inputTypeOf = (element: Element) => read<string>('HTMLInputElement', 'type', element) ?? ''

function classNamesOf(element: Element): string[] {
  return Array.from(read<DOMTokenList>('Element', 'classList', element) ?? [])
}

// Safe for anything in an event path, including the window and document.
function isElementNode(node: unknown): node is Element {
  if (typeof node !== 'object' || node === null) return false
  try {
    return nodeTypeOf(node) === Node.ELEMENT_NODE
  } catch {
    return false
  }
}

function isHtmlElement(node: unknown): node is HTMLElement {
  return isElementNode(node) && read<string>('Element', 'namespaceURI', node) === HTML_NAMESPACE
}

function shadowHostOf(node: unknown): Element | null {
  if (typeof node !== 'object' || node === null) return null
  try {
    if (nodeTypeOf(node) !== Node.DOCUMENT_FRAGMENT_NODE) return null
    const host = read<Element | null>('ShadowRoot', 'host', node)
    return isElementNode(host) ? host : null
  } catch {
    return null
  }
}

function isInteractive(element: Element): boolean {
  const tag = tagOf(element)
  if (tag === 'a') return hasAttribute(element, 'href') || hasXlinkHref(element)
  if (tag === 'input') return CLICKABLE_INPUT_TYPES.has(inputTypeOf(element))
  if (INTERACTIVE_TAGS.has(tag)) return true

  const role = attributeOf(element, 'role')
  return (role !== null && INTERACTIVE_ROLES.has(role)) || hasAttribute(element, CAPTURE_ATTRIBUTE)
}

function isOptedOut(element: Element): boolean {
  return classNamesOf(element).includes(NO_CAPTURE_CLASS) || hasAttribute(element, NO_CAPTURE_ATTRIBUTE)
}

// Walks the composed path so a click inside an open shadow root is credited to its own element.
function elementPath(event: Event): Element[] {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : []
  const elements = path.filter(isElementNode)
  if (elements.length) return elements

  const elementsFromTarget: Element[] = []
  const { target } = event
  let node = isElementNode(target) ? target : target && typeof target === 'object' ? parentElementOf(target) : null
  while (node) {
    elementsFromTarget.push(node)
    node = parentElementOf(node)
  }
  return elementsFromTarget
}

// Every recorded free-text value passes through here, so none can skip the sensitive-number check.
function clean(value: string | null | undefined): string | undefined {
  const text = value?.replace(/\s+/g, ' ').trim()
  if (!text || containsSensitiveNumber(text)) return undefined
  return text.slice(0, MAX_TEXT_LENGTH)
}

function nameTokens(value: string): string[] {
  return value
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/gi, '$1 $2')
    .replace(/(\d)([a-z])/gi, '$1 $2')
    .toLowerCase()
    .split(/[^a-z\d]+/)
    .filter(Boolean)
}

// Whole words, so `discard-changes` is not a card field.
function hasSensitiveName(value: string | null): boolean {
  const words = nameTokens(value ?? '')
  return words.some((word, index) => SENSITIVE_NAME_TOKENS.has(word)
    || (word === 'cc' && CARD_DETAIL_TOKENS.has(words[index + 1] ?? ''))
    || (word === 'social' && words[index + 1] === 'security')
    || (word === 'one' && words[index + 1] === 'time' && words[index + 2] === 'code'))
}

function isSensitiveField(element: Element): boolean {
  if (!FIELD_TAGS.has(tagOf(element))) return false

  const autocomplete = (attributeOf(element, 'autocomplete') ?? '').toLowerCase().split(/\s+/)
  return autocomplete.some((token) => SENSITIVE_AUTOCOMPLETE.has(token))
    || hasSensitiveName(attributeOf(element, 'name'))
    || hasSensitiveName(rawIdOf(element))
}

function isEditable(element: Element): boolean {
  let node: Element | null = element
  while (node && !isHtmlElement(node)) node = parentElementOf(node)
  return node ? read<boolean>('HTMLElement', 'isContentEditable', node) === true : false
}

function isProtected(element: Element): boolean {
  if (isOptedOut(element)) return true
  const tag = tagOf(element)
  if (tag === 'input') return !BUTTON_INPUT_TYPES.has(inputTypeOf(element))
  return tag === 'select' || tag === 'textarea' || (isHtmlElement(element) && isEditable(element))
}

// innerText cannot reliably leave such content out, so any of it suppresses the text. Every node
// reached, shadow roots and slot ancestry included, is charged once, and the scan fails closed
// past MAX_PROTECTED_SCAN.
function containsProtectedContent(element: Element): boolean {
  const charged = new Set<object>([ element ])
  const queued = new Set<object>([ element ])
  const optOutChecked = new Set<Element>()
  const pending: Element[] = []
  let exhausted = false
  const charge = (node: object): boolean => {
    if (!charged.has(node)) {
      charged.add(node)
      exhausted = exhausted || charged.size > MAX_PROTECTED_SCAN
    }
    return !exhausted
  }

  // An ancestor checked here can still be reached by the traversal, which walks its subtree.
  const optedOutAbove = (start: Element | null): boolean => {
    for (let ancestor = start; ancestor && !optOutChecked.has(ancestor); ancestor = assignedSlotOf(ancestor) ?? parentElementOf(ancestor)) {
      optOutChecked.add(ancestor)
      if (!charge(ancestor) || isOptedOut(ancestor)) return true
    }
    return false
  }
  const enqueue = (node: Node) => {
    if (queued.has(node)) return
    queued.add(node)
    if (charge(node) && nodeTypeOf(node) === Node.ELEMENT_NODE) pending.push(node as Element)
  }
  const queueChildren = (parent: object) => {
    for (let child = firstChildOf(parent); child && !exhausted; child = nextSiblingOf(child)) enqueue(child)
  }
  // Forwarded slots are followed one assignment at a time. Fallback content is always scanned:
  // textContent includes it, and so does innerText on an element that is not rendered.
  const queueRendered = (node: Element): boolean => {
    const root = shadowRootOf(node)
    if (root && !queued.has(root)) {
      queued.add(root)
      if (charge(root)) queueChildren(root)
    }
    if (localNameOf(node) !== 'slot') {
      queueChildren(node)
      return exhausted
    }
    if (optedOutAbove(assignedSlotOf(node) ?? parentElementOf(node)) || exhausted) return true
    const assigned = assignedNodesOf(node)
    queueChildren(node)
    for (let index = 0; index < assigned.length && !exhausted; index += 1) enqueue(assigned[index])
    return exhausted
  }

  if (queueRendered(element)) return true
  while (pending.length) {
    const node = pending.pop()!
    if (isProtected(node) || optedOutAbove(assignedSlotOf(node)) || queueRendered(node)) return true
  }
  return exhausted
}

// Editable or holding protected content; read once per click since it walks the whole subtree.
// A node the native accessors cannot read counts as protected.
function isShielded(element: Element): boolean {
  try {
    const tag = tagOf(element)
    return isEditable(element) || tag === 'select' || tag === 'textarea' || containsProtectedContent(element)
  } catch {
    return true
  }
}

// A field's value is what was typed, and a select's text is every option, so neither is recorded.
function visibleText(element: Element): string | undefined {
  const tag = tagOf(element)
  if (tag === 'select' || tag === 'textarea') return undefined
  if (tag === 'input') {
    return BUTTON_INPUT_TYPES.has(inputTypeOf(element)) ? clean(read<string>('HTMLInputElement', 'value', element)) : undefined
  }
  // textContent also holds hidden text and unrendered slot fallback, so it stands in only where innerText does not exist.
  if (hasInnerText()) return isHtmlElement(element) ? clean(read<string>('HTMLElement', 'innerText', element)) : undefined
  return clean(read<string | null>('Node', 'textContent', element))
}

function idOf(element: Element): string | undefined {
  const id = rawIdOf(element)
  return id && !containsSensitiveNumber(id) ? id : undefined
}

function classesOf(element: Element): string[] {
  return classNamesOf(element).filter((name) => name !== NO_CAPTURE_CLASS && !containsSensitiveNumber(name))
}

function nthOfType(element: Element): number | undefined {
  const tag = tagOf(element)
  let position = 1
  let steps = 0
  for (let sibling = previousSiblingOf(element); sibling; sibling = previousSiblingOf(sibling)) {
    steps += 1
    if (steps > MAX_SIBLINGS_COUNTED) return undefined
    if (isElementNode(sibling) && tagOf(sibling) === tag) position += 1
  }
  return position
}

function escapeTag(tag: string): string {
  return tag.replace(/[^a-zA-Z0-9_\-\u0080-￿]/g, (character) => `\\${character}`)
}

function selectorPart(element: Element, structural: boolean): string {
  const tag = escapeTag(tagOf(element))
  if (structural) {
    const position = nthOfType(element)
    return position ? `${tag}:nth-of-type(${position})` : tag
  }
  const elementId = idOf(element)
  const id = elementId ? `#${elementId}` : ''
  const classes = classesOf(element).slice(0, MAX_CLASSES).map((name) => `.${name}`).join('')
  return `${tag}${id}${classes}`
}

// DOM ancestry, so a slotted element sits under its light-DOM parent, not the slot. SHADOW_BOUNDARY
// is not CSS: each side of it is queried in its own root.
function selectorFor(element: Element, structural: boolean): string {
  const roots: string[][] = [ [] ]
  let depth = 0
  let current: Element | null = element
  while (current && depth < MAX_SELECTOR_DEPTH) {
    const tag = tagOf(current)
    if (tag === 'html' || tag === 'body') break
    roots[0].unshift(selectorPart(current, structural))
    depth += 1

    const host = shadowHostOf(parentNodeOf(current))
    if (host) {
      roots.unshift([])
      current = host
    } else {
      current = parentElementOf(current)
    }
  }
  return roots.filter((parts) => parts.length).map((parts) => parts.join(' > ')).join(SHADOW_BOUNDARY)
}

// An SVG link's `href` is an SVGAnimatedString, so links are resolved from their attribute.
function hrefOf(element: Element): string | undefined {
  if (tagOf(element) !== 'a') return undefined
  if (isHtmlElement(element)) {
    const href = read<unknown>('HTMLAnchorElement', 'href', element)
    return typeof href === 'string' ? href : undefined
  }
  const raw = attributeOf(element, 'href') ?? invoke<string | null>('Element', 'getAttributeNS', element, XLINK_NAMESPACE, 'href')
  if (!raw) return undefined
  try {
    return new URL(raw, read<string>('Node', 'baseURI', element)).href
  } catch {
    return undefined
  }
}

function knownRole(element: Element): string | undefined {
  const roles = (attributeOf(element, 'role') ?? '').toLowerCase().split(/\s+/).filter((role) => ARIA_ROLES.has(role))
  return roles.length ? roles.join(' ') : undefined
}

function knownType(element: Element): string | undefined {
  const type = attributeOf(element, 'type')?.trim().toLowerCase()
  return type && ELEMENT_TYPES.has(type) ? type : undefined
}

function dataAttributesOf(element: Element): Record<string, string> | undefined {
  const attributes: Record<string, string> = {}
  for (const { name, value } of Array.from(read<NamedNodeMap>('Element', 'attributes', element) ?? [])) {
    if (!name.startsWith('data-') || name === CAPTURE_ATTRIBUTE || name === CAPTURE_TEXT_ATTRIBUTE) continue
    const cleaned = clean(value)
    if (cleaned) attributes[name] = cleaned
  }
  return Object.keys(attributes).length ? attributes : undefined
}

function describe(
  element: Element,
  eventType: ElementData['eventType'],
  maskUrl: (_url: string) => string,
  masking: ElementMasking,
): ElementData {
  // The text opt-in counts on the clicked element only: on a container it would also expose text rendered into it later.
  const isClick = eventType === 'click'
  const textOptIn = isClick && hasAttribute(element, CAPTURE_TEXT_ATTRIBUTE)
  const keepLabel = !isSensitiveField(element)
    && (!masking.maskAllText || textOptIn)
    && !(isClick && isShielded(element))
  const keepText = keepLabel && isClick
  // Ids and classes are often built from record data, so masked elements are described by structure alone.
  const keepAttributes = !masking.maskAllElementAttributes
  const href = keepAttributes ? hrefOf(element) : undefined
  const classes = keepAttributes ? classesOf(element) : []
  const data: ElementData = {
    eventType,
    tagName: tagOf(element),
    text: keepText ? visibleText(element) : undefined,
    href: href && !href.startsWith('javascript:') ? maskUrl(href) : undefined,
    elementId: keepAttributes ? idOf(element) : undefined,
    name: keepAttributes ? clean(attributeOf(element, 'name')) : undefined,
    role: keepAttributes ? clean(attributeOf(element, 'role')) : knownRole(element),
    type: keepAttributes ? clean(attributeOf(element, 'type')) : knownType(element),
    ariaLabel: keepLabel ? clean(attributeOf(element, 'aria-label') ?? attributeOf(element, 'title')) : undefined,
    classes: classes.length ? classes.slice(0, MAX_CLASSES) : undefined,
    dataAttributes: keepAttributes ? dataAttributesOf(element) : undefined,
    selector: selectorFor(element, !keepAttributes),
  }

  return Object.fromEntries(Object.entries(data).filter(([ , value ]) => value !== undefined)) as ElementData
}

// The nearest interactive element that was clicked, or `null` for a click on nothing
// interactive or inside an opted-out subtree. Runs inside the page's own event dispatch, so a
// failure drops the event instead of throwing.
export function describeClick(
  event: Event,
  maskUrl: (_url: string) => string,
  masking: ElementMasking = {},
): ElementData | null {
  try {
    const path = elementPath(event)
    if (path.some(isOptedOut)) return null

    const index = path.findIndex(isInteractive)
    if (index === -1) return null

    return describe(path[index], 'click', maskUrl, masking)
  } catch {
    return null
  }
}

export function describeSubmit(
  event: Event,
  maskUrl: (_url: string) => string,
  masking: ElementMasking = {},
): ElementData | null {
  try {
    const path = elementPath(event)
    const form = path[0]
    if (!isHtmlElement(form) || localNameOf(form) !== 'form' || path.some(isOptedOut)) return null

    return describe(form, 'submit', maskUrl, masking)
  } catch {
    return null
  }
}
