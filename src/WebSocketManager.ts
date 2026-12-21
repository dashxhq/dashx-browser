import { createLogger } from './logging'
import { WebsocketMessage, WebsocketMessageType } from './Client'

/* eslint-disable no-unused-vars */
export enum ReadyState {
  CONNECTING = 0,
  OPEN = 1,
  CLOSING = 2,
  CLOSED = 3,
}
/* eslint-enable no-unused-vars */

export interface QueuedMessage {
  message: WebsocketMessageType
  timestamp: number
  retryCount: number
}

export interface WebSocketOptions {
  url: string
  protocols?: string | string[]
  reconnectInterval?: number
  maxReconnectAttempts?: number
  heartbeatInterval?: number
  heartbeatMessage?: WebsocketMessageType
  connectionTimeout?: number
  pingTimeout?: number
  maxMessageRetries?: number
  messageRetryInterval?: number,
  handleOnlineOffline?: boolean,
  handleVisibilityChange?: boolean,
  shouldReconnect?: boolean | ((_closeEvent: CloseEvent) => boolean)
  onOpen?: (_event: Event) => void
  onClose?: (_event: CloseEvent) => void
  onError?: (_event: Event) => void
  onMessage?: (_event: MessageEvent) => void
  onReconnect?: (_attempt: number) => void
  onReconnectFailed?: () => void
}

// Leave endpoint validation to the WebSocket constructor so failures reach onError.
export function splitWebSocketUrl(url: string) {
  const start = url.indexOf('?')
  return {
    endpoint: start < 0 ? url : url.slice(0, start),
    params: new URLSearchParams(start < 0 ? '' : url.slice(start + 1)),
  }
}

export class WebSocketManager {
  private ws: WebSocket | null = null
  private connectionUrl: string | null = null
  private reconnectAttempts = 0
  private lastConnectTime = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private heartbeatTimer: ReturnType<typeof setTimeout> | null = null
  private connectionTimeoutTimer: ReturnType<typeof setTimeout> | null = null
  private pingTimeoutTimer: ReturnType<typeof setTimeout> | null = null
  private messageRetryTimer: ReturnType<typeof setTimeout> | null = null
  private isConnecting = false
  private shouldReconnect = true
  private lastCloseEvent: CloseEvent | null = null
  // Gave up reconnecting or was disconnected; only `connect()` starts it again.
  private stopped = false
  private messageQueue: QueuedMessage[] = []
  private isWaitingForPong = false
  private isNetworkOnline = true
  private isPageVisible = true
  private missedMessagesWhileHidden = 0

  private options: Required<Omit<WebSocketOptions, 'shouldReconnect'>> & {
    shouldReconnect: (_closeEvent: CloseEvent) => boolean
  }

  private logger = createLogger('WEBSOCKET')

  private rsName(state: ReadyState | undefined): string {
    return state !== undefined ? ReadyState[state] : 'UNKNOWN'
  }

  constructor(options: WebSocketOptions) {
    this.options = {
      reconnectInterval: 2000,
      maxReconnectAttempts: 20,
      heartbeatInterval: 10000,
      heartbeatMessage: { type: WebsocketMessage.PING },
      connectionTimeout: 10000,
      pingTimeout: 5000,
      maxMessageRetries: 3,
      messageRetryInterval: 1000,
      handleOnlineOffline: true,
      handleVisibilityChange: true,
      onOpen: () => {},
      onClose: () => {},
      onError: () => {},
      onMessage: () => {},
      onReconnect: () => {},
      onReconnectFailed: () => {},
      ...options,
      protocols: options.protocols || [],
      // Convert boolean to function or use provided function, default to true
      shouldReconnect: typeof options.shouldReconnect === 'boolean'
        ? () => options.shouldReconnect as boolean
        : (options.shouldReconnect as ((_closeEvent: CloseEvent) => boolean) || (() => true)),
    }

    // Set up browser lifecycle listeners
    this.setupBrowserListeners()
  }

