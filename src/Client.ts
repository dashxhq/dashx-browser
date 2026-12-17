import uuid from 'uuid-random'
import { ApolloCache, ApolloClient, ApolloLink, HttpLink, InMemoryCache, gql } from '@apollo/client/core'
import { SetContextLink } from '@apollo/client/link/context'
import { print } from 'graphql'
import type { ObservableQuery } from '@apollo/client/core'

import { pageContext, startAutocapture } from './autocapture'
import type { AutocaptureOptions, RunningAutocapture } from './autocapture'
import generateContext from './context'
import EventQueue from './EventQueue'
import type { PageContext, QueuedEvent } from './EventQueue'
import { PERSONAL_DATA_URL_PARAMS, maskQueryParams, runBeforeSend } from './privacy'
import type { BeforeSend } from './privacy'
import packageInfo from '../package.json'
import SearchRecordsInputBuilder, { FetchRecordsOptions, SearchRecordsOptions } from './SearchRecordsInputBuilder'
import WebSocketManager from './WebSocketManager'
import {
  AddItemToCartDocument,
  ApplyCouponToCartDocument,
  AssetDocument,
  FetchCartDocument,
  FetchContactsDocument,
  FetchInAppChatConversationDocument,
  LoadInAppChatAgentDocument,
  FetchInAppChatConversationsDocument,
  FetchInAppChatMessagesDocument,
  FetchInAppMessagesAggregateDocument,
  FetchInAppMessagesDocument,
  FetchProductVariantReleaseDocument,
  FetchProductVariantReleaseRuleDocument,
  FetchRecordDocument,
  FetchStoredPreferencesDocument,
  IdentifyAccountDocument,
  InvokeAiAgentDocument,
  LoadAiAgentDocument,
  MarkInAppChatConversationReadDocument,
  PrepareAssetDocument,
  RemoveCouponFromCartDocument,
  ResolveInAppChatConversationDocument,
  SaveContactsDocument,
  SaveStoredPreferencesDocument,
  SearchRecordsDocument,
  SendInAppChatMessageDocument,
  SubscribeContactDocument,
  SummarizeInAppChatConversationsDocument,
  SummarizeInAppChatMessagesDocument,
  SummarizeInAppChatUnreadDocument,
  TrackEventsDocument,
  TrackMessageDocument,
  TransferCartDocument,
  UnsubscribeContactDocument,
} from './generated'
import type {
  ContactStubInput,
  CountPrecision,
  FetchInAppMessagesQuery,
  FetchInAppMessagesQueryVariables,
  FetchProductVariantReleaseQuery,
  FetchProductVariantReleaseRuleQuery,
  InvokeAiAgentInput,
  InvokeAiAgentQuery,
  LoadAiAgentInput,
  LoadAiAgentQuery,
  SendInAppChatMessageMutation,
  SystemContextInput,
  TrackMessageInput,
} from './generated'
import { createLogger } from './logging'
import { DEFAULT_BASE_URI, TRACK_MESSAGE_STATUS } from './constants'
import { getItem, setItem } from './storage'
import { endSession, sessionCampaign, touchSession } from './session'
import type { DashXPushPayload } from './push-types'

const UPLOAD_RETRY_LIMIT = 5
const UPLOAD_RETRY_TIMEOUT = 3000

// Page size for paginated in-app notification fetches (initial page + each loadMore).
export const IN_APP_MESSAGES_PAGE_SIZE = 20

export const DEFAULT_IN_APP_UNREAD_COUNT_MAX = 100

// Mirrors the server's clamp, so a locally adjusted count never passes what a refetch returns.
const IN_APP_UNREAD_COUNT_MAX_LIMIT = 1000

function normalizeUnreadCountMax(max: number | null): number | null {
  if (max === null) return null
  if (!Number.isFinite(max)) return DEFAULT_IN_APP_UNREAD_COUNT_MAX
  return Math.min(IN_APP_UNREAD_COUNT_MAX_LIMIT, Math.max(1, Math.trunc(max)))
}

const WATCHED_QUERY_REFETCH_DELAY_MS = 250

type ReadAtChange = 'changed' | 'unchanged' | 'missing'

// Hand-written (not in src/generated) because codegen introspects a deployed API; fold it
// into the generated documents on the next codegen run against a backend that has it.
const TrackAllMessagesDocument = gql`
  mutation TrackAllMessages($input: TrackAllMessagesInput!) {
    trackAllMessages(input: $input) {
      success
    }
  }
`
// Printed rather than sent through Apollo: batches go out with `fetch(..., { keepalive })` so one
// flushed as the page unloads still arrives.
const TRACK_EVENTS_QUERY = print(TrackEventsDocument)
// Browsers fail a keepalive fetch outright once the page's in-flight keepalive bodies would pass
// 64KB; the margin leaves room for other scripts' keepalive requests.
const KEEPALIVE_BUDGET_BYTES = 60 * 1024
const UNIDENTIFIED_USER_ERROR = 'This operation can be performed only by an identified user. Ensure `dashx.identify` is run before calling this method.'

// Terminal close-code band. When the server closes the socket with a code in
// this range, the failure is terminal (bad credentials, missing account,
// forbidden) — reconnecting can't change the outcome, so the SDK stops.
// Everything else (network drops, abnormal 1006, internal errors) keeps
// retrying.
//
// This is intentionally a *range*, not a fixed list: the server can introduce
// new terminal codes (4401 ~ HTTP 401, 4403 ~ HTTP 403, etc.) without an SDK
// update. The codes must sit in 4000-4999 (the only application range browsers
// expose to JS), and the specific app-error code (e.g. 40100/40300) travels in
// the close *reason*, not the code.
const TERMINAL_CLOSE_CODE_MIN = 4400
const TERMINAL_CLOSE_CODE_MAX = 4499

const isTerminalCloseCode = (code: number): boolean => (
  code >= TERMINAL_CLOSE_CODE_MIN && code <= TERMINAL_CLOSE_CODE_MAX
)

// Also what the server sends when a member token expires on an open socket.
const UNAUTHORIZED_CLOSE_CODE = 4401
const IDENTITY_TOKEN_RENEW_BEFORE_EXPIRY_MS = 5 * 60 * 1000
const IDENTITY_TOKEN_RENEW_JITTER_MS = 60 * 1000
const IDENTITY_TOKEN_MIN_RENEW_DELAY_MS = 10 * 1000
const IDENTITY_TOKEN_RENEW_RETRY_MS = 30 * 1000

const CLIENT_CLOSE = { code: 1000, reason: 'Disconnected by client', wasClean: true }

function clientCloseEvent(): CloseEvent {
  return typeof CloseEvent === 'undefined'
    ? CLIENT_CLOSE as CloseEvent
    : new CloseEvent('close', CLIENT_CLOSE)
}

// Read without verifying the signature: only to schedule renewal and spot a refresh of the same
// identity, never to trust the token.
function identityTokenClaims(token: string | null): Record<string, unknown> | null {
  const payload = token?.split('.')[1]
  if (!payload) {
    return null
  }

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(globalThis.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
    return claims && typeof claims === 'object' ? claims : null
  } catch {
    return null
  }
}

function identityTokenExpiresAt(token: string): number | null {
  const exp = identityTokenClaims(token)?.exp
  return typeof exp === 'number' ? exp * 1000 : null
}

// The server closes a member socket when its token expires, so a member token refresh always reconnects.
function isRefreshOfSameUser(previous: string | null, next: string | null): boolean {
  const before = identityTokenClaims(previous)
  const after = identityTokenClaims(next)
  if (!before || !after || before.kind === 'MEMBER' || typeof before.uid !== 'string') {
    return false
  }
  return before.kind === after.kind && before.uid === after.uid
    && before.environment_id === after.environment_id
}

type WebSocketConnectionOptions = {
  onMessage?: (_message: WebsocketMessageType) => void
  onOpen?: () => void
  onClose?: (_event: CloseEvent) => void
  onError?: (_error: Event) => void
  onReconnect?: (_attempt: number) => void
  onReconnectFailed?: () => void
  queryParams?: Record<string, string>
  shouldReconnect?: boolean | ((_closeEvent: CloseEvent) => boolean)
}

// The client decides when the managed socket reconnects, so its owner passes only handlers and params.
type ManagedWebSocketOptions = Omit<WebSocketConnectionOptions, 'shouldReconnect'>

type ClientParams = {
  baseUri?: string,
  realtimeBaseUri?: string,
  publicKey: string,
  targetEnvironment: string,
  targetProduct?: string,
  targetVersion?: string,
  // Opt-in: `true` captures page views and page leaves; `{ clicks: true }` adds clicks and form submits.
  autocapture?: boolean | AutocaptureOptions,
  // Masks ad-click ids (`gclid`, `fbclid`, ...) in captured URLs and referrers.
  maskPersonalDataProperties?: boolean,
  // Extra query parameters masked alongside them; ignored unless `maskPersonalDataProperties`.
  customPersonalDataProperties?: string[],
  // Runs on every tracked event before it is sent; return `null` to drop the event.
  beforeSend?: BeforeSend | BeforeSend[],
  // Fetches an identity token from the host's backend: before the socket first connects, shortly
  // before each token expires, and once after the server refuses one. Its tokens are never persisted,
  // so another client on the page keeps its own. Such a client also keeps its account uid and
  // anonymous uid in memory only, so it never acts as the page's stored visitor.
  identityTokenProvider?: () => Promise<string>,
  // The unread count stops at this many (at most 1000) and reports `AT_LEAST` past it, so a
  // badge showing "99+" never waits on a full count. `null` counts exactly.
  inAppUnreadCountMax?: number | null,
}

type IdentifyParams = Record<string, any>

type UploadInputType = {
  file: File,
  resource?: string,
  attribute?: string,
}

type SubscriptionSucceededData = {
  channel: string,
}

type InAppMessages = FetchInAppMessagesQuery['messages']

type InAppMessageData = Pick<FetchInAppMessagesQuery['messages'][0], 'id' | 'readAt' | 'renderedContent' | 'sentAt'>

// Read/unread state change for an in-app notification, broadcast to the account's other
// tabs so they converge without a refetch of their own. Carries only the id + readAt.
type InAppMessageReadData = Pick<FetchInAppMessagesQuery['messages'][0], 'id' | 'readAt'>

// Two-way chat message. Distinct from `InAppMessageData` (notification-style
// broadcast). Shape derives from the `SendInAppChatMessage` selection; `turnSeq`
// rides WS events only (not a GraphQL field), so it's added here as optional.
type InAppChatMessageData = Pick<
  SendInAppChatMessageMutation['sendInAppChatMessage'],
  'id' | 'externalUid' | 'conversationId' | 'senderId' | 'aiRole' | 'renderedContent' | 'sentAt' | 'createdAt'
> & { turnSeq?: number }

// Scalar values accepted in a generic issue-property map. Deliberately excludes
// `null`: a null is ambiguous under JSONB containment on the filter side, and
// the write side rejects it — omit the key instead.
type ChatIssuePropertyValue = string | number | boolean

type SendInAppChatMessageArgs = {
  conversationId: string,
  identityId: string,
  content: Record<string, any>,
  clientMessageId: string,
}

type FetchInAppChatMessagesArgs = {
  conversationId: string,
  limit?: number,
  page?: number,
}

// ── InApp-chat conversation summaries (generic, domain-agnostic) ────────────
// Wire contract for the owner-scoped summary ops. `status`/`lastSenderKind`
// are capped strings on the wire; the SDK narrows them to these documented
// unions at the method boundary. `context`/`topic` are `null` (not omitted)
// when absent; the backend derives every field from the first visitor-visible
// message's sanitized metadata, so a consumer never parses raw `data`.
type ChatStatus = 'DRAFT' | 'ACTIVE' | 'RESOLVED'
type LastSenderKind = 'VISITOR' | 'AGENT' | 'SYSTEM'

type ChatConversationContext = {
  kind: string,
  subtype: string | null,
  id: string,
  reference: string | null,
  name: string | null,
}

type ChatConversationTopic = {
  id: string,
  label: string,
}

type AssignedGroupSummary = {
  id: string,
  name: string,
}

type ChatConversationSummary = {
  conversationId: string,
  category: string,
  context: ChatConversationContext | null,
  topic: ChatConversationTopic | null,
  status: ChatStatus,
  title: string,
  lastMessagePreview: string | null,
  lastMessageAt: string | null,
  lastSenderKind: LastSenderKind | null,
  activityAt: string,
  assignedGroups: AssignedGroupSummary[],
  // Visitor-inbound messages sorting after the conversation's read cursor.
  // Always a number (a COUNT never yields null); the visitor's own messages
  // never contribute. Cleared via `markInAppChatConversationRead`.
  unreadCount: number,
}

