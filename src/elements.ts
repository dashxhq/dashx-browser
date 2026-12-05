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

// Card numbers with or without separators, and dashed US social security numbers. Undashed
// 9-digit numbers are left alone, since ordinary order and reference numbers look the same.
const SENSITIVE_TEXT = /\b(?:\d[ -]?){13,19}\b|\b\d{3}-\d{2}-\d{4}\b/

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

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml'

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

function isInteractive(element: Element): boolean {
  const tag = element.tagName.toLowerCase()
  if (tag === 'a') return element.hasAttribute('href')
  if (tag === 'input') return CLICKABLE_INPUT_TYPES.has((element as HTMLInputElement).type)
  if (INTERACTIVE_TAGS.has(tag)) return true

  const role = element.getAttribute('role')
  return (role !== null && INTERACTIVE_ROLES.has(role)) || element.hasAttribute(CAPTURE_ATTRIBUTE)
}

// Duck-typed rather than instanceof: a node adopted from an iframe keeps that frame's prototypes.
function isElementNode(node: unknown): node is Element {
  return typeof node === 'object' && node !== null && (node as Node).nodeType === Node.ELEMENT_NODE
}

function isHtmlElement(node: unknown): node is HTMLElement {
  return isElementNode(node) && node.namespaceURI === HTML_NAMESPACE
}

function isShadowRoot(node: unknown): node is ShadowRoot {
  return typeof node === 'object' && node !== null
    && (node as Node).nodeType === Node.DOCUMENT_FRAGMENT_NODE && isElementNode((node as ShadowRoot).host)
}

function shadowRootOf(element: Element): ShadowRoot | null {
  return (element as { shadowRoot?: ShadowRoot | null }).shadowRoot ?? null
}

function assignedSlotOf(element: Element): Element | null {
  return (element as { assignedSlot?: Element | null }).assignedSlot ?? null
}

function assignedElementsOf(slot: Element): Element[] {
  const { assignedElements } = slot as { assignedElements?: HTMLSlotElement['assignedElements'] }
  return typeof assignedElements === 'function' ? assignedElements.call(slot, { flatten: true }) : []
}

function isOptedOut(element: Element): boolean {
  return element.classList.contains(NO_CAPTURE_CLASS) || element.hasAttribute(NO_CAPTURE_ATTRIBUTE)
}

// Walks the composed path so a click inside an open shadow root is credited to its own element.
function elementPath(event: Event): Element[] {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : []
  const elements = path.filter(isElementNode)
  if (elements.length) return elements

  const elementsFromTarget: Element[] = []
  let node = isElementNode(event.target) ? event.target : (event.target as Node | null)?.parentElement ?? null
  while (node) {
    elementsFromTarget.push(node)
    node = node.parentElement
  }
  return elementsFromTarget
}

// Every recorded free-text value passes through here, so none can skip the sensitive-number check.
function clean(value: string | null | undefined): string | undefined {
  const text = value?.replace(/\s+/g, ' ').trim()
  if (!text || SENSITIVE_TEXT.test(text)) return undefined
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
  if (!FIELD_TAGS.has(element.tagName.toLowerCase())) return false

  const autocomplete = (element.getAttribute('autocomplete') ?? '').toLowerCase().split(/\s+/)
  return autocomplete.some((token) => SENSITIVE_AUTOCOMPLETE.has(token))
    || hasSensitiveName(element.getAttribute('name'))
    || hasSensitiveName(element.id)
}

function isEditable(element: Element): boolean {
  let node: Element | null = element
  while (node && !isHtmlElement(node)) node = node.parentElement
  return (node as { isContentEditable?: boolean } | null)?.isContentEditable === true
}

function isProtected(element: Element): boolean {
  if (isOptedOut(element)) return true
  const tag = element.tagName.toLowerCase()
  if (tag === 'input') return !BUTTON_INPUT_TYPES.has((element as HTMLInputElement).type)
  return tag === 'select' || tag === 'textarea' || (isHtmlElement(element) && isEditable(element))
}

// innerText cannot reliably leave such content out, so any of it suppresses the text. Fails closed
// past MAX_PROTECTED_SCAN nodes.
function containsProtectedContent(element: Element): boolean {
  const checked = new Set<Node>([ element ])
  const slotAncestors = new Set<Element>()
  const pending: Node[] = [ element ]
  const overBudget = () => checked.size + slotAncestors.size > MAX_PROTECTED_SCAN

  const projectedIntoOptedOut = (node: Element): boolean => {
    let ancestor = assignedSlotOf(node)
    while (ancestor && !slotAncestors.has(ancestor)) {
      slotAncestors.add(ancestor)
      if (overBudget() || isOptedOut(ancestor)) return true
      ancestor = assignedSlotOf(ancestor) ?? ancestor.parentElement
    }
    return false
  }
  const enqueueRendered = (node: Element) => {
    const root = shadowRootOf(node)
    if (root && !checked.has(root)) {
      checked.add(root)
      pending.push(root)
    }
    if (node.localName === 'slot') pending.push(...assignedElementsOf(node).filter((assigned) => !checked.has(assigned)))
  }
  const check = (node: Element): boolean => {
    checked.add(node)
    if (overBudget() || isProtected(node) || projectedIntoOptedOut(node)) return true
    enqueueRendered(node)
    return false
  }
  // A checked element's subtree is always walked with it, so it is never walked again.
  const filter = { acceptNode: (node: Node) => (checked.has(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }

  enqueueRendered(element)
  while (pending.length) {
    const root = pending.pop()!
    if (root !== element && isElementNode(root)) {
      if (checked.has(root)) continue
      if (check(root)) return true
    }
    const walker = element.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, filter)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (check(node as Element)) return true
    }
  }
  return false
}