  private setupBrowserListeners(): void {
    if (typeof window === 'undefined') {
      return
    }

    if (this.options.handleOnlineOffline) {
      window.addEventListener('online', this.handleOnline)
      window.addEventListener('offline', this.handleOffline)
    }

    if (this.options.handleVisibilityChange) {
      document.addEventListener('visibilitychange', this.handleVisibilityChange)
    }

    window.addEventListener('beforeunload', this.handleBeforeUnload)
  }

  private removeBrowserListeners(): void {
    if (typeof window === 'undefined') {
      return
    }

    if (this.options.handleOnlineOffline) {
      window.removeEventListener('online', this.handleOnline)
      window.removeEventListener('offline', this.handleOffline)
    }

    if (this.options.handleVisibilityChange) {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    }

    window.removeEventListener('beforeunload', this.handleBeforeUnload)
  }

  private handleOnline = (): void => {
    this.logger.log(`Network online - reconnecting, readyState=${this.rsName(this.ws?.readyState)}`)
    this.isNetworkOnline = true

    if (this.ws?.readyState !== WebSocket.OPEN) {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer)
        this.reconnectTimer = null
      }
      this.reconnectAttempts = 0
      this.connect()
    }
  }

  private handleOffline = (): void => {
    this.logger.log('Network offline - connection lost')
    this.isNetworkOnline = false
    this.stopHeartbeat()

    // mark not-connecting and force-close the socket to trigger onClose cleanup
    this.isConnecting = false
    if (this.ws && this.ws.readyState !== WebSocket.CLOSED) {
      try { this.ws.close() } catch { /* ignore */ }
    }

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private handleVisibilityChange = (): void => {
    this.isPageVisible = !document.hidden

    if (document.hidden) {
      this.logger.log('Page hidden - connection will continue but may be throttled')
      this.missedMessagesWhileHidden = 0
    } else {
      this.logger.log('Page visible again - verifying connection')

      if (this.ws?.readyState === WebSocket.OPEN) {
        try {
          this.logger.log('Sending verification ping')
          this.ws.send(JSON.stringify(this.options.heartbeatMessage))
          this.isWaitingForPong = true

          const verifyTimeout = setTimeout(() => {
            if (this.isWaitingForPong && this.ws?.readyState === WebSocket.OPEN) {
              this.logger.warn('No pong received after page visible - reconnecting')
              this.ws.close()
            }
          }, this.options.pingTimeout)

          const checkInterval = setInterval(() => {
            if (!this.isWaitingForPong) {
              clearTimeout(verifyTimeout)
              clearInterval(checkInterval)
              this.logger.log('Connection verified after page visible')
              if (this.missedMessagesWhileHidden > 0) {
                this.logger.log(`Potentially missed ${this.missedMessagesWhileHidden} messages while hidden`)
              }
            }
          }, 100)

          setTimeout(() => {
            clearInterval(checkInterval)
          }, this.options.pingTimeout + 500)
        } catch {
          this.logger.error('Failed to send verification ping')
          this.connect()
        }
      } else {
        this.logger.warn('WebSocket not open after page visible - reconnecting')
        this.connect()
      }
    }
  }

  private handleBeforeUnload = (): void => {
    this.logger.log('Page unloading - closing connection')
    this.shouldReconnect = false

    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.close()
    }
  }

  connect(): void {
    const rs = this.ws?.readyState

    if (rs === WebSocket.OPEN) {
      this.logger.log('connect(): skipped — ws is already OPEN')
      return
    }
    if (this.isConnecting) {
      this.logger.log('connect(): skipped — isConnecting=true (likely stale). readyState=', rs)
      return
    }
    if (!this.isNetworkOnline) {
      this.logger.log('connect(): skipped — network offline')
      return
    }

    // Throttle every connection attempt to at least `reconnectInterval` apart,
    // regardless of caller (close-driven retry, visibility change, network
    // online). If the previous attempt was too recent, defer instead of
    // connecting immediately — this is what prevents tight reconnect storms.
    // The very first attempt (lastConnectTime === 0) is never delayed.
    const sinceLastAttempt = Date.now() - this.lastConnectTime
    if (this.lastConnectTime !== 0 && sinceLastAttempt < this.options.reconnectInterval) {
      if (!this.reconnectTimer) {
        const delay = this.options.reconnectInterval - sinceLastAttempt
        this.logger.log(`connect(): throttled — next attempt in ${delay}ms`)
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null
          this.connect()
        }, delay)
      }
      return
    }

    // Proceeding — cancel any pending throttled retry and stamp this attempt.
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.lastConnectTime = Date.now()

    this.isConnecting = true
    this.shouldReconnect = true
    this.stopped = false

    try {
      this.ws = new WebSocket(this.options.url, this.options.protocols)
      this.connectionUrl = this.options.url
      this.setupEventHandlers()

      this.logger.log('WebSocket created, waiting for connection...')

      // Set connection timeout
      this.connectionTimeoutTimer = setTimeout(() => {
        if (this.ws?.readyState === WebSocket.CONNECTING) {
          this.logger.warn(`WebSocket connection timeout after ${this.options.connectionTimeout}ms`)
          this.isConnecting = false
          try {
            this.ws.close()
          } catch {
            /* ignore */
          }
        }
      }, this.options.connectionTimeout)

    } catch (error) {
      this.logger.error('Failed to create WebSocket')
      this.isConnecting = false
      this.options.onError(error as Event)
      this.scheduleReconnect()
    }
  }

  disconnect(): void {
    this.shouldReconnect = false
    this.stopped = true
    this.clearTimers()
    this.messageQueue = []
    this.removeBrowserListeners()

    if (this.ws) {
      this.ws.close()
      this.ws = null
      this.connectionUrl = null
    }
  }

  send(message: WebsocketMessageType): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    } else {
      // Queue message for later if not connected
      this.queueMessage(message)
    }
  }

  sendRaw(data: string | Blob | BufferSource): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(data)
    } else {
      throw new Error('WebSocket is not connected')
    }
  }

  get readyState(): number {
    return this.ws?.readyState ?? WebSocket.CLOSED
  }

  // Takes effect on the next connection attempt; an open socket is left as it is.
  setUrl(url: string): void {
    this.options.url = url
  }

  get isStopped(): boolean {
    return this.stopped
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }

  get hasAccountToken(): boolean {
    return this.connectionUrl !== null && splitWebSocketUrl(this.connectionUrl).params.has('accountToken')
  }

  usesAccountSession(url: string): boolean {
    return !this.stopped && this.connectionUrl === url && this.options.url === url && this.hasAccountToken
  }

  get queuedMessageCount(): number {
    return this.messageQueue.length
  }

  private queueMessage(message: WebsocketMessageType): void {
    const queuedMessage: QueuedMessage = {
      message,
      timestamp: Date.now(),
      retryCount: 0,
    }
    this.messageQueue.push(queuedMessage)
    this.logger.log(`Message queued. Queue size: ${this.messageQueue.length}`)
  }

  private processMessageQueue(): void {
    if (!this.isConnected || this.messageQueue.length === 0) return

    const messagesToSend = this.messageQueue.filter(
      (queued) => queued.retryCount < this.options.maxMessageRetries
    )

    messagesToSend.forEach((queued) => {
      try {
        this.ws!.send(JSON.stringify(queued.message))
        // Remove from queue on successful send
        this.messageQueue = this.messageQueue.filter((m) => m !== queued)
        this.logger.log('Queued message sent successfully')
      } catch {
        queued.retryCount++
        this.logger.warn(`Failed to send queued message, retry ${queued.retryCount}/${this.options.maxMessageRetries}`)
      }
    })

    // Remove messages that have exceeded max retries
    this.messageQueue = this.messageQueue.filter(
      (queued) => queued.retryCount < this.options.maxMessageRetries
    )
  }

  private setupEventHandlers(): void {
    if (!this.ws) return

    this.ws.onopen = (_event: Event) => {
      this.isConnecting = false
      this.reconnectAttempts = 0

      // Clear connection timeout
      if (this.connectionTimeoutTimer) {
        clearTimeout(this.connectionTimeoutTimer)
        this.connectionTimeoutTimer = null
      }

      this.startHeartbeat()
      this.processMessageQueue() // Send any queued messages
      this.options.onOpen(_event)
    }

    this.ws.onclose = (_event: CloseEvent) => {
      this.isConnecting = false
      this.stopHeartbeat()
      this.clearPingTimeout()

      // Clear connection timeout
      if (this.connectionTimeoutTimer) {
        clearTimeout(this.connectionTimeoutTimer)
        this.connectionTimeoutTimer = null
      }

      this.options.onClose(_event)
      this.lastCloseEvent = _event

      // Always attempt to reconnect unless explicitly told not to
      if (this.shouldReconnect) {
        this.scheduleReconnect()
      }
    }

    this.ws.onerror = (_event: Event) => {
      this.isConnecting = false

      // Clear connection timeout
      if (this.connectionTimeoutTimer) {
        clearTimeout(this.connectionTimeoutTimer)
        this.connectionTimeoutTimer = null
      }

      this.options.onError(_event)
    }

    this.ws.onmessage = (_event: MessageEvent) => {
      if (!this.isPageVisible) {
        this.missedMessagesWhileHidden++
      }

      // Handle heartbeat responses
      try {
        const data = JSON.parse(_event.data)
        if (data.type === 'PONG') {
          this.clearPingTimeout()
          this.isWaitingForPong = false
          return
        }
      } catch {
        // Not JSON, ignore
      }

      this.options.onMessage(_event)
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldReconnect || this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      this.stopped = true
      this.options.onReconnectFailed()
      return
    }

    // Don't reconnect if network is offline
    if (!this.isNetworkOnline) {
      this.logger.log('Network offline - skipping reconnect attempt')
      return
    }

    // Check if we should reconnect based on the close event
    if (this.lastCloseEvent && !this.options.shouldReconnect(this.lastCloseEvent)) {
      this.stopped = true
      this.options.onReconnectFailed()
      return
    }

    this.reconnectAttempts++
    this.options.onReconnect(this.reconnectAttempts)

    this.logger.log(`Scheduling reconnect attempt ${this.reconnectAttempts}`)

    // connect() enforces the min-interval throttle, so a fast-failing socket
    // retries on a steady `reconnectInterval` cadence instead of immediately,
    // and all reconnect paths share the same timing logic.
    this.connect()
  }

  private startHeartbeat(): void {
    if (this.options.heartbeatInterval <= 0) return

    this.heartbeatTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN && !this.isWaitingForPong) {
        this.ws.send(JSON.stringify(this.options.heartbeatMessage))
        this.isWaitingForPong = true

        // Set ping timeout
        this.pingTimeoutTimer = setTimeout(() => {
          if (this.isWaitingForPong) {
            this.logger.warn('Ping timeout - no pong received')
            this.ws?.close()
          }
        }, this.options.pingTimeout)
      }
    }, this.options.heartbeatInterval)
  }

  private clearPingTimeout(): void {
    if (this.pingTimeoutTimer) {
      clearTimeout(this.pingTimeoutTimer)
      this.pingTimeoutTimer = null
    }
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
    this.clearPingTimeout()
    this.isWaitingForPong = false
  }

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.connectionTimeoutTimer) {
      clearTimeout(this.connectionTimeoutTimer)
      this.connectionTimeoutTimer = null
    }
    if (this.messageRetryTimer) {
      clearTimeout(this.messageRetryTimer)
      this.messageRetryTimer = null
    }
    this.stopHeartbeat()
  }
}

export default WebSocketManager