type FetchInAppChatConversationsArgs = {
  identityId: string,
  limit?: number,
  page?: number,
  statuses?: ChatStatus[],
  // Generic issue-property equality filter, matched by JSONB containment
  // against the conversation's current non-test issues. Replaces the removed
  // `category`/`contextKind`/`contextSubtype`/`contextId` params — those read
  // presentation metadata, which is no longer filterable.
  properties?: Record<string, ChatIssuePropertyValue>,
}

// Same filters as the list op, minus limit/page: the inbox count that drives
// client-side pagination (`hasNextPage = page * pageSize < count`).
type SummarizeInAppChatConversationsArgs = {
  identityId: string,
  statuses?: ChatStatus[],
  properties?: Record<string, ChatIssuePropertyValue>,
}

type FetchInAppChatConversationArgs = {
  identityId: string,
  conversationId: string,
}

type LoadInAppChatAgentArgs = {
  identityId: string,
}

// The AI agent answering a chat identity, with the welcome messages and quick replies to show
// before the visitor's first message.
type InAppChatAgent = {
  id: string,
  name: string,
  avatar?: string | null,
  starterMessages: AiAgentStarterMessage[],
  starterSuggestions: AiAgentStarterSuggestion[],
  showStarterSuggestionLabel: boolean,
}

type SummarizeInAppChatMessagesArgs = {
  conversationId: string,
}

// Global unread across every conversation the visitor owns for this chat
// identity — the nav badge. Same owner scope as the inbox list.
type SummarizeInAppChatUnreadArgs = {
  identityId: string,
}

// `lastMessageId` is REQUIRED: the newest message the caller actually observed.
// The server validates it is a visible message of that conversation and stores
// it as an ordered read cursor — no client clock is sent and there is no
// server-stamped fallback, so a conversation with nothing rendered yet must not
// call this at all (omitting the id is an `InvalidArgumentError`).
type MarkInAppChatConversationReadArgs = {
  identityId: string,
  conversationId: string,
  lastMessageId: string,
}

type ResolveInAppChatConversationArgs = {
  identityId: string,
  conversationId: string,
}

type ChatChannelSubscription = {
  channelName: string,
  conversationId: string | null,
  handler: (_message: InAppChatMessageData) => void,
  onReconnectAck?: () => void,
  acked: boolean,
  readyTimedOut: boolean,
  resolveReady: () => void,
}

type ProductVariantReleaseRule = FetchProductVariantReleaseRuleQuery['productVariantReleaseRule']

type ProductVariantRelease = FetchProductVariantReleaseQuery['productVariantRelease']

type AiAgent = LoadAiAgentQuery['loadAiAgent']

type AiNotification = InvokeAiAgentQuery['invokeAiAgent']

type AiAgentStarterMessage = {
  content: string
}

type AiAgentStarterSuggestion = {
  label?: string,
  content: string
}

type ConnectionData = {
  connectionId: string
}

type SubscribeData = {
  accountUid?: string | null,
  accountAnonymousUid?: string | null,
  targetProduct?: string | null,
  channelName?: string | null
}

/* eslint-disable no-unused-vars */
enum WebsocketMessage {
  PING = 'PING',
  PONG = 'PONG',
  CONNECTED = 'CONNECTED',
  SUBSCRIBE = 'SUBSCRIBE',
  UNSUBSCRIBE = 'UNSUBSCRIBE',
  SUBSCRIPTION_SUCCEEDED = 'SUBSCRIPTION_SUCCEEDED',
  IN_APP_MESSAGE = 'IN_APP_MESSAGE',
  IN_APP_MESSAGE_READ = 'IN_APP_MESSAGE_READ',
  IN_APP_MESSAGES_READ_ALL = 'IN_APP_MESSAGES_READ_ALL',
  IN_APP_CHAT_MESSAGE = 'IN_APP_CHAT_MESSAGE',
  PRODUCT_VARIANT_RELEASE_RULE_UPDATED = 'PRODUCT_VARIANT_RELEASE_RULE_UPDATED',
}
/* eslint-enable no-unused-vars */

type WebsocketMessageType =
  | { type: WebsocketMessage.PING }
  | { type: WebsocketMessage.PONG }
  | { type: WebsocketMessage.CONNECTED, data: ConnectionData }
  | { type: WebsocketMessage.SUBSCRIBE, data: SubscribeData }
  | { type: WebsocketMessage.UNSUBSCRIBE, data: SubscribeData }
  | { type: WebsocketMessage.SUBSCRIPTION_SUCCEEDED, data: SubscriptionSucceededData }
  | { type: WebsocketMessage.IN_APP_MESSAGE, data: InAppMessageData }
  | { type: WebsocketMessage.IN_APP_MESSAGE_READ, data: InAppMessageReadData }
  | { type: WebsocketMessage.IN_APP_MESSAGES_READ_ALL, data: { readAt: string } }
  | { type: WebsocketMessage.IN_APP_CHAT_MESSAGE, data: InAppChatMessageData }
  | { type: WebsocketMessage.PRODUCT_VARIANT_RELEASE_RULE_UPDATED, data: ProductVariantReleaseRule }

type FirebaseMessaging = {
  getToken(_options?: { vapidKey?: string; serviceWorkerRegistration?: ServiceWorkerRegistration }): Promise<string>
  onMessage(_handler: (_payload: any) => void): () => void
  deleteToken(): Promise<boolean>
}

type SubscribeOptions = {
  vapidKey?: string
  // An already-registered service worker. Takes precedence over
  // `registerServiceWorker` if both are provided. Forwarded to Firebase's
  // `getToken` so Firebase reuses it instead of auto-registering.
  serviceWorkerRegistration?: ServiceWorkerRegistration
  // Path to a service worker script to register before subscribing. The SDK
  // calls `navigator.serviceWorker.register(path)` and uses the resulting
  // registration. Most apps pass `'/firebase-messaging-sw.js'`.
  registerServiceWorker?: string
  // Tag string associated with the DashX Contact record created or updated by
  // this subscribe call. Forwarded verbatim to the `SubscribeContact`
  // mutation's `tag` input field; use it to segment subscriptions (e.g.
  // "mobile", "web", or a workspace identifier).
  tag?: string
  // When true (default), the SDK calls `registration.showNotification` on
  // foreground pushes so the banner appears even when the app tab is focused.
  // Set to false if you render your own in-app UI from the
  // `onPushNotificationReceived` callback and don't want the system banner
  // duplicating it. Firebase's `onMessage` only fires in foreground — the
  // service worker's `onBackgroundMessage` handles the hidden-tab case and is
  // unaffected by this flag.
  showForegroundNotifications?: boolean
}

type AttachForegroundMessagingOptions = {
  // An already-registered service worker. Takes precedence over
  // `registerServiceWorker`. Pass this when your app registers the SW
  // elsewhere (e.g. a Vite plugin) and you want the SDK to reuse that
  // registration directly.
  serviceWorkerRegistration?: ServiceWorkerRegistration
  // Path to a service worker script to register. The SDK calls
  // `navigator.serviceWorker.register(path)` internally and uses the
  // resulting registration to render foreground banners. Pass this when you
  // want the SW active at app mount, not lazily on first Subscribe click —
  // without an active SW, `onPushNotificationReceived` still fires but the
  // system banner can't render. Most apps pass `'/firebase-messaging-sw.js'`.
  registerServiceWorker?: string
}

type PushNotificationCallback = (_payload: DashXPushPayload) => void

type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported'

type TrackMessageParams = {
  id: TrackMessageInput['id']
  status: TrackMessageInput['status']
  timestamp?: TrackMessageInput['timestamp']
}

const IN_APP_CHAT_CHANNEL_PREFIX = 'in_app_chat:conversation:'

// Fallback key for a chat notification's click handler when it carries no tag
// (i.e. no conversation id). Shared by the producer and the SW-click bridge.
const IN_APP_CHAT_CLICK_KEY_FALLBACK = 'in_app_chat:default'

// `IN_APP_CHAT_MESSAGE` events carry `conversationId` but not the channel, so
// the conversation id is parsed from the channel name to route events.
function parseChatChannelConversationId(channelName: string): string | null {
  return channelName.startsWith(IN_APP_CHAT_CHANNEL_PREFIX)
    ? channelName.slice(IN_APP_CHAT_CHANNEL_PREFIX.length)
    : null
}

// `ready` rejects (not hangs) if no ack arrives — the WS error frame carries no
// channel, so timeout is the only reliable per-channel failure signal.
const SUBSCRIBE_ACK_TIMEOUT_MS = 10000

class Client {
  #accountAnonymousUid!: string

  #accountUid: string | null = null

  #identityToken: string | null = null

  #websocketManager: WebSocketManager | null = null

  // Between `connectWebSocket` and `disconnectWebSocket`, including while a provider fetches a token.
  #websocketRequested = false

  #managedWebSocketOptions: ManagedWebSocketOptions = {}

  // What the current socket was opened with. `connectWebSocket(options)` on an active socket only
  // stores its options for the next connection, so these are the handlers that socket still calls.
  #currentSocketOptions: ManagedWebSocketOptions = {}

  #identityTokenProvider: (() => Promise<string>) | null

  #identityTokenRefresh: Promise<void> | null = null

  #identityTokenRenewalTimer: ReturnType<typeof setTimeout> | null = null

  // One refresh per refusal: a fresh token refused again is terminal, not a loop.
  #refreshedAfterUnauthorized = false

  #stoppedTerminally = false

  // The server sent CONNECTED on the managed socket's current connection, so it took that token.
  #managedSocketAccepted = false

  // The most recent manager from `createWebSocketConnection` (covers both the
  // `connectWebSocket` and the React-provider `createWebSocketConnection` paths),
  // used to send chat channel SUBSCRIBE frames.
  #activeWebsocketManager: WebSocketManager | null = null

  #chatChannelSubscriptions: Set<ChatChannelSubscription> = new Set()

  #messageCallbacks: Set<(_message: InAppMessageData) => void> = new Set()

  #firebaseMessaging: FirebaseMessaging | null = null

  #foregroundMessageUnsubscribe: (() => void) | null = null

  #pushNotificationCallbacks: Set<PushNotificationCallback> = new Set()

  #serviceWorkerRegistration: ServiceWorkerRegistration | null = null

  // Counts explicitly-supplied registrations, so an async lookup below can tell it was superseded.
  // NOT bumped per attempt: `attachForegroundMessaging` makes two lookups back to back and the second
  // must not invalidate the first.
  #explicitServiceWorkerRegistrations = 0

  // Click handlers for chat notifications shown via the service-worker path,
  // keyed by notification tag. Invoked when the SW bridges a notificationclick
  // back to the page (see `#ensureInAppChatClickBridge`).
  #inAppChatNotificationClickHandlers: Map<string, () => void> = new Map()

  #inAppChatClickBridgeAttached: boolean = false

  #showForegroundNotifications: boolean = true

  #subscribePromise: Promise<{ id: string; value: string }> | null = null

  #watchedQueries: Set<{ refetch: () => void | Promise<unknown>; name: string }> = new Set()

  // Watched-query names (or every query, via `null`) waiting on `#refetchTimer`.
  #pendingRefetch: Set<string> | null = new Set()

  #refetchTimer: ReturnType<typeof setTimeout> | null = null

  // Highest in-app notification page currently loaded into the cache; `fetchMoreInAppMessages`
  // fetches the next one. Reset to 1 whenever the list is (re)fetched from the top.
  #inAppMessagesPage = 1

  // Account the shared list observable was created for.
  #inAppMessagesUid: string | null = null

  // Bumped whenever the list is reset to page 1 (created, torn down, or a page-1 refetch
  // starts or settles); a page fetched across a bump is dropped.
  #inAppMessagesGeneration = 0

  #inAppMessagesRefetch: Promise<unknown> | null = null

  // The single shared watched in-app notifications query, so `fetchMoreInAppMessages` can
  // page it with the same query rather than firing a separate one. Shared across all
  // watchers (they observe the same canonical query) and torn down only when the last one
  // unsubscribes - see `#inAppMessagesWatcherCount`.
  #inAppMessagesObservable: ObservableQuery<
    FetchInAppMessagesQuery,
    FetchInAppMessagesQueryVariables
  > | null = null

  // Live `watchFetchInAppMessages` subscriber count; the shared observable + page cursor are
  // only reset/created on the first watcher and disposed on the last.
  #inAppMessagesWatcherCount = 0

  graphqlClient!: ApolloClient

  baseUri: string

  realtimeBaseUri: string

  publicKey: string

  targetEnvironment: string

  targetProduct?: string

  targetVersion?: string

  context: SystemContextInput

  #eventQueue: EventQueue | null = null

  #autocapture: RunningAutocapture | null = null

  #keepaliveBytesInFlight = 0

  #maskedUrlParams: string[]

