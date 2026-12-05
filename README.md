<p align="center">
    <br />
    <a href="https://dashx.com"><img src="https://raw.githubusercontent.com/dashxhq/brand-book/master/assets/logo-black-text-color-icon@2x.png" alt="DashX" height="40" /></a>
    <br />
    <br />
    <strong>Your All-in-One Product Stack</strong>
</p>

<div align="center">
  <h4>
    <a href="https://dashx.com">Website</a>
    <span> | </span>
    <a href="https://docs.dashx.com">Documentation</a>
  </h4>
</div>

<br />

# @dashx/browser

_DashX SDK for the Browser_

## Install

**npm**
```sh
npm install @dashx/browser
```

**yarn**
```sh
yarn add @dashx/browser
```

## Usage

For detailed documentation, visit [JavaScript documentation](https://docs.dashx.com/sdks/client-side/javascript-sdk).

### Autocapture

Autocapture is opt-in. Turn it on when configuring the SDK:

```js
import DashX from '@dashx/browser'

DashX.configure({
  publicKey: 'YOUR_PUBLIC_KEY',
  targetEnvironment: 'production',
  autocapture: true,
})
```

or start and stop it at runtime:

```js
DashX.startAutocapture()
DashX.stopAutocapture()
```

Up to three events are captured:

| Event | When | Data |
| --- | --- | --- |
| `$pageview` | On load and on every client-side navigation (`pushState`, `replaceState`, back/forward, `#/` hash-router routes) | `url`, `path`, `referrer`, `title` |
| `$pageleave` | When the visitor navigates to another page or the tab is hidden or closed | `url`, `path`, `referrer`, `title`, `durationMs` |
| `$autocapture` | Only with `clicks: true`: on a click on a link, button or other interactive element, and on a form submit | `eventType` (`click` or `submit`), `tagName`, `text`, `href`, `elementId`, `name`, `role`, `type`, `ariaLabel`, `classes`, `dataAttributes`, `selector`, `path` |

A change to only the query string or an in-page anchor is not a new page. A page view is recorded 300ms after the navigation, so `title` is the new route's. `autocapture: true` captures page views and page leaves. Pass an object instead to choose: `{ clicks: true }` adds clicks and form submits, and `{ pageviews: false }` or `{ pageleave: false }` turns either page event off:

```js
DashX.configure({ ..., autocapture: { clicks: true } })
```

#### Clicks

Click capture is off unless `clicks: true` is passed. A click is credited to the nearest link, button, `summary`, button-like input, checkbox, radio, or element with an interactive `role` (`button`, `link`, `tab`, `menuitem` and similar) around what was clicked. Clicks on anything else are ignored; add `data-dx-capture` to an element to record clicks on it anyway. `text` is the element's visible text, up to 255 characters; icon-only elements have none and are named by `aria-label` (or `title`). `selector` is the element and up to four of its ancestors, for telling apart elements with the same text. A slotted element is placed under its parent in the page, not under the slot. For an element inside an open shadow root, ` >>> ` separates the part inside the shadow root (on its right) from its host's part (on its left); it is not CSS, so query each part in its own root.

What was typed is never recorded: an input contributes its value only when it is a button's label, and form submits carry the form's `id`, `name` and `selector`, not its fields. Any recorded value that contains a card number (13 to 19 digits, optionally separated by spaces or hyphens) or a dashed social security number (`123-45-6789`) is dropped, whether it is visible text, a button's value, `aria-label`, `title`, `name` or a `data-*` value; an id or class name that looks like one is left out of `elementId`, `classes` and `selector`. A number written directly against letters or underscores, such as `SSN123-45-6789` or `card_4242424242424242`, is caught too, as long as it is not part of a longer run of consecutive digits; UUIDs are not treated as one, unless their first three groups are all digits. The check goes by shape, so other values shaped like these, such as a 13-digit timestamp in an id (`row_1764892800000`) or a long phone number, are left out too. Other identifiers, including social security numbers written without dashes, are not detected either: skip the element with `data-dx-no-capture` or use `maskAllText`. Add the `dx-no-capture` class or a `data-dx-no-capture` attribute to an element to skip it and everything inside it. A clickable that contains opted-out content, a field (an `input` other than a button, a `select` or a `textarea`) or an editable region sends no text or aria-label (`text` and `ariaLabel` are left out). This includes content in open shadow roots inside it, content slotted into it or into an opted-out part of one, and a clickable that is itself editable:

```html
<div class="dx-no-capture">
  <button>Reveal account number</button>
</div>
```

A field whose `name` or `id` contains a card, password, PIN, one-time-code, CVV or social security number word (`card_number`, `ccNumber`, `otp`, `step2otpCode`, `oneTimeCode`, `pin`, `newPassword` and similar), or whose `autocomplete` is a card, one-time-code or password value (`cc-number`, `cc-csc`, `one-time-code`, `current-password` and similar), contributes neither its label nor its `aria-label` or `title`. A `select` or `textarea` never contributes text.

Two options leave element details out of click events, for pages where clicked elements show personal details such as names, addresses or health information:

```js
DashX.configure({ ..., autocapture: { clicks: true, maskAllText: true, maskAllElementAttributes: true } })
```

- `maskAllText` leaves out `text` and `ariaLabel` (`aria-label` or `title`). Add `data-dx-capture-text` to a clicked element to keep its text, such as `<button data-dx-capture-text>Book now</button>`. Only the clicked element's own attribute counts, not an ancestor's, and it never applies to form submits. Its text is still checked for card and social security numbers, and both its text and `ariaLabel` are dropped when the element contains a field, an editable region or opted-out content.
- `maskAllElementAttributes` leaves out `elementId`, `classes`, `href`, `name` and `dataAttributes`, since ids and classes are often built from record data and `href` can carry signed URLs. `selector` becomes structural, each element's tag and position (`main:nth-of-type(1) > button:nth-of-type(2)`), with no ids or classes from any ancestor. `role` is kept only when it is a WAI-ARIA role and `type` only when it is a standard input or button type.

These options cover element fields only. Page context (`url`, `path`, `title`, `referrer` and `campaign`) is sent in `systemContext.page` with every event and in the data of `$pageview`, `$pageleave` and `$autocapture`. It is controlled by `maskPersonalDataProperties` for query strings and by `beforeSend` (see [Privacy](#privacy)), for example to template record ids out of URLs and drop titles:

```js
const template = (url) => url.replace(/\/patients\/[^/?#]+/g, '/patients/:id')

const scrub = (fields) => {
  const result = { ...fields }
  for (const key of ['url', 'path', 'referrer', 'href']) {
    if (typeof result[key] === 'string') result[key] = template(result[key])
  }
  if ('title' in result) result.title = null
  return result
}

DashX.configure({
  ...,
  beforeSend: (event) => {
    if (!['$pageview', '$pageleave', '$autocapture'].includes(event.event)) return event
    return {
      ...event,
      data: scrub(event.data),
      systemContext: { ...event.systemContext, page: scrub(event.systemContext.page) },
    }
  },
})
```

Autocaptured events are sent in batches every 5 seconds or 20 events, and the last batch is flushed with `fetch(..., { keepalive: true })` when the page is hidden. `DashX.track()` sends right away, with keepalive, taking any queued events with it, so an event tracked just before a navigation still arrives. Calls made in the same tick share one request, and once the browser's 64KB limit on in-flight keepalive requests would be exceeded, the request is sent without keepalive rather than failing. It resolves once the event is sent and never rejects; failures are logged.

#### Sessions and campaigns

Every event sent from the browser, autocaptured or with `DashX.track()`, carries `systemContext.page` and a `systemContext.sessionId`. A session ends after 30 minutes without a tracked event, 24 hours after it started however active it stays, and on `DashX.reset()`. It is shared across tabs of the same site.

`utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content` on the landing URL fill `systemContext.campaign` for every event in that session, including after client-side navigation drops them from the URL.

#### Privacy

URLs and referrers are sent in full, query string included. To keep personal data out of them:

```js
DashX.configure({
  ...,
  // Replaces ad-click ids (gclid, fbclid, msclkid and similar) with `<masked>`.
  maskPersonalDataProperties: true,
  // Masks these query parameters too; only applies with maskPersonalDataProperties.
  customPersonalDataProperties: ['token', 'email'],
  // Runs on every event before it is sent. Return the event, edited as needed, or null to drop it.
  beforeSend: (event) => {
    if (event.event === '$pageleave') return null
    return event
  },
})
```

`beforeSend` also accepts an array of functions, run in order; the first to return `null` drops the event, and a function that throws drops it too. It applies to `DashX.track()` too.

### Keeping a member online from your app

A workspace member working in your own app can count as online for DashX auto-assignment, as an open DashX tab does. Give a client an `identityTokenProvider` that fetches a member token from your backend, and connect its socket:

```js
import { Client } from '@dashx/browser'

const member = new Client({
  publicKey: 'YOUR_PUBLIC_KEY',
  targetEnvironment: 'production',
  identityTokenProvider: () => fetch('/dashx/member-token').then((response) => response.text()),
})

member.connectWebSocket()
```

The client calls the provider before it connects, again about five minutes before each token expires, and once more if the server refuses a token. A provider that throws, or a fresh token that is refused too, leaves the socket closed and stops renewal until you call `connectWebSocket()` again, as does any other refusal (close codes 4400-4499). That call always fetches a fresh token. While the socket is connected, connecting or retrying, `isWebSocketActive` is true and `connectWebSocket()` does nothing, so calling it again never resets a retry backoff. A client with a provider stores nothing about its identity: its token, account uid and anonymous uid stay in memory, so the member's client and an end user's client on the same page never mix them up.

Renewal covers the socket opened with `connectWebSocket()`, which takes the same handlers and query parameters as `createWebSocketConnection()` and keeps them across every reconnect. A socket you create yourself with `createWebSocketConnection()` is yours to reconnect when the token changes.

Your backend mints the token with the key pair's private key, which must never reach the browser. Either call the `generateIdentityToken` query with `kind: MEMBER` and `uid` set to the member's account id or email (tokens last 12 hours), or sign an HS256 JWT yourself with the private key as the secret:

```json
{ "kind": "MEMBER", "uid": "<member account id>", "environment_id": "<that account's environment id>", "iat": 1700000000, "exp": 1700043200 }
```

`exp` must be after `iat` and at most 24 hours later. A member token keeps that member online and grants nothing beyond the public key: it does not sign the member in or reach their inbox. A page that also needs an end user's identity uses a second client for it.

Without a provider, set a new token with `setIdentity(undefined, token)` before the current one expires; the client reconnects with it.

## Contributing

- Make sure all the dependencies are installed:

```sh
yarn install
```

- To start dev server with hot reload:

```sh
yarn dev
```

- To create production build:

```sh
yarn build
```

- To publish package, make sure to login on npm cli and commit all the changes before running this:

```sh
yarn publish
git push origin main
```