// Editable or holding protected content; read once per click since it walks the whole subtree.
function isShielded(element: Element): boolean {
  const tag = element.tagName.toLowerCase()
  return isEditable(element) || tag === 'select' || tag === 'textarea' || containsProtectedContent(element)
}

// A field's value is what was typed, and a select's text is every option, so neither is recorded.
function visibleText(element: Element): string | undefined {
  const tag = element.tagName.toLowerCase()
  if (tag === 'select' || tag === 'textarea') return undefined
  if (tag === 'input') {
    const input = element as HTMLInputElement
    return BUTTON_INPUT_TYPES.has(input.type) ? clean(input.value) : undefined
  }
  return clean((element as HTMLElement).innerText || element.textContent)
}

function idOf(element: Element): string | undefined {
  return element.id && !SENSITIVE_TEXT.test(element.id) ? element.id : undefined
}

function classesOf(element: Element): string[] {
  return Array.from(element.classList).filter((name) => name !== NO_CAPTURE_CLASS && !SENSITIVE_TEXT.test(name))
}

function nthOfType(element: Element): number {
  const siblings = element.parentNode ? Array.from(element.parentNode.children) : [ element ]
  return siblings.filter((sibling) => sibling.tagName === element.tagName).indexOf(element) + 1
}

function escapeTag(tag: string): string {
  return tag.replace(/[^a-zA-Z0-9_\-\u0080-\uFFFF]/g, (character) => `\\${character}`)
}

function selectorPart(element: Element, structural: boolean): string {
  const tag = escapeTag(element.tagName.toLowerCase())
  if (structural) return `${tag}:nth-of-type(${nthOfType(element)})`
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
    const tag = current.tagName.toLowerCase()
    if (tag === 'html' || tag === 'body') break
    roots[0].unshift(selectorPart(current, structural))
    depth += 1

    const root: ParentNode | null = current.parentNode
    if (isShadowRoot(root)) {
      roots.unshift([])
      current = root.host
    } else {
      current = current.parentElement
    }
  }
  return roots.filter((parts) => parts.length).map((parts) => parts.join(' > ')).join(SHADOW_BOUNDARY)
}

function knownRole(element: Element): string | undefined {
  const roles = (element.getAttribute('role') ?? '').toLowerCase().split(/\s+/).filter((role) => ARIA_ROLES.has(role))
  return roles.length ? roles.join(' ') : undefined
}

function knownType(element: Element): string | undefined {
  const type = element.getAttribute('type')?.trim().toLowerCase()
  return type && ELEMENT_TYPES.has(type) ? type : undefined
}

function dataAttributesOf(element: Element): Record<string, string> | undefined {
  const attributes: Record<string, string> = {}
  for (const { name, value } of Array.from(element.attributes)) {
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
  const textOptIn = isClick && element.hasAttribute(CAPTURE_TEXT_ATTRIBUTE)
  const keepLabel = !isSensitiveField(element)
    && (!masking.maskAllText || textOptIn)
    && !(isClick && isShielded(element))
  const keepText = keepLabel && isClick
  // Ids and classes are often built from record data, so masked elements are described by structure alone.
  const keepAttributes = !masking.maskAllElementAttributes
  const href = keepAttributes && element.tagName.toLowerCase() === 'a' ? (element as HTMLAnchorElement).href : ''
  const classes = keepAttributes ? classesOf(element) : []
  const data: ElementData = {
    eventType,
    tagName: element.tagName.toLowerCase(),
    text: keepText ? visibleText(element) : undefined,
    href: href && !href.startsWith('javascript:') ? maskUrl(href) : undefined,
    elementId: keepAttributes ? idOf(element) : undefined,
    name: keepAttributes ? clean(element.getAttribute('name')) : undefined,
    role: keepAttributes ? clean(element.getAttribute('role')) : knownRole(element),
    type: keepAttributes ? clean(element.getAttribute('type')) : knownType(element),
    ariaLabel: keepLabel ? clean(element.getAttribute('aria-label') ?? element.getAttribute('title')) : undefined,
    classes: classes.length ? classes.slice(0, MAX_CLASSES) : undefined,
    dataAttributes: keepAttributes ? dataAttributesOf(element) : undefined,
    selector: selectorFor(element, !keepAttributes),
  }

  return Object.fromEntries(Object.entries(data).filter(([ , value ]) => value !== undefined)) as ElementData
}

// The nearest interactive element that was clicked, or `null` for a click on nothing
// interactive or inside an opted-out subtree.
export function describeClick(
  event: Event,
  maskUrl: (_url: string) => string,
  masking: ElementMasking = {},
): ElementData | null {
  const path = elementPath(event)
  if (path.some(isOptedOut)) return null

  const index = path.findIndex(isInteractive)
  if (index === -1) return null

  return describe(path[index], 'click', maskUrl, masking)
}

export function describeSubmit(
  event: Event,
  maskUrl: (_url: string) => string,
  masking: ElementMasking = {},
): ElementData | null {
  const path = elementPath(event)
  const form = path[0]
  if (!isHtmlElement(form) || form.localName !== 'form' || path.some(isOptedOut)) return null

  return describe(form, 'submit', maskUrl, masking)
}