  #beforeSend: BeforeSend | BeforeSend[] | undefined

  #inAppUnreadCountMax: number | null

  private logger = createLogger('CLIENT')

  constructor({
    publicKey,
    baseUri = DEFAULT_BASE_URI,
    realtimeBaseUri = 'wss://realtime.dashx.com',
    targetEnvironment,
    targetProduct,
    targetVersion,
    autocapture,
    maskPersonalDataProperties = false,
    customPersonalDataProperties = [],
    beforeSend,
    identityTokenProvider,
    inAppUnreadCountMax = DEFAULT_IN_APP_UNREAD_COUNT_MAX,
  }: ClientParams) {
    this.baseUri = baseUri
    this.realtimeBaseUri = realtimeBaseUri
    this.publicKey = publicKey
    this.targetEnvironment = targetEnvironment
    this.targetProduct = targetProduct
    this.targetVersion = targetVersion
    this.#maskedUrlParams = maskPersonalDataProperties
      ? [ ...PERSONAL_DATA_URL_PARAMS, ...customPersonalDataProperties ]
      : []
    this.#beforeSend = beforeSend
    this.#identityTokenProvider = identityTokenProvider ?? null
    this.#inAppUnreadCountMax = normalizeUnreadCountMax(inAppUnreadCountMax)
    this.context = generateContext()
    this.loadIdentity()
    this.initGraphqlClient()

    if (autocapture) {
      this.startAutocapture(autocapture === true ? {} : autocapture)
    }
  }

  get accountAnonymousUid(): string | null {
    return this.#accountAnonymousUid
  }

  private set accountAnonymousUid(uid: string) {
    if (!uuid.test(uid)) {
      throw new Error('Anonymous UID must be a valid UUID')
    }

    this.#accountAnonymousUid = uid
    if (!this.#identityTokenProvider) {
      setItem('accountAnonymousUid', this.#accountAnonymousUid)
    }
  }

  get accountUid(): string | null {
    return this.#accountUid
  }

  private set accountUid(uid: string | number | null) {
    const previousUid = this.#accountUid
    if (uid == null) {
      this.#accountUid = uid
    } else {
      this.#accountUid = String(uid)
    }

    if (this.#accountUid !== previousUid) {
      this.#cancelScheduledRefetch()
    }

    if (!this.#identityTokenProvider) {
      setItem('accountUid', this.#accountUid)
    }

    // If WebSocket is connected and we just set an accountUid, subscribe to in-app messages
    if (this.#accountUid && this.#websocketManager?.isConnected) {
      this.subscribeToInAppMessages()
    }
  }

  get identityToken(): string | null {
    return this.#identityToken
  }

  private set identityToken(token: string | null) {
    if (token == null) {
      this.#identityToken = token
    } else {
      this.#identityToken = String(token)
    }

    if (!this.#identityTokenProvider) {
      setItem('identityToken', this.#identityToken)
    }
  }

  private initGraphqlClient() {
    const httpLink = new HttpLink({ uri: this.baseUri })

    const authLink = new SetContextLink(({ headers }) => ({
      headers: {
        ...headers,
        ...this.#requestHeaders(),
      },
    }))

    this.graphqlClient = new ApolloClient({
      link: ApolloLink.from([ authLink, httpLink ]),
      cache: new InMemoryCache({
        typePolicies: {
          Query: {
            fields: {
              // Paginated in-app notifications: keep one cached list per accountUid
              // (ignoring page/limit) and append successive pages, so the watched
              // query grows as `fetchMoreInAppMessages` pulls more instead of each
              // page replacing the last. Page 1 (or a direct write) replaces.
              fetchInAppMessages: {
                keyArgs: [ 'input', [ 'accountUid' ] ],
                merge(existing: any[] = [], incoming: any[], { args }: any) {
                  if ((args?.input?.page ?? 1) <= 1) {
                    return incoming
                  }
                  const seen = new Set(existing.map((ref: any) => ref.__ref ?? ref.id))
                  return existing.concat(
                    incoming.filter((ref: any) => !seen.has(ref.__ref ?? ref.id)),
                  )
                },
              },
            },
          },
        },
      }),
      devtools: { enabled: true },
      defaultOptions: {
        watchQuery: {
          fetchPolicy: 'cache-and-network',
        },
      },
    })
  }

  #requestHeaders(): Record<string, string> {
    return {
      'X-Public-Key': this.publicKey,
      'X-Target-Environment': this.targetEnvironment,
      ...(this.#identityToken ? { 'X-Identity-Token': this.#identityToken } : {}),
    }
  }

  private loadIdentity() {
    if (this.#identityTokenProvider) {
      this.accountAnonymousUid = uuid()
      return
    }

    this.accountAnonymousUid = getItem('accountAnonymousUid') || uuid()
    this.accountUid = getItem('accountUid') || null
    this.identityToken = getItem('identityToken') || null
  }

  identify(_uid: string): Promise<Response>
  identify(_options: IdentifyParams): Promise<Response>
  identify(options?: string | IdentifyParams): Promise<any> | void {
    let variables: { input: Record<string, any> }

    if (typeof options === 'string') {
      this.accountUid = options

      variables = {
        input: {
          uid: options,
        },
      }
    } else {
      this.accountUid = options?.uid as string

      variables = {
        input: {
          uid: options?.uid,
          anonymousUid: this.#accountAnonymousUid,
          ...options,
        },
      }
    }

    return this.graphqlClient.mutate({ mutation: IdentifyAccountDocument, variables })
      .then((response) => response.data)
  }

  setIdentity(uid?: string | null, token?: string | null): void {
    // Arg-count-sensitive semantics, back-compat with the pre-token API:
    //   • 0 args -> log out: clear both uid and token.
    //   • 1 arg  -> set the uid and CLEAR the token. A caller switching identity
    //     with one arg must not keep sending the previous visitor's stale token.
    //   • 2 args -> per-argument: `undefined` leaves that field unchanged, `null`
    //     explicitly clears it. This is what enables a token-only refresh
    //     (`setIdentity(undefined, newToken)`) without wiping the account uid.
    const argCount = arguments.length
    let nextUid: string | null | undefined
    let nextToken: string | null | undefined
    if (argCount === 0) {
      nextUid = null
      nextToken = null
    } else if (argCount === 1) {
      nextUid = uid
      nextToken = null
    } else {
      nextUid = uid
      nextToken = token
    }

    const tokenChanged = nextToken !== undefined && nextToken !== this.#identityToken
    const sameUser = tokenChanged && isRefreshOfSameUser(this.#identityToken, nextToken ?? null)
    if (nextUid !== undefined) {
      this.accountUid = nextUid
    }
    if (nextToken !== undefined) {
      this.identityToken = nextToken
    }

    // A cleared token (logout) must drop chat subscriptions so they aren't
    // re-sent on reconnect and keep delivering the previous visitor's events. A
    // token refresh for the same visitor keeps them (re-subscribed on reconnect).
    if (tokenChanged && nextToken === null) {
      this.#chatChannelSubscriptions.clear()
    }

    // Reconnect the client-managed socket (`connectWebSocket`) so the server
    // re-resolves the visitor — or drops them, on logout — from the new token;
    // InApp Chat ownership keys off it. SCOPE: this covers only
    // `#websocketManager`. Consumers who own their socket via
    // `createWebSocketConnection` (e.g. @dashx/react's provider) must reconnect
    // on identity change themselves — the client can't safely recreate a socket
    // whose handlers it doesn't own.
    // Also when the socket is retrying or was closed for auth: its URL still carries the old token.
    // A refresh for the same user leaves an accepted socket open, since the server checks the token
    // only as a socket connects; reconnecting would loop for an app that refetches a freshly minted
    // token whenever its socket opens. The next reconnect uses the new token. A socket still in its
    // handshake reconnects: the server may yet refuse the old token it carries.
    if (tokenChanged && this.#websocketRequested) {
      if (sameUser && this.#managedSocketAccepted && this.#websocketManager?.isConnected) {
        this.#websocketManager.setUrl(this.#webSocketUrl(this.#managedQueryParams()))
      } else {
        this.logger.log('Identity token changed — reconnecting the WebSocket')
        this.#openManagedWebSocket()
      }
    }
  }

  setAnonymousIdentity(uid: string): void {
    this.accountAnonymousUid = uid
  }

  reset(): void {
    this.accountAnonymousUid = uuid()
    // Clear identity via `setIdentity()` so chat subscriptions are dropped and
    // the client-managed socket reconnects under the new anonymous identity. A
    // direct `accountUid`/`identityToken` reset would leave the socket
    // authenticated and still receiving the previous visitor's chat events.
    this.setIdentity()
    endSession()
    this.#foregroundMessageUnsubscribe?.()
    this.#foregroundMessageUnsubscribe = null
    this.#firebaseMessaging = null
    setItem('fcmToken', null)
  }

  // Resolves once the event has been sent; failures are logged, never thrown.
  track(event: string, data?: Record<string, any>): Promise<void> {
    const queued = runBeforeSend<QueuedEvent>({
      event,
      data,
      accountUid: this.#accountUid,
      accountAnonymousUid: this.#accountAnonymousUid,
      timestamp: new Date().toISOString(),
      systemContext: typeof window === 'undefined'
        ? this.context
        : this.#pageSystemContext(this.#autocapture?.currentPage() ?? pageContext(document.referrer, this.#maskUrl)),
    }, this.#beforeSend)

    if (!queued) return Promise.resolve()

    const queue = this.#ensureEventQueue()
    if (!queue.enqueue(queued)) return Promise.resolve()
    // Sent now, not on the batch timer, so an event tracked just before a navigation still arrives.
    return queue.flushSoon({ keepalive: true })
  }

  startAutocapture(options: AutocaptureOptions = {}): void {
    if (typeof window === 'undefined') return

    this.stopAutocapture()
    this.#ensureEventQueue()
    this.#autocapture = startAutocapture(
      options,
      (event, data, page) => this.#enqueueTrackedEvent(event, data, page),
      () => { void this.#eventQueue?.flush({ keepalive: true }) },
      this.#maskUrl,
    )
  }

  stopAutocapture(): void {
    if (!this.#autocapture) return

    this.#autocapture.stop()
    this.#autocapture = null
    void this.#eventQueue?.flush({ keepalive: true })
  }

  #ensureEventQueue(): EventQueue {
    this.#eventQueue ??= new EventQueue((events, sendOptions) => this.#sendTrackedEvents(events, sendOptions))
    return this.#eventQueue
  }

  #enqueueTrackedEvent(event: string, data: Record<string, unknown>, page: PageContext): void {
    const queued = runBeforeSend({
      event,
      data,
      accountUid: this.#accountUid,
      accountAnonymousUid: this.#accountAnonymousUid,
      timestamp: new Date().toISOString(),
      systemContext: this.#pageSystemContext(page),
    }, this.#beforeSend)

    if (queued) this.#eventQueue?.enqueue(queued)
  }

  #maskUrl = (url: string): string => maskQueryParams(url, this.#maskedUrlParams)

  #pageSystemContext(page: PageContext): QueuedEvent['systemContext'] {
    const sessionId = touchSession()
    const campaign = sessionCampaign(sessionId, page.url)
    return { ...this.context, page, sessionId, ...(campaign ? { campaign } : {}) }
  }

  async #sendTrackedEvents(events: QueuedEvent[], { keepalive }: { keepalive: boolean }): Promise<void> {
    const payload = JSON.stringify({ query: TRACK_EVENTS_QUERY, variables: { input: { events } } })
    const bytes = new TextEncoder().encode(payload).length
    const useKeepalive = keepalive && this.#keepaliveBytesInFlight + bytes <= KEEPALIVE_BUDGET_BYTES
    if (useKeepalive) this.#keepaliveBytesInFlight += bytes

    try {
      const response = await fetch(this.baseUri, {
        method: 'POST',
        keepalive: useKeepalive,
        headers: { 'Content-Type': 'application/json', ...this.#requestHeaders() },
        body: payload,
      })
      const body = await response.json().catch(() => null)
      if (!response.ok || body?.errors) {
        this.logger.error('Failed to track events:', body?.errors ?? response.status)
      }
    } catch (error) {
      this.logger.error('Failed to track events:', error)
    } finally {
      if (useKeepalive) this.#keepaliveBytesInFlight -= bytes
    }
  }

  trackMessage({ id, status, timestamp }: TrackMessageParams) {
    const submittedAt = timestamp || new Date().toISOString()
    const variables = {
      input: {
        id,
        status,
        timestamp: submittedAt,
      },
    }

    let update
    if (status === 'READ' || status === 'UNREAD') {
      if (!this.#accountUid) {
        throw new Error(UNIDENTIFIED_USER_ERROR)
      }

      const accountUid = this.#accountUid
      update = (cache: ApolloCache) => {
        const delta = status === 'READ' ? -1 : 1
        const change = this.#writeMessageReadAt(cache, id, status === 'UNREAD' ? null : submittedAt)

        // The read frame for this same change can land first and already have refreshed the count.
        if (change !== 'unchanged') {
          this.#adjustUnreadCount(cache, delta, accountUid)
        }
      }
    }

    return this.graphqlClient.mutate({
      mutation: TrackMessageDocument,
      variables,
      update,
    })
  }

  // Marks every unread in-app message for the identified account as read, up to
  // `timestamp` - one mutation instead of one trackMessage per message, covering unread
  // messages beyond the pages the client has loaded. The server applies the write
  // asynchronously, so the cache is swept optimistically here (loaded messages' readAt +
  // the unread badge) rather than refetched.
  trackAllMessages({ timestamp }: { timestamp?: string } = {}) {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const accountUid = this.#accountUid
    const readAt = timestamp || new Date().toISOString()

    const update = (cache: ApolloCache) => {
      const existingMessages = cache.readQuery({
        query: FetchInAppMessagesDocument,
        variables: { input: { accountUid } },
      })

      // Mirror the server's watermark: only sweep messages sent up to `readAt`. A message
      // that arrived while the mutation was in flight (or after an explicit past
      // timestamp) stays unread here, exactly as it will on the server.
      const watermark = new Date(readAt).getTime()
      let remainingUnread = 0
      existingMessages?.messages?.forEach((message) => {
        if (message.readAt) return

        if (!message.sentAt || new Date(message.sentAt).getTime() > watermark) {
          remainingUnread += 1
          return
        }

        cache.writeFragment({
          data: {
            id: message.id,
            readAt,
            __typename: 'Message',
          },
          fragment: gql`
            fragment MarkAllMessagesRead on Message {
              id
              readAt
            }
          `,
        })
      })

      // Optimistically settle the badge only for the default "now" watermark, where
      // anything unread beyond the loaded pages necessarily predates it (new arrivals are
      // prepended into the cache), so the loaded post-watermark messages are the only
      // unread left. With an explicit (possibly past) timestamp that inference fails -
      // unloaded unread messages may be newer than the watermark - so leave the aggregate
      // alone; the server's read-all frame refetches it once the bulk write lands.
      if (!timestamp) {
        this.#writeUnreadCount(cache, remainingUnread, 'EXACT', accountUid)
      }
    }

    return this.graphqlClient.mutate({
      mutation: TrackAllMessagesDocument,
      variables: { input: { accountUid, timestamp: readAt } },
      update,
    })
  }

  async fetchInAppMessages(): Promise<{ hasMore: boolean }> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    this.#inAppMessagesPage = 1

    const fetchInAppMessagesVariables = {
      input: {
        accountUid: this.#accountUid,
        limit: IN_APP_MESSAGES_PAGE_SIZE,
        page: 1,
      },
    }

    const [ messagesResult ] = await Promise.all([
      this.graphqlClient.query({
        query: FetchInAppMessagesDocument,
        variables: fetchInAppMessagesVariables,
        fetchPolicy: 'network-only',
      }),
      this.graphqlClient.query({
        query: FetchInAppMessagesAggregateDocument,
        variables: this.#unreadAggregateVariables(),
        fetchPolicy: 'network-only',
      }),
    ])

    return { hasMore: (messagesResult.data?.messages ?? []).length === IN_APP_MESSAGES_PAGE_SIZE }
  }

  // Pages the watched in-app notifications query forward: `fetchMore` re-runs the same
  // query with the next page and the `fetchInAppMessages` merge policy appends it, so the
  // watcher re-emits the grown list. Returns whether a further page likely exists (the
  // page came back full). No-ops until `watchFetchInAppMessages` has set up the query.
  async fetchMoreInAppMessages(): Promise<{ hasMore: boolean }> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const observable = this.#inAppMessagesObservable
    if (!observable || this.#inAppMessagesUid !== this.#accountUid) {
      return { hasMore: false }
    }

    if (this.#inAppMessagesRefetch) {
      await this.#inAppMessagesRefetch.catch(() => {})
      if (this.#inAppMessagesObservable !== observable || this.#inAppMessagesUid !== this.#accountUid) {
        return { hasMore: true }
      }
    }
    const generation = this.#inAppMessagesGeneration

    const nextPage = this.#inAppMessagesPage + 1
    const variables = {
      input: {
        accountUid: this.#accountUid,
        limit: IN_APP_MESSAGES_PAGE_SIZE,
        page: nextPage,
      },
    }

    // Fetched outside the cache and merged only if the list wasn't reset meanwhile: a page
    // that lands after a reset to page 1 would append out of order.
    const result = await this.graphqlClient.query({
      query: FetchInAppMessagesDocument,
      variables,
      fetchPolicy: 'no-cache',
      // A deduplicated call could be handed a response requested before a reset.
      context: { queryDeduplication: false },
    })

    // Discarded, not exhausted: report more so the next scroll retries from the new cursor.
    if (this.#inAppMessagesGeneration !== generation || this.#accountUid !== variables.input.accountUid) {
      return { hasMore: true }
    }

    const messages = result.data?.messages ?? []
    this.graphqlClient.cache.writeQuery({
      query: FetchInAppMessagesDocument,
      variables,
      data: { messages: messages.map((message) => ({ ...message, __typename: 'Message' as const })) },
    })
    this.#inAppMessagesPage = nextPage

    return { hasMore: messages.length === IN_APP_MESSAGES_PAGE_SIZE }
  }

  addInAppMessageToCache(message: InAppMessageData): void {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const fetchInAppMessagesVariables = {
      input: {
        accountUid: this.#accountUid,
      },
    }

    const existingMessages = this.graphqlClient.readQuery({
      query: FetchInAppMessagesDocument,
      variables: fetchInAppMessagesVariables,
    })

    this.graphqlClient.writeQuery({
      query: FetchInAppMessagesDocument,
      data: {
        messages: [
          // A realtime frame can race the server's sent_at stamp and carry null; default
          // to now (this runs at delivery) so consumers never render a null date.
          { ...message, sentAt: message.sentAt ?? new Date().toISOString(), __typename: 'Message' },
          ...existingMessages?.messages || [],
        ],
      },
      variables: fetchInAppMessagesVariables,
    })

    this.#adjustUnreadCount(this.graphqlClient.cache, 1)
  }

  // Patches a message's readAt in the cache. 'missing' means the message isn't cached.
  #writeMessageReadAt(
    cache: ApolloCache,
    id: string,
    readAt: Date | string | null,
    { replaceTimestamp = false }: { replaceTimestamp?: boolean } = {},
  ): ReadAtChange {
    const fragment = gql`
      fragment UpdateMessage on Message {
        id
        readAt
      }
    `
    const cacheId = cache.identify({ __typename: 'Message', id })
    const existing = cacheId
      ? cache.readFragment<{ id: string; readAt: string | null }>({ id: cacheId, fragment })
      : null

    if (!existing) return 'missing'
    if (Boolean(existing.readAt) === Boolean(readAt)) {
      if (replaceTimestamp && readAt && existing.readAt !== readAt) {
        cache.writeFragment({ data: { id, readAt, __typename: 'Message' }, fragment })
      }
      return 'unchanged'
    }

    cache.writeFragment({
      data: { id, readAt, __typename: 'Message' },
      fragment,
    })

    return 'changed'
  }

  #unreadAggregateVariables(accountUid: string = this.#accountUid!) {
    return {
      input: {
        accountUid,
        filter: {
          readAt: 'null',
        },
        maxCount: this.#inAppUnreadCountMax,
      },
    }
  }

  #writeUnreadCount(
    cache: ApolloCache,
    count: number,
    precision: CountPrecision,
    accountUid: string = this.#accountUid!,
  ): void {
    const max = this.#inAppUnreadCountMax
    const capped = max != null && count > max
    cache.writeQuery({
      query: FetchInAppMessagesAggregateDocument,
      data: {
        messagesAggregate: {
          __typename: 'FetchInAppMessagesAggregateResponse',
          count: capped ? max : Math.max(0, count),
          precision: capped ? 'AT_LEAST' : precision,
        },
      },
      variables: this.#unreadAggregateVariables(accountUid),
    })
  }

  // No-op until the unread count has been loaded, so a guess never seeds the cache.
  #adjustUnreadCount(cache: ApolloCache, delta: number, accountUid: string = this.#accountUid!): void {
    const variables = this.#unreadAggregateVariables(accountUid)
    const current = cache.readQuery({ query: FetchInAppMessagesAggregateDocument, variables })?.messagesAggregate
    if (current?.count == null) return

    // `AT_LEAST` means more than `count` are unread, which still holds after subtracting a read.
    this.#writeUnreadCount(cache, current.count + delta, current.precision, accountUid)
  }

  // The count is refetched rather than adjusted: a cached row can be from an older snapshot
  // than the cached count, so a local delta can double-count.
  private handleInAppMessageRead({ id, readAt }: InAppMessageReadData): void {
    if (!this.#accountUid) return

    this.#writeMessageReadAt(this.graphqlClient.cache, id, readAt ?? null, { replaceTimestamp: true })
    this.scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
  }

  // Unloaded messages can be unread too, so only the count is refetched.
  private handleInAppMessagesReadAll({ readAt }: { readAt: string }): void {
    if (!this.#accountUid) return

    const { cache } = this.graphqlClient
    const existingMessages = cache.readQuery({
      query: FetchInAppMessagesDocument,
      variables: { input: { accountUid: this.#accountUid } },
    })
    const watermark = new Date(readAt).getTime()

    cache.batch({
      update: (c) => {
        existingMessages?.messages?.forEach((message) => {
          if (message.readAt || !message.sentAt) return
          if (new Date(message.sentAt).getTime() > watermark) return
          this.#writeMessageReadAt(c, message.id, readAt)
        })
      },
    })

    this.scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
  }

  watchFetchInAppMessages(callback: (_data: InAppMessages) => void): () => void {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    // First watcher creates the single shared observable (all watchers observe the same
    // canonical query); later watchers just subscribe to it. This keeps one page cursor and
    // one handle for `fetchMoreInAppMessages`, so an earlier watcher unmounting can't strand
    // a still-active one.
    if (!this.#inAppMessagesObservable) {
      this.#inAppMessagesPage = 1
      this.#inAppMessagesGeneration += 1
      this.#inAppMessagesUid = this.#accountUid

      this.#inAppMessagesObservable = this.graphqlClient.watchQuery({
        query: FetchInAppMessagesDocument,
        variables: {
          input: {
            accountUid: this.#accountUid,
            limit: IN_APP_MESSAGES_PAGE_SIZE,
            page: 1,
          },
        },
      })

      // Register for automatic refetch on WebSocket reconnection. Refetch reloads page 1
      // (the merge policy replaces on page <= 1), so reset the cursor to match - any pages
      // loaded via fetchMoreInAppMessages are dropped and re-pulled on demand.
      const watchedUid = this.#accountUid
      this.registerWatchedQuery(() => {
        if (this.#accountUid !== watchedUid) return undefined
        const observable = this.#inAppMessagesObservable
        if (!observable) return undefined

        this.#inAppMessagesPage = 1
        this.#inAppMessagesGeneration += 1
        const refetch = observable.refetch().finally(() => {
          if (this.#inAppMessagesObservable !== observable) return
          this.#inAppMessagesRefetch = null
        })
        this.#inAppMessagesRefetch = refetch
        return refetch
      }, 'watchFetchInAppMessages')
    }

    this.#inAppMessagesWatcherCount += 1

    const subscription = this.#inAppMessagesObservable.subscribe({
      next: (_response: any) => {
        // Apollo's first emission on a cold cache is a data-less loading placeholder;
        // passing it on as [] would read as an empty inbox.
        if (_response.data === undefined && _response.loading) return
        callback(_response.data?.messages ?? [])
      },
      error: (_err: any) => {
        this.logger.error(_err)
        callback([])
      },
    })

    return () => {
      subscription.unsubscribe()
      this.#inAppMessagesWatcherCount -= 1

      // Only tear down the shared observable once the last watcher is gone.
      if (this.#inAppMessagesWatcherCount <= 0) {
        this.#inAppMessagesWatcherCount = 0
        this.#inAppMessagesObservable = null
        this.#inAppMessagesUid = null
        this.#inAppMessagesRefetch = null
        this.#inAppMessagesGeneration += 1
        this.unregisterWatchedQuery('watchFetchInAppMessages')
      }
    }
  }

  // `precision` is `AT_LEAST` when more than `count` are unread (see `inAppUnreadCountMax`).
  watchFetchInAppMessagesAggregate(
    callback: (_count: number, _precision: CountPrecision) => void,
  ): () => void {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const variables = this.#unreadAggregateVariables()

    const observableQuery = this.graphqlClient.watchQuery({
      query: FetchInAppMessagesAggregateDocument,
      variables,
    })

    // Register this query for automatic refetch on WebSocket reconnection
    // A watcher bound to a previous account would query it with the new account's token.
    const watchedUid = this.#accountUid
    // Several consumers can watch the count; closing one must not stop the others' refetches.
    const unregister = this.#addWatchedQuery(
      () => (this.#accountUid === watchedUid ? observableQuery.refetch() : undefined),
      'watchFetchInAppMessagesAggregate',
    )

    const subscription = observableQuery.subscribe({
      next(_response: any) {
        // A refetch that fails mid-flight emits without data; keep the last known count
        // rather than flashing the badge to 0.
        const aggregate = _response.data?.messagesAggregate
        if (aggregate?.count != null) {
          callback(aggregate.count, aggregate.precision ?? 'EXACT')
        }
      },
      error: (_err: any) => {
        this.logger.error(_err)
        callback(0, 'EXACT')
      },
    })

    return () => {
      subscription.unsubscribe()
      unregister()
    }
  }

  subscribe(
    messaging: FirebaseMessaging,
    options?: SubscribeOptions,
  ): Promise<{ id: string; value: string }> {
    if (this.#subscribePromise) {
      return this.#subscribePromise
    }

    this.#subscribePromise = this.#performSubscribe(messaging, options)
      .finally(() => { this.#subscribePromise = null })

    return this.#subscribePromise
  }

  async #performSubscribe(
    messaging: FirebaseMessaging,
    options?: SubscribeOptions,
  ): Promise<{ id: string; value: string }> {
    this.#validateMessaging(messaging)

    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        throw new Error(`Notification permission ${permission}`)
      }
    }

    // Resolve the preferred registration up-front so we can pass it to
    // Firebase's `getToken` AND cache it for foreground banner rendering.
    // Prefers an explicit registration, falls back to registering from a
    // path, else lets Firebase auto-register inside `getToken`.
    this.#ensureServiceWorkerRegistration({
      registration: options?.serviceWorkerRegistration,
      registerPath: options?.registerServiceWorker,
    })

    const token = await messaging.getToken({
      vapidKey: options?.vapidKey,
      // Reuse whatever we cached above (via explicit option, registerPath,
      // or a prior attachForegroundMessaging call) so Firebase doesn't
      // register a second SW at the same scope.
      serviceWorkerRegistration: options?.serviceWorkerRegistration || this.#serviceWorkerRegistration || undefined,
    })

    // Remember the foreground render preference before any listener fires.
    this.#showForegroundNotifications = options?.showForegroundNotifications !== false

    const savedToken = getItem('fcmToken')
    if (savedToken === token) {
      this.logger.log('Already subscribed with this token')
      // Firebase `onMessage` listeners don't survive page reloads — the JS
      // scope they were registered in is gone. Rewire on every subscribe
      // call (even the "already registered with DashX" fast path), otherwise
      // repeat visits silently drop foreground pushes.
      this.#attachForegroundMessaging(messaging)
      return { id: '', value: token }
    }

    const variables = {
      input: {
        kind: 'WEB' as const,
        value: token,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        targetEnvironment: this.targetEnvironment,
        metadata: this.#buildSubscribeMetadata(),
        ...(options?.tag ? { tag: options.tag } : {}),
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: SubscribeContactDocument, variables })

    const result = response.data?.subscribeContact
    if (!result) {
      throw new Error('Failed to subscribe contact')
    }

    setItem('fcmToken', token)
    this.#attachForegroundMessaging(messaging)

    return result
  }

  /**
   * Wire Firebase's `messaging.onMessage` foreground listener without going
   * through the `subscribe` flow. Safe to call on every app mount — listeners
   * don't survive page reloads, so consumers who only call `subscribe` behind
   * an "Enable notifications" button still need a way to rewire after reload.
   * No permission prompt, no `getToken`, no DashX registration — just the
   * Firebase listener pipe.
   *
   * Pass `options.registerServiceWorker: '/firebase-messaging-sw.js'` (or
   * `options.serviceWorkerRegistration` if you register elsewhere) to ensure
   * the foreground system banner renders. Without either, the SDK only hits
   * `navigator.serviceWorker.ready`, which stays pending until something
   * else registers an SW — meaning the banner won't render on the first
   * push if `subscribe` hasn't been called yet.
   */
  attachForegroundMessaging(messaging: FirebaseMessaging, options?: AttachForegroundMessagingOptions): void {
    this.#validateMessaging(messaging)
    this.#ensureServiceWorkerRegistration({
      registration: options?.serviceWorkerRegistration,
      registerPath: options?.registerServiceWorker,
    })
    this.#attachForegroundMessaging(messaging)
  }

  /**
   * Returns the current Notification permission state, or `'unsupported'`
   * when the Notification API is unavailable (non-browser runtime, or very
   * restricted contexts). Useful for gating `subscribe()` so consumers can
   * avoid the SDK throwing on a permanently-denied permission.
   */
  getNotificationPermission(): NotificationPermissionState {
    if (typeof Notification === 'undefined') return 'unsupported'
    return Notification.permission as NotificationPermissionState
  }

  /**
   * Request browser notification permission. Thin public wrapper over
   * `Notification.requestPermission()` (the SDK also requests it internally in
   * `subscribe()`). Returns `'denied'` when the Notification API is unavailable,
   * so callers can branch without try/catch. Call this from a user gesture (e.g.
   * when the visitor opens chat) — browsers ignore/penalize on-load prompts.
   */
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (typeof Notification === 'undefined') return 'denied'
    if (Notification.permission !== 'default') return Notification.permission
    try {
      return await Notification.requestPermission()
    } catch {
      return Notification.permission
    }
  }

  /**
   * Show a foreground browser notification for an incoming In-App Chat message.
   * Foreground-only: the SDK is already running and received the message over
   * the WebSocket — this surfaces it via the Notifications API when the visitor
   * isn't looking at the chat. No-ops unless permission is `granted`.
   *
   * Prefers a page-context `new Notification` (so a click can focus the tab and
   * run `onClick`), and falls back to the registered service worker's
   * `showNotification` when the page constructor is unavailable (e.g. Android
   * Chrome). Embedders need NOT host a service worker for this to work on
   * desktop browsers.
   */
  showInAppChatNotification(options: {
    title: string
    body?: string
    tag?: string
    icon?: string
    onClick?: () => void
  }): void {
    if (this.getNotificationPermission() !== 'granted') return

    const { title, body = '', tag, icon, onClick } = options

    if (typeof Notification === 'function') {
      try {
        const notification = new Notification(title, { body, tag, icon })
        notification.onclick = () => {
          if (typeof window !== 'undefined') {
            try { window.focus() } catch { /* cross-origin / unavailable */ }
          }
          notification.close()
          onClick?.()
        }
        return
      } catch {
        // Some browsers (e.g. Android Chrome) forbid the page-context
        // constructor and require the service worker path below.
      }
    }

    if (this.#serviceWorkerRegistration) {
      // SW path: the page can't receive the click directly, so register the
      // click handler keyed by tag and bridge it through a SW `postMessage`
      // (see `#ensureInAppChatClickBridge` + sw-helper `onNotificationClick`).
      const clickKey = tag || IN_APP_CHAT_CLICK_KEY_FALLBACK
      if (onClick) {
        this.#inAppChatNotificationClickHandlers.set(clickKey, onClick)
        this.#ensureInAppChatClickBridge()
      }
      this.#serviceWorkerRegistration
        .showNotification(title, {
          body,
          tag,
          icon,
          data: { dashxInAppChat: true, dashxInAppChatTag: clickKey },
        })
        .catch((error) => { this.logger.error('Error showing chat notification:', error) })
    }
  }

  // Bridge service-worker notification clicks back to the page so a chat
  // notification shown via the SW path (where `new Notification` is forbidden)
  // can still reopen the launcher. The SW focuses an open tab and postMessages
  // it; we invoke the stored click handler for that notification's tag.
  // Attached once, lazily, the first time a SW-path chat notification is shown.
  #ensureInAppChatClickBridge(): void {
    if (this.#inAppChatClickBridgeAttached) return
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return
    this.#inAppChatClickBridgeAttached = true
    navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
      const data = event.data
      if (!data || data.source !== 'dashx' || data.type !== 'IN_APP_CHAT_NOTIFICATION_CLICK') return
      const handler = this.#inAppChatNotificationClickHandlers.get(data.tag || IN_APP_CHAT_CLICK_KEY_FALLBACK)
      handler?.()
    })
  }

  #validateMessaging(messaging: FirebaseMessaging): void {
    if (!messaging || typeof messaging.getToken !== 'function' || typeof messaging.onMessage !== 'function') {
      throw new Error(
        'DashX: invalid `messaging` argument. Expected an object with `getToken`, `onMessage`, and `deleteToken` methods (see the FirebaseMessaging interface).',
      )
    }
  }

  /**
   * Hand the client a service-worker registration for notification rendering, without going through push
   * `subscribe()` / `attachForegroundMessaging()`.
   *
   * For consumers that only want the chat-notification fallback: `showInAppChatNotification` needs a
   * registration where `new Notification()` is forbidden (notably Android Chrome), and every other route
   * to one requires a Firebase `messaging` instance.
   */
  setServiceWorkerRegistration(registration: ServiceWorkerRegistration): void {
    this.#ensureServiceWorkerRegistration({ registration })
  }

  // Single source of truth for populating `#serviceWorkerRegistration`.
  // Preference order:
  //   1. Explicit registration passed in (`options.registration`)
  //   2. Already-cached registration (early-return)
  //   3. Register a new SW from `options.registerPath`
  //   4. Opportunistically resolve `navigator.serviceWorker.ready` if an SW
  //      was registered elsewhere in the app (e.g. by Firebase's `getToken`)
  // Both `subscribe` and `attachForegroundMessaging` route through this so
  // the priority rules live in exactly one place.
  #ensureServiceWorkerRegistration(options?: {
    registration?: ServiceWorkerRegistration
    registerPath?: string
  }): void {
    if (options?.registration) {
      // Authoritative: this discards any `register()`/`ready` lookup still in flight, which would
      // otherwise resolve later and replace it.
      this.#explicitServiceWorkerRegistrations += 1
      this.#serviceWorkerRegistration = options.registration
      return
    }
    if (this.#serviceWorkerRegistration) return
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return

    const explicitCountAtStart = this.#explicitServiceWorkerRegistrations
    const applyUnlessSuperseded = (registration: ServiceWorkerRegistration) => {
      if (explicitCountAtStart === this.#explicitServiceWorkerRegistrations) {
        this.#serviceWorkerRegistration = registration
      }
    }

    if (options?.registerPath) {
      navigator.serviceWorker
        .register(options.registerPath)
        .then(applyUnlessSuperseded)
        .catch((error) => { this.logger.error('Error registering service worker:', error) })
      return
    }

    if (navigator.serviceWorker.ready) {
      // Don't await — the promise resolves before a push can plausibly
      // arrive, and awaiting would stall the subscribe pipeline.
      navigator.serviceWorker.ready
        .then(applyUnlessSuperseded)
        .catch(() => { /* no SW available; banner render will be skipped */ })
    }
  }

  // Build the `metadata` JSON sent at subscribe time and recorded against
  // the Contact.
  // `library.name` is the package's npm name (`@dashx/browser`), matching
  // what `SystemContext.library.name` already sends on track/identify so
  // the browser SDK is internally consistent.
  // Returns the object directly; Apollo serializes it for the JSON scalar.
  #buildSubscribeMetadata(): Record<string, unknown> {
    const app: Record<string, unknown> = {}
    if (typeof window !== 'undefined' && window.location?.origin) {
      app.identifier = window.location.origin
    }
    return {
      app,
      library: {
        name: packageInfo.name,
        version: packageInfo.version,
      },
    }
  }

  // Decode the DashX payload carried under `payload.data.dashx`.
  // Falls back to Firebase's `payload.notification` shape (used when the push
  // is delivered as a "notification" message rather than a "data" message).
  // Returns null when neither shape yields a valid payload — caller skips.
  #parsePushPayload(payload: any): DashXPushPayload | null {
    if (payload?.data?.dashx) {
      try {
        return JSON.parse(payload.data.dashx) as DashXPushPayload
      } catch (error) {
        this.logger.error('Error parsing dashx data payload:', error)
      }
    }

    if (payload?.notification) {
      return {
        id: payload.messageId || payload.fcmMessageId || '',
        title: payload.notification.title,
        body: payload.notification.body,
        image: payload.notification.image,
      }
    }

    return null
  }

  #dispatchToPushCallbacks(parsed: DashXPushPayload): void {
    this.#pushNotificationCallbacks.forEach((callback) => {
      try {
        callback(parsed)
      } catch (error) {
        this.logger.error('Error in push notification callback:', error)
      }
    })
  }

  // Render the foreground system banner via the SW registration. No-ops when
  // the consumer opted out or when the registration isn't available yet.
  // Tap handling (CLICKED track + URL navigation) still flows through the
  // service worker's `onNotificationClick`, regardless of which path showed
  // the banner.
  #renderForegroundBanner(parsed: DashXPushPayload): void {
    if (!this.#showForegroundNotifications) return
    if (!this.#serviceWorkerRegistration) return

    this.#serviceWorkerRegistration
      .showNotification(parsed.title || '', {
        body: parsed.body || '',
        icon: parsed.image,
        tag: parsed.tag,
        data: { dashxNotificationId: parsed.id, url: parsed.url },
      })
      .catch((error) => {
        this.logger.error('Error showing foreground notification:', error)
      })
  }

  #attachForegroundMessaging(messaging: FirebaseMessaging): void {
    this.#firebaseMessaging = messaging

    // Opportunistic hydration when the consumer reached us via
    // `attachForegroundMessaging` rather than `subscribe`. Idempotent — the
    // helper is a no-op if a registration is already cached.
    this.#ensureServiceWorkerRegistration()

    this.#foregroundMessageUnsubscribe?.()
    this.#foregroundMessageUnsubscribe = messaging.onMessage((payload: any) => {
      this.logger.log('Foreground message received:', JSON.stringify(payload))

      const parsed = this.#parsePushPayload(payload)
      if (!parsed) return

      // DELIVERED is tracked exactly once per push: here on the foreground
      // path, or in `sw-helper.ts:onBackgroundMessage` on the background
      // path. Firebase's contract is that the two paths are mutually
      // exclusive for a given message.
      if (parsed.id) {
        this.#trackDelivery(parsed.id, 'push')
      }

      this.#dispatchToPushCallbacks(parsed)
      this.#renderForegroundBanner(parsed)
    })
  }

  async unsubscribe(): Promise<{ success: boolean }> {
    const savedToken = getItem('fcmToken')
    if (!savedToken) {
      // Legitimate "nothing to unsubscribe": resolve with `success: false`
      // rather than throwing — a missing local token is not an error, the
      // device just isn't subscribed in this session. Errors are reserved for
      // transport / SDK-state failures.
      return { success: false }
    }

    if (this.#firebaseMessaging) {
      await this.#firebaseMessaging.deleteToken()
    }

    this.#foregroundMessageUnsubscribe?.()
    this.#foregroundMessageUnsubscribe = null

    const variables = {
      input: {
        value: savedToken,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: UnsubscribeContactDocument, variables })

    const result = response.data?.unsubscribeContact
    if (!result) {
      throw new Error('Failed to unsubscribe contact')
    }

    setItem('fcmToken', null)
    this.#firebaseMessaging = null

    return result
  }

  onPushNotificationReceived(callback: PushNotificationCallback): () => void {
    this.#pushNotificationCallbacks.add(callback)

    return () => {
      this.#pushNotificationCallbacks.delete(callback)
    }
  }

  searchRecords(_resource: string): SearchRecordsInputBuilder
  searchRecords(_resource: string, _options: SearchRecordsOptions): Promise<any>
  searchRecords(_resource: string, _options?: SearchRecordsOptions): SearchRecordsInputBuilder | Promise<any> {
    if (!_options) {
      return new SearchRecordsInputBuilder(
        _resource,
        async (_wrappedOptions) => {
          const variables = {
            input: {
              ..._wrappedOptions,
              resource: _resource,
            },
          }

          const response = await this.graphqlClient.query({
            query: SearchRecordsDocument,
            variables,
          })

          return response.data?.searchRecords
        },
      )
    }

    const variables = {
      input: { ..._options, resource: _resource },
    }

    const result = this.graphqlClient.query({ query: SearchRecordsDocument, variables })
      .then((response) => response.data?.searchRecords)

    return result
  }

  async fetchRecord(urn: string, options: FetchRecordsOptions): Promise<any> {
    if (!urn.includes('/')) {
      throw new Error('URN must be of form: {contentType}/{content}')
    }

    const [ resource, recordId ] = urn.split('/')
    const variables = {
      input: { resource, recordId, ...options },
    }

    const response = await this.graphqlClient.query({ query: FetchRecordDocument, variables })
    return response.data?.fetchRecord
  }

  async addItemToCart({ custom = {}, ...options }: {
    itemId: string,
    pricingId: string,
    quantity: string,
    reset: boolean,
    custom?: Record<string, any>,
  }): Promise<any> {
    const variables = {
      input: {
        custom,
        ...options,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: AddItemToCartDocument, variables })
    return response.data?.addItemToCart
  }

  async applyCouponToCart(options: { couponCode: string }): Promise<any> {
    const variables = {
      input: {
        ...options,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: ApplyCouponToCartDocument, variables })
    return response.data?.applyCouponToCart
  }

  async removeCouponFromCart(options: { couponCode: string }): Promise<any> {
    const variables = {
      input: {
        ...options,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: RemoveCouponFromCartDocument, variables })
    return response.data?.removeCouponFromCart
  }

  async fetchCart(options: { orderId?: string }): Promise<any> {
    const variables = {
      input: {
        ...options,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
      },
    }

    const response = await this.graphqlClient.query({ query: FetchCartDocument, variables })
    return response.data?.fetchCart
  }

  async transferCart(options: { orderId?: string }): Promise<any> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const variables = {
      input: {
        ...options,
        accountUid: this.#accountUid,
        accountAnonymousUid: this.#accountAnonymousUid,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: TransferCartDocument, variables })
    return response.data?.transferCart
  }

  async fetchStoredPreferences(): Promise<any> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const variables = {
      input: {
        accountUid: this.#accountUid,
      },
    }

    const response = await this.graphqlClient
      .query({ query: FetchStoredPreferencesDocument, variables })
    return response.data?.fetchStoredPreferences.preferenceData
  }

  async saveStoredPreferences(preferenceData: any): Promise<any> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const variables = {
      input: {
        accountUid: this.#accountUid,
        preferenceData,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: SaveStoredPreferencesDocument, variables })
    return response?.data?.saveStoredPreferences
  }

  async fetchContacts(): Promise<any> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const variables = {
      input: { uid: this.#accountUid },
    }

    const response = await this.graphqlClient.query({ query: FetchContactsDocument, variables })
    return response?.data?.fetchContacts?.contacts
  }

  async saveContacts(contacts: Pick<ContactStubInput, 'kind' | 'value' | 'tag'>[]): Promise<any> {
    if (!this.#accountUid) {
      throw new Error(UNIDENTIFIED_USER_ERROR)
    }

    const variables = {
      input: {
        uid: this.#accountUid,
        contacts,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: SaveContactsDocument, variables })
    return response?.data?.saveContacts
  }

  async upload(options: UploadInputType) {
    const { file, attribute, resource } = options
    const variables = {
      input: {
        name: file.name,
        size: file.size,
        mimeType: file.type,
        attribute,
        resource,
        targetEnvironment: this.targetEnvironment,
      },
    }

    const response = await this.graphqlClient
      .mutate({ mutation: PrepareAssetDocument, variables })

    const id = response?.data?.prepareAsset?.id
    const url = response?.data?.prepareAsset?.data?.upload?.url

    if (!url || !id) {
      throw new Error('Something went wrong')
    }

    await fetch(url, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
        'x-goog-meta-origin-id': id,
      },
    })

    let retryLefts = UPLOAD_RETRY_LIMIT
    const checkAsset = async (): Promise<any> => {
      const asset = await this.getAsset({ id })

      const status = asset?.uploadStatus

      if (status === 'UPLOADED') return Promise.resolve(asset)

      await new Promise((resolve) => { setTimeout(resolve, UPLOAD_RETRY_TIMEOUT) })

      retryLefts -= 1
      if (!retryLefts) {
        return Promise.reject(new Error('Something went wrong'))
      }

      return checkAsset()
    }

    return checkAsset()
  }

  async getAsset(options: { id: string }) {
    const { id } = options

    const variables = { id }
    const response = await this.graphqlClient.query({ query: AssetDocument, variables })

    return response?.data?.asset
  }

  async fetchProductVariantRelease(): Promise<ProductVariantRelease> {
    if (!this.targetVersion) {
      throw new Error('`targetVersion` must be set when initializing the client')
    }

    const variables = {
      input: {
        targetVersion: this.targetVersion,
        targetEnvironment: this.targetEnvironment,
      },
    }

    const response = await this.graphqlClient.query({
      query: FetchProductVariantReleaseDocument,
      variables,
    })

    return response.data!.productVariantRelease
  }

  async loadAiAgent({publicEmbedKey}: Pick<LoadAiAgentInput, 'publicEmbedKey'>): Promise<AiAgent> {
    if (!publicEmbedKey) {
      throw new Error('`publicEmbedKey` must be specified')
    }

    const variables = {
      input: {
        publicEmbedKey,
        targetEnvironment: this.targetEnvironment,
      },
    }

    const response = await this.graphqlClient.query({
      query: LoadAiAgentDocument,
      variables,
    })

    if (response.error) {
      throw new Error(response.error.message || 'Failed to load AI agent')
    }

    return response.data!.loadAiAgent
  }

  async invokeAiAgent({conversationId, prompt, publicEmbedKey}: Pick<InvokeAiAgentInput, 'conversationId' | 'prompt' | 'publicEmbedKey'>): Promise<AiNotification> {
    if (!prompt) {
      throw new Error('`prompt` must be specified')
    }
    if (!publicEmbedKey) {
      throw new Error('`publicEmbedKey` must be specified')
    }

    const variables = {
      input: {
        conversationId,
        prompt,
        publicEmbedKey,
        targetEnvironment: this.targetEnvironment,
      },
    }

    const response = await this.graphqlClient.query({
      query: InvokeAiAgentDocument,
      variables,
    })

    if (response.error) {
      throw new Error(response.error.message || 'Failed to invoke AI agent')
    }

    return response.data!.invokeAiAgent
  }

  async fetchProductVariantReleaseRule(): Promise<ProductVariantReleaseRule> {
    if (!this.targetProduct) {
      throw new Error('`targetProduct` must be set when initializing the client')
    }

    const variables = {
      input: {
        targetProduct: this.targetProduct,
        targetEnvironment: this.targetEnvironment,
      },
    }

    const response = await this.graphqlClient.query({
      query: FetchProductVariantReleaseRuleDocument,
      variables,
    })

    return response.data!.productVariantReleaseRule
  }

  watchFetchProductVariantReleaseRule(callback: (_data: ProductVariantReleaseRule | null) => void): void {
    if (!this.targetProduct) {
      throw new Error('`targetProduct` must be set when initializing the client')
    }

    const variables = {
      input: {
        targetProduct: this.targetProduct,
        targetEnvironment: this.targetEnvironment,
      },
    }

    const observableQuery = this.graphqlClient.watchQuery({
      query: FetchProductVariantReleaseRuleDocument,
      variables,
    })

    // Register this query for automatic refetch on WebSocket reconnection
    this.registerWatchedQuery(() => observableQuery.refetch(), 'watchFetchProductVariantReleaseRule')

    observableQuery.subscribe({
      next(_response: any) {
        callback(_response.data?.productVariantReleaseRule ?? null)
      },
      error: (_err: any) => {
        this.logger.error(_err)
        callback(null)
      },
    })
  }

  // WebSocket methods for real-time functionality
  // Handlers passed here replace earlier ones and survive every reconnect, including the ones the
  // client makes itself for a new identity token. A no-op while the socket is active, so calling it
  // again never resets a retrying socket's backoff; after a terminal close it starts over.
  connectWebSocket(options?: ManagedWebSocketOptions): void {
    if (options) {
      this.#managedWebSocketOptions = options
    }
    if (this.isWebSocketActive) {
      return
    }
    this.#websocketRequested = true

    if (this.#identityTokenProvider && (this.#stoppedTerminally || !this.#identityTokenUsable())) {
      // A restart never reuses the refused token, and counts as the refresh: a refusal of the fresh
      // token is terminal again.
      if (this.#stoppedTerminally) {
        this.#stoppedTerminally = false
        this.#refreshedAfterUnauthorized = true
      }
      this.#refreshIdentityToken()
      return
    }

    this.#openManagedWebSocket()
  }

  disconnectWebSocket(): void {
    const manager = this.#websocketManager
    const wasOpen = manager !== null && manager.readyState !== WebSocket.CLOSED
    this.#websocketRequested = false
    this.#clearIdentityTokenRenewal()
    // Dropped first, so the socket's own close event, which a browser delivers later, is ignored
    // and the owner hears of the disconnect exactly once, below.
    this.#websocketManager = null
    manager?.disconnect()

    if (wasOpen) {
      this.#currentSocketOptions.onClose?.(clientCloseEvent())
    }
  }

  #openManagedWebSocket(): void {
    this.#websocketManager?.disconnect()
    this.#managedSocketAccepted = false

    const options = this.#managedWebSocketOptions
    this.#currentSocketOptions = options
    const isCurrent = () => manager === this.#websocketManager
    const manager: WebSocketManager = this.createWebSocketConnection({
      ...options,
      queryParams: this.#managedQueryParams(),
      onOpen: () => {
        if (isCurrent()) {
          options.onOpen?.()
        }
      },
      onMessage: (message) => {
        if (!isCurrent()) {
          return
        }
        // Not on `open`: the server accepts the upgrade before it refuses a token with 4401.
        if (message.type === WebsocketMessage.CONNECTED) {
          this.#refreshedAfterUnauthorized = false
          this.#managedSocketAccepted = true
        }
        options.onMessage?.(message)
      },
      onClose: (event) => {
        if (isCurrent()) {
          this.#managedSocketAccepted = false
          options.onClose?.(event)
          this.#handleManagedWebSocketClose(event)
        }
      },
      onError: (error) => {
        if (isCurrent()) {
          options.onError?.(error)
        }
      },
      onReconnect: (attempt) => {
        if (isCurrent()) {
          options.onReconnect?.(attempt)
        }
      },
      onReconnectFailed: () => {
        if (isCurrent()) {
          options.onReconnectFailed?.()
        }
      },
    })
    this.#websocketManager = manager
    manager.connect()
    this.#scheduleIdentityTokenRenewal()
  }

  #managedQueryParams(): Record<string, string> {
    return {
      publicKey: this.publicKey,
      targetEnvironment: this.targetEnvironment,
      ...this.#managedWebSocketOptions.queryParams,
    }
  }

  #handleManagedWebSocketClose(event: CloseEvent): void {
    if (!this.#identityTokenProvider || !isTerminalCloseCode(event.code)) {
      return
    }

    if (event.code !== UNAUTHORIZED_CLOSE_CODE) {
      this.#stopManagedWebSocketRetries()
      return
    }

    if (this.#refreshedAfterUnauthorized) {
      this.logger.error('A freshly provided identity token was refused too; not retrying')
      this.#stopManagedWebSocketRetries()
      return
    }

    this.#refreshedAfterUnauthorized = true
    this.#refreshIdentityToken()
  }

  // Terminal until the host calls `connectWebSocket()` again: a renewal timer left armed would
  // otherwise fetch a token and reopen the socket hours later.
  #stopManagedWebSocketRetries(): void {
    this.#websocketRequested = false
    this.#stoppedTerminally = true
    this.#clearIdentityTokenRenewal()
  }

  #identityTokenUsable(): boolean {
    if (!this.#identityToken) {
      return false
    }

    const expiresAt = identityTokenExpiresAt(this.#identityToken)
    return expiresAt === null || expiresAt - Date.now() > IDENTITY_TOKEN_MIN_RENEW_DELAY_MS
  }

  #refreshIdentityToken(retryWhileUsable = false): void {
    const provider = this.#identityTokenProvider
    if (!provider || this.#identityTokenRefresh) {
      return
    }

    this.#identityTokenRefresh = Promise.resolve()
      .then(provider)
      .then((token) => {
        if (!this.#websocketRequested) {
          return
        }
        this.identityToken = token
        this.#openManagedWebSocket()
      })
      .catch((error) => {
        this.logger.error('Identity token provider failed:', error)
        if (!retryWhileUsable) {
          this.#stopManagedWebSocketRetries()
        } else if (this.#websocketRequested && this.#identityTokenUsable()) {
          this.#scheduleIdentityTokenRenewal(IDENTITY_TOKEN_RENEW_RETRY_MS)
        }
      })
      .finally(() => {
        this.#identityTokenRefresh = null
      })
  }

  #scheduleIdentityTokenRenewal(delayMs?: number): void {
    this.#clearIdentityTokenRenewal()
    if (!this.#identityTokenProvider || !this.#identityToken) {
      return
    }

    let delay = delayMs
    if (delay === undefined) {
      const expiresAt = identityTokenExpiresAt(this.#identityToken)
      if (expiresAt === null) {
        return
      }
      const remaining = expiresAt - Date.now()
      const beforeExpiry = remaining - IDENTITY_TOKEN_RENEW_BEFORE_EXPIRY_MS
        - Math.random() * IDENTITY_TOKEN_RENEW_JITTER_MS
      // A short-lived token renews halfway through instead of immediately and in a loop.
      delay = Math.max(beforeExpiry, remaining / 2, IDENTITY_TOKEN_MIN_RENEW_DELAY_MS)
    }

    this.#identityTokenRenewalTimer = setTimeout(() => {
      this.#identityTokenRenewalTimer = null
      this.#refreshIdentityToken(true)
    }, delay)
  }

  #clearIdentityTokenRenewal(): void {
    if (this.#identityTokenRenewalTimer) {
      clearTimeout(this.#identityTokenRenewalTimer)
      this.#identityTokenRenewalTimer = null
    }
  }

  get webSocketManager(): WebSocketManager | null {
    return this.#websocketManager
  }

  // Connected, connecting, retrying or fetching a token; false once closed for good.
  get isWebSocketActive(): boolean {
    if (!this.#websocketRequested) {
      return false
    }
    return Boolean(this.#identityTokenRefresh)
      || (this.#websocketManager !== null && !this.#websocketManager.isStopped)
  }

  get isWebSocketConnected(): boolean {
    return this.#websocketManager?.isConnected ?? false
  }

  // Register a watched query for automatic refetch on WebSocket reconnection.
  // `refetch` may return the refetch promise so rejections can be handled centrally.
  registerWatchedQuery(refetch: () => void | Promise<unknown>, name: string): void {
    this.#addWatchedQuery(refetch, name)
  }

  // Unlike `unregisterWatchedQuery`, the returned function removes only this entry.
  #addWatchedQuery(refetch: () => void | Promise<unknown>, name: string): () => void {
    const entry = { refetch, name }
    this.#watchedQueries.add(entry)
    return () => { this.#watchedQueries.delete(entry) }
  }

  unregisterWatchedQuery(name: string): void {
    this.#watchedQueries.forEach((query) => {
      if (query.name === name) {
        this.#watchedQueries.delete(query)
      }
    })
  }

  // Trigger refetch of all watched queries. Runs right after a WebSocket reconnect, when the
  // network is often still flaky, so a failed refetch is expected: log it, never let it
  // escape. `refetch` runs synchronously so callbacks that reset state before refetching
  // (see watchFetchInAppMessages) take effect in the same tick.
  private refetchWatchedQueries(names: Set<string> | null = null): void {
    this.#watchedQueries.forEach(({ refetch, name }) => {
      if (names && !names.has(name)) return

      const logError = (error: unknown) => {
        this.logger.error(`Error refetching ${name}:`, error)
      }

      try {
        Promise.resolve(refetch()).catch(logError)
      } catch (error) {
        logError(error)
      }
    })
  }

  // Merges refetch requests that arrive close together (a reconnect flap, a burst of read
  // frames) into one round. Omitting `names` refetches every watched query.
  private scheduleWatchedQueryRefetch(names?: string[]): void {
    if (!names) {
      this.#pendingRefetch = null
    } else if (this.#pendingRefetch) {
      names.forEach((name) => this.#pendingRefetch!.add(name))
    }

    if (this.#refetchTimer) return

    this.#refetchTimer = setTimeout(() => {
      const pending = this.#pendingRefetch
      this.#refetchTimer = null
      this.#pendingRefetch = new Set()
      this.refetchWatchedQueries(pending)
    }, WATCHED_QUERY_REFETCH_DELAY_MS)
  }

  // A pending full refetch (a reconnect) still runs: account-independent watchers need it.
  #cancelScheduledRefetch(): void {
    if (!this.#pendingRefetch) return
    if (this.#refetchTimer) clearTimeout(this.#refetchTimer)
    this.#refetchTimer = null
    this.#pendingRefetch = new Set()
  }

  // Delivery tracking is fire-and-forget: the message is already in the user's hands, so a
  // failed mutation must never surface as an unhandled rejection. `trackMessage` can also
  // throw synchronously, so route it through Promise.resolve rather than chaining .catch.
  #trackDelivery(id: string, source: 'push' | 'in-app'): void {
    try {
      Promise.resolve(
        this.trackMessage({ id, status: TRACK_MESSAGE_STATUS.DELIVERED }),
      ).catch((error) => {
        this.logger.error(`Failed to track ${source} message delivery:`, error)
      })
    } catch (error) {
      this.logger.error(`Failed to track ${source} message delivery:`, error)
    }
  }

  // In-app message callback management
  onInAppMessage(callback: (_message: InAppMessageData) => void): () => void {
    this.#messageCallbacks.add(callback)

    // Return unsubscribe function
    return () => {
      this.#messageCallbacks.delete(callback)
    }
  }

  private notifyMessageCallbacks(message: InAppMessageData): void {
    this.#messageCallbacks.forEach(callback => {
      try {
        callback(message)
      } catch (error) {
        this.logger.error('Error in in-app message callback:', error)
      }
    })
  }

  // ── InApp Chat ──────────────────────────────────────────────────────────
  // Participation only — there is deliberately NO conversation-creation method here.
  // Creating a chat is server-only (DashX rejects identity-token callers and requires
  // `accountUid`), so a conversation is created by the tenant's backend, which hands the
  // `conversationId` to the client. Everything below works within an existing conversation.

  async sendInAppChatMessage(args: SendInAppChatMessageArgs): Promise<InAppChatMessageData> {
    const response = await this.graphqlClient
      .mutate({ mutation: SendInAppChatMessageDocument, variables: args })
    return response.data!.sendInAppChatMessage
  }

  async fetchInAppChatMessages(args: FetchInAppChatMessagesArgs): Promise<InAppChatMessageData[]> {
    const response = await this.graphqlClient
      .query({
        query: FetchInAppChatMessagesDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    return response.data?.fetchInAppChatMessages ?? []
  }

  // Owner-scoped inbox: a page of the visitor's conversation summaries, newest
  // activity first. Returns summaries only — pagination is client-derived off
  // `summarizeInAppChatConversations` (`hasNextPage = page * pageSize < count`).
  // The cast narrows the wire `status`/`lastSenderKind` strings to the
  // documented unions; the selection set fetches exactly the summary fields.
  async fetchInAppChatConversations(args: FetchInAppChatConversationsArgs): Promise<ChatConversationSummary[]> {
    const response = await this.graphqlClient
      .query({
        query: FetchInAppChatConversationsDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    return (response.data?.fetchInAppChatConversations ?? []) as ChatConversationSummary[]
  }

  // Total conversations matching the same filters (no limit/page). Drives the
  // inbox's client-side `hasNextPage`, mirroring `summarizeInAppChatMessages`.
  async summarizeInAppChatConversations(args: SummarizeInAppChatConversationsArgs): Promise<{ count: number }> {
    const response = await this.graphqlClient
      .query({
        query: SummarizeInAppChatConversationsDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    return response.data!.summarizeInAppChatConversations
  }

  async loadInAppChatAgent(args: LoadInAppChatAgentArgs): Promise<InAppChatAgent> {
    const response = await this.graphqlClient
      .query({
        query: LoadInAppChatAgentDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    const agent = response.data!.loadInAppChatAgent
    return {
      ...agent,
      starterMessages: (agent.starterMessages ?? []) as AiAgentStarterMessage[],
      starterSuggestions: (agent.starterSuggestions ?? []) as AiAgentStarterSuggestion[],
    }
  }

  // Single summary for direct load / hard reload of a conversation URL (history
  // alone can't rebuild the context strip — the message fetch omits metadata).
  async fetchInAppChatConversation(args: FetchInAppChatConversationArgs): Promise<ChatConversationSummary> {
    const response = await this.graphqlClient
      .query({
        query: FetchInAppChatConversationDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    return response.data!.fetchInAppChatConversation as ChatConversationSummary
  }

  // Total visitor-visible message count. The hook derives the newest page
  // (`newestPage = max(1, ceil(count / pageSize))`) and pages older from there;
  // `fetchInAppChatMessages` itself is unchanged (bare oldest-first list).
  async summarizeInAppChatMessages(args: SummarizeInAppChatMessagesArgs): Promise<{ count: number }> {
    const response = await this.graphqlClient
      .query({
        query: SummarizeInAppChatMessagesDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    return response.data!.summarizeInAppChatMessages
  }

  // Global visitor-inbound unread across every conversation owned for this chat
  // identity — drives the nav badge. Same owner scope as the inbox list, so a
  // different valid chat identity yields 0 rather than an error.
  async summarizeInAppChatUnread(args: SummarizeInAppChatUnreadArgs): Promise<{ count: number }> {
    const response = await this.graphqlClient
      .query({
        query: SummarizeInAppChatUnreadDocument,
        variables: args,
        fetchPolicy: 'network-only',
      })
    return response.data!.summarizeInAppChatUnread
  }

  // Mark ONE conversation read through `lastMessageId` (REQUIRED — the newest
  // message the caller actually rendered). Conversation-scoped: marking A never
  // clears B. Idempotent, and the cursor only ever advances in message order, so
  // an out-of-order call is a silent no-op rather than resurrecting read
  // messages. Don't call it for a conversation with nothing rendered yet.
  async markInAppChatConversationRead(args: MarkInAppChatConversationReadArgs): Promise<{ success: boolean }> {
    const response = await this.graphqlClient
      .mutate({ mutation: MarkInAppChatConversationReadDocument, variables: args })
    return response.data!.markInAppChatConversationRead
  }

  // Visitor-initiated "End chat": cancels the conversation's active issues and
  // returns the UPDATED summary — RESOLVED for an ACTIVE conversation (the only
  // supported case); a DRAFT or already-terminal one is a no-op returning its
  // status unchanged. Apply the returned status as-is rather than assuming
  // RESOLVED. The conversation stays replyable; a later send reopens it.
  async resolveInAppChatConversation(args: ResolveInAppChatConversationArgs): Promise<ChatConversationSummary> {
    const response = await this.graphqlClient
      .mutate({ mutation: ResolveInAppChatConversationDocument, variables: args })
    return response.data!.resolveInAppChatConversation as ChatConversationSummary
  }

  // Subscribe to a realtime channel (e.g. `in_app_chat:conversation:{id}`).
  // `ready` resolves on the first server ack and REJECTS on subscribe timeout or
  // if `unsubscribe()` is called before the ack — a caller that awaits it should
  // catch. Reconnects re-subscribe and fire `onReconnectAck` so callers can
  // refetch anything missed during the outage.
  subscribeToChannel(
    channelName: string,
    handler: (_message: InAppChatMessageData) => void,
    options?: { onReconnectAck?: () => void },
  ): { ready: Promise<void>, unsubscribe: () => void } {
    let resolveReady!: () => void
    let rejectReady!: (_error: Error) => void
    const ready = new Promise<void>((resolve, reject) => {
      resolveReady = resolve
      rejectReady = reject
    })
    // Internal no-op handler so a caller that never awaits `ready` (e.g.
    // subscribes then immediately unsubscribes) can't surface an unhandled
    // rejection. Callers that DO await `ready` still observe the rejection on
    // their own reference — this only marks the promise as handled.
    void ready.catch(() => {})

    const subscription: ChatChannelSubscription = {
      channelName,
      conversationId: parseChatChannelConversationId(channelName),
      handler,
      onReconnectAck: options?.onReconnectAck,
      acked: false,
      readyTimedOut: false,
      resolveReady,
    }
    this.#chatChannelSubscriptions.add(subscription)

    const timeout = setTimeout(() => {
      if (!subscription.acked) {
        subscription.readyTimedOut = true
        rejectReady(new Error(`Timed out subscribing to channel: ${channelName}`))
      }
    }, SUBSCRIBE_ACK_TIMEOUT_MS)
    subscription.resolveReady = () => {
      clearTimeout(timeout)
      resolveReady()
    }

    // Send now if connected; otherwise the next `onOpen` re-subscribe sends it.
    if (this.#activeWebsocketManager?.isConnected) {
      this.#activeWebsocketManager.send({
        type: WebsocketMessage.SUBSCRIBE,
        data: { channelName },
      })
    }

    return {
      ready,
      unsubscribe: () => {
        clearTimeout(timeout)
        // If `ready` never settled (unsubscribed mid-handshake, e.g. the widget
        // unmounted before the first ack), reject it so an awaiting caller
        // doesn't hang forever. No-op once acked or already timed out.
        if (!subscription.acked && !subscription.readyTimedOut) {
          rejectReady(new Error(`Unsubscribed from channel before ack: ${channelName}`))
        }
        this.#chatChannelSubscriptions.delete(subscription)
        // Tell the server to stop forwarding this channel; without it the
        // subscription lives on the socket until disconnect and events keep
        // arriving at the page-level `onMessage`.
        if (this.#activeWebsocketManager?.isConnected) {
          this.#activeWebsocketManager.send({
            type: WebsocketMessage.UNSUBSCRIBE,
            data: { channelName },
          })
        }
      },
    }
  }

  private resubscribeChatChannels(manager: WebSocketManager): void {
    this.#chatChannelSubscriptions.forEach((subscription) => {
      manager.send({
        type: WebsocketMessage.SUBSCRIBE,
        data: { channelName: subscription.channelName },
      })
    })
  }

  private handleChatChannelSubscriptionSucceeded(channel: string): void {
    this.#chatChannelSubscriptions.forEach((subscription) => {
      if (subscription.channelName !== channel) {
        return
      }
      if (subscription.acked) {
        subscription.onReconnectAck?.()
      } else {
        subscription.acked = true
        if (subscription.readyTimedOut) {
          // `ready` already rejected on timeout; treat this first real ack as a
          // recovery so the caller can load anything it deferred.
          subscription.onReconnectAck?.()
        } else {
          subscription.resolveReady()
        }
      }
    })
  }

  private notifyChatChannelSubscribers(message: InAppChatMessageData): void {
    this.#chatChannelSubscriptions.forEach((subscription) => {
      // Route by conversation id (the event carries no channel name), so two
      // open chat widgets on one socket don't receive each other's messages.
      if (subscription.conversationId && subscription.conversationId !== message.conversationId) {
        return
      }
      try {
        subscription.handler(message)
      } catch (error) {
        this.logger.error('Error in chat channel handler:', error)
      }
    })
  }

  // Flexible WebSocket connection method for different frameworks. The caller
  // owns the returned manager's lifecycle — including reconnecting it on an
  // identity-token change (`setIdentity` only auto-reconnects the
  // `connectWebSocket`-managed socket; see `setIdentity`).
  createWebSocketConnection(options?: WebSocketConnectionOptions): WebSocketManager {
    // Build URL with query parameters. `identityToken` is auto-injected from
    // the stored value (set via `setIdentity`) so the SDK uses the same token
    // for both GraphQL (X-Identity-Token header) and the WS handshake — the
    // server identifies the visitor from it, which gates InApp Chat ownership.
    // The key is camelCase to match the other handshake params
    // (`publicKey`/`targetEnvironment`).
    const wsManager = new WebSocketManager({
      url: this.#webSocketUrl(options?.queryParams),
      onOpen: () => {
        // Automatically subscribe to in-app messages
        this.subscribeToInAppMessages(wsManager)
        // Re-send tracked chat channel subscriptions (first connect + every reconnect)
        this.resubscribeChatChannels(wsManager)
        // Trigger refetch of all watched queries when WebSocket connects
        this.scheduleWatchedQueryRefetch()
        options?.onOpen?.()
      },
      onMessage: (event: MessageEvent) => {
        try {
          const message: WebsocketMessageType = JSON.parse(event.data)
          this.handleWebSocketMessage(message)
          options?.onMessage?.(message)
        } catch (error) {
          this.logger.error('Error parsing WebSocket message:', error)
        }
      },
      onClose: (event: CloseEvent) => {
        options?.onClose?.(event)
      },
      onError: (error) => {
        this.logger.error('WebSocket error:', error)
        options?.onError?.(error)
      },
      onReconnect: (attempt) => {
        this.logger.log(`WebSocket reconnecting... attempt ${attempt}`)
        options?.onReconnect?.(attempt)
      },
      onReconnectFailed: () => {
        this.logger.error('WebSocket reconnection failed')
        options?.onReconnectFailed?.()
      },
      shouldReconnect: options?.shouldReconnect ?? ((closeEvent: CloseEvent) => {
        // Don't retry on terminal close codes (auth / permission failures).
        if (isTerminalCloseCode(closeEvent.code)) {
          this.logger.warn(`WebSocket closed with terminal code ${closeEvent.code}, not retrying`)
          return false
        }
        // Retry for everything else (network drops, abnormal 1006, etc.)
        return true
      }),
    })

    this.#activeWebsocketManager = wsManager
    return wsManager
  }

  #webSocketUrl(queryParams?: Record<string, string>): string {
    const mergedParams: Record<string, string> = { ...(queryParams ?? {}) }
    if (this.#identityToken && !mergedParams.identityToken) {
      mergedParams.identityToken = this.#identityToken
    }

    const paramKeys = Object.keys(mergedParams)
    if (paramKeys.length === 0) {
      return this.realtimeBaseUri
    }

    const params = new URLSearchParams()
    paramKeys.forEach((key) => {
      params.append(key, mergedParams[key])
    })
    return `${this.realtimeBaseUri}?${params.toString()}`
  }

  private subscribeToInAppMessages(wsManager?: WebSocketManager): void {
    const manager = wsManager || this.#websocketManager
    if (!manager) {
      return
    }

    if (!manager.isConnected) {
      return
    }

    // The server scopes the account subscription to an identified visitor, so a
    // uid without an identity token is rejected. Omit it rather than earning a
    // permission error on every connect; `targetProduct` is unrelated and stays.
    // `identify()` and single-arg `setIdentity()` both leave the token null, so
    // warn instead of dropping live in-app messages with no explanation.
    if (this.#accountUid && !this.#identityToken) {
      this.logger.warn(
        'accountUid is set but no identity token is configured — skipping the in-app message '
        + 'subscription, so live in-app messages will not arrive. Pass a token via '
        + 'setIdentity(uid, token) to enable them.'
      )
    }

    const subscribeMessage: WebsocketMessageType = {
      type: WebsocketMessage.SUBSCRIBE,
      data: {
        ...(this.#identityToken ? { accountUid: this.#accountUid } : {}),
        targetProduct: this.targetProduct,
      },
    }

    manager.send(subscribeMessage)
  }

  private handleWebSocketMessage(_message: WebsocketMessageType): void {
    switch (_message.type) {
      case WebsocketMessage.PING:
        this.logger.log('Ping received')
        break

      case WebsocketMessage.PONG:
        this.logger.log('Pong received')
        break

      case WebsocketMessage.SUBSCRIPTION_SUCCEEDED:
        this.handleChatChannelSubscriptionSucceeded(_message.data.channel)
        break

      case WebsocketMessage.IN_APP_CHAT_MESSAGE:
        this.notifyChatChannelSubscribers(_message.data)
        break

      case WebsocketMessage.IN_APP_MESSAGE:
        // Track that the message was delivered if accountUid is available
        if (this.#accountUid) {
          this.#trackDelivery(_message.data.id, 'in-app')
          // Add to cache for immediate UI update
          this.addInAppMessageToCache(_message.data)
        }
        // Notify all registered callbacks
        this.notifyMessageCallbacks(_message.data)
        break

      case WebsocketMessage.IN_APP_MESSAGE_READ:
        this.handleInAppMessageRead(_message.data)
        break

      case WebsocketMessage.IN_APP_MESSAGES_READ_ALL:
        this.handleInAppMessagesReadAll(_message.data)
        break

      default:
        // Message types the SDK doesn't handle internally are forwarded to the
        // consumer via the createWebSocketConnection `onMessage` callback, so
        // there's nothing to do here. Logged at debug level (not `warn`) to
        // avoid noise for application-specific message types.
        this.logger.log('Unhandled WebSocket message type:', _message.type)
    }
  }
}

export default Client
export { WebsocketMessage, isTerminalCloseCode, TERMINAL_CLOSE_CODE_MIN, TERMINAL_CLOSE_CODE_MAX }
export type { ClientParams, ManagedWebSocketOptions, WebSocketConnectionOptions, InAppMessages, WebsocketMessageType, InAppMessageData, InAppChatMessageData, SendInAppChatMessageArgs, FetchInAppChatMessagesArgs, ChatStatus, LastSenderKind, ChatConversationContext, ChatConversationTopic, AssignedGroupSummary, ChatConversationSummary, ChatIssuePropertyValue, FetchInAppChatConversationsArgs, SummarizeInAppChatConversationsArgs, FetchInAppChatConversationArgs, LoadInAppChatAgentArgs, InAppChatAgent, SummarizeInAppChatMessagesArgs, SummarizeInAppChatUnreadArgs, MarkInAppChatConversationReadArgs, ResolveInAppChatConversationArgs, ProductVariantReleaseRule, ProductVariantRelease, AiAgent, AiNotification, AiAgentStarterMessage, AiAgentStarterSuggestion, DashXPushPayload, FirebaseMessaging, SubscribeOptions }
