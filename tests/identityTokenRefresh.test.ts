import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Client from '../src/Client'
import { FakeWebSocket, latestSocket, token } from './support/fakeWebSocket'

const HOUR = 60 * 60 * 1000
const user = (uid: string) => ({ kind: 'USER', uid })

function makeClient(): Client {
  return new Client({
    publicKey: 'pk_test',
    targetEnvironment: 'test',
    realtimeBaseUri: 'wss://realtime.test',
  })
}

describe('setIdentity with a new token while the socket is live', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('WebSocket', FakeWebSocket)
    FakeWebSocket.instances = []
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('uses the member inbox on connect, identity refresh and reconnect', async () => {
    const client = makeClient()
    client.setIdentity('member', token('first', HOUR, user('member')))
    client.connectWebSocket({ queryParams: { accountToken: 'session' } })
    const first = latestSocket()
    first.accept()
    client.setIdentity('member', token('fresh', 2 * HOUR, user('member')))
    first.serverClose(1006)
    await vi.advanceTimersByTimeAsync(2000)
    expect(latestSocket()).not.toBe(first)
    latestSocket().accept()

    for (const socket of FakeWebSocket.instances) {
      expect(new URL(socket.url).searchParams.get('accountToken')).toBe('session')
      expect(socket.identityToken).toBeNull()
      expect(socket.sent.filter((message) => message.type === 'SUBSCRIBE')).toEqual([])
    }
    client.disconnectWebSocket()
  })

  it('keeps an unchanged member session through SDK identity changes and retry backoff', async () => {
    const client = makeClient()
    const onOpen = vi.fn()
    client.connectWebSocket({ queryParams: { accountToken: 'session' }, onOpen })
    const first = latestSocket()
    client.setIdentity('first', 'token-one')
    expect(latestSocket()).toBe(first)
    // Some WebSocket adapters do not expose the handshake URL.
    Reflect.deleteProperty(first, 'url')
    first.accept()
    expect(onOpen).toHaveBeenCalledOnce()
    client.setIdentity('second', 'token-two')
    expect(first.readyState).toBe(FakeWebSocket.OPEN)
    expect(first.sent.filter((message) => message.type === 'SUBSCRIBE')).toEqual([])
    first.serverClose(1006)
    client.setIdentity('second', 'token-three')
    expect(latestSocket()).toBe(first)
    await vi.advanceTimersByTimeAsync(2000)
    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toBeNull()
    client.disconnectWebSocket()
  })

  it('reports an invalid endpoint through onError without throwing from the client', () => {
    const onError = vi.fn()
    vi.stubGlobal('WebSocket', class extends FakeWebSocket {
      constructor(url: string) {
        super(new URL(url).href)
      }
    })
    const client = makeClient()
    client.realtimeBaseUri = 'wss://[invalid'
    client.connectWebSocket({ onError })
    expect(onError).toHaveBeenCalledOnce()
    client.disconnectWebSocket()
  })

  it('keeps product subscriptions on member sockets and account subscriptions on visitor sockets', () => {
    const client = makeClient()
    client.targetProduct = 'web'
    client.setIdentity('visitor', token('first', HOUR, user('visitor')))
    const queryParams = Object.freeze({ accountToken: 'session', identityToken: 'explicit' })
    const member = client.createWebSocketConnection({ queryParams })
    member.connect()
    const memberSocket = latestSocket()
    client.connectWebSocket()
    const visitorSocket = latestSocket()
    memberSocket.accept()
    visitorSocket.accept()

    expect(memberSocket.identityToken).toBeNull()
    expect(visitorSocket.identityToken).toContain('first')
    expect(memberSocket.sent.filter((message) => message.type === 'SUBSCRIBE')).toEqual([
      { type: 'SUBSCRIBE', data: { targetProduct: 'web' } },
    ])
    expect(visitorSocket.sent).toContainEqual({
      type: 'SUBSCRIBE', data: { targetProduct: 'web', accountUid: 'visitor' },
    })
    member.disconnect()
    client.disconnectWebSocket()
  })

  it('applies account precedence to the full handshake and preserves unrelated parameters', () => {
    const client = makeClient()
    client.realtimeBaseUri = 'wss://realtime.test/socket?region=west&identityToken=base'
    client.connectWebSocket({ queryParams: { accountToken: 'session' } })
    const url = new URL(latestSocket().url)
    expect(url.pathname).toBe('/socket')
    expect(url.searchParams.get('region')).toBe('west')
    expect(url.searchParams.get('accountToken')).toBe('session')
    expect(url.searchParams.has('identityToken')).toBe(false)
    client.disconnectWebSocket()
  })

  it('authenticates notification queries with the SDK identity while the member inbox is connected', async () => {
    const headers: Headers[] = []
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      headers.push(new Headers(init.headers))
      return Response.json({
        data: { messages: [], messagesAggregate: { count: 0, precision: 'EXACT' } },
      })
    })
    const client = makeClient()
    client.setIdentity('member', 'sdk-identity')
    client.connectWebSocket({ queryParams: { accountToken: 'session' } })
    latestSocket().accept()
    await client.fetchInAppMessages()

    expect(headers).toHaveLength(2)
    for (const request of headers) {
      expect(request.get('X-Identity-Token')).toBe('sdk-identity')
      expect(request.has('X-Account-Token')).toBe(false)
    }
    client.disconnectWebSocket()
  })

  it('keeps socket URLs and raw error events out of logs while reporting errors to the owner', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onError = vi.fn()
    const client = makeClient()
    client.connectWebSocket({ queryParams: { accountToken: 'test-session-value' }, onError })
    const event = new Event('error')
    Object.defineProperty(event, 'target', { value: latestSocket() })
    latestSocket().onerror?.(event)

    expect(onError).toHaveBeenCalledWith(event)
    const args = [ ...log.mock.calls, ...error.mock.calls ].flat()
    expect(args).not.toContain(event)
    expect(JSON.stringify(args)).not.toContain('test-session-value')
    client.disconnectWebSocket()
  })

  it('keeps the socket for a refreshed token of the same user, even when every accepted connection refetches one', () => {
    const client = makeClient()
    client.setIdentity('member', token('first', 7 * 24 * HOUR, user('member')))
    client.connectWebSocket({
      onMessage: (message) => {
        if (message.type === 'CONNECTED') {
          vi.advanceTimersByTime(1000)
          client.setIdentity('member', token('fresh', 7 * 24 * HOUR, user('member')))
        }
      },
    })

    latestSocket().accept()

    expect(FakeWebSocket.instances).toHaveLength(1)
    expect(latestSocket().identityToken).toContain('first')
    client.disconnectWebSocket()
  })

  it('reconnects with a token refreshed while the socket is still connecting', () => {
    const client = makeClient()
    client.setIdentity('member', token('stale', 7 * 24 * HOUR, user('member')))
    client.connectWebSocket()
    const connecting = latestSocket()

    client.setIdentity('member', token('fresh', 7 * 24 * HOUR, user('member')))

    expect(connecting.readyState).toBe(FakeWebSocket.CLOSED)
    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toContain('fresh')
    client.disconnectWebSocket()
  })

  it('connects with a token refreshed before the server accepted the old one, which it then refuses', () => {
    const client = makeClient()
    vi.spyOn((client as any).logger, 'warn').mockImplementation(() => {})
    vi.spyOn((client as any).logger, 'error').mockImplementation(() => {})
    client.setIdentity('member', token('stale', 7 * 24 * HOUR, user('member')))
    client.connectWebSocket()
    const handshaking = latestSocket()
    handshaking.open()

    client.setIdentity('member', token('fresh', 7 * 24 * HOUR, user('member')))
    handshaking.serverClose(4401)
    latestSocket().accept()

    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toContain('fresh')
    expect(client.isWebSocketConnected).toBe(true)
    client.disconnectWebSocket()
  })

  it('reconnects with the refreshed token after the connection drops', async () => {
    const client = makeClient()
    client.setIdentity('member', token('first', 7 * 24 * HOUR, user('member')))
    client.connectWebSocket()
    latestSocket().accept()
    const refreshed = token('refreshed', 8 * 24 * HOUR, user('member'))
    client.setIdentity('member', refreshed)

    latestSocket().serverClose(1006)
    await vi.advanceTimersByTimeAsync(2000)

    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toBe(refreshed)
    client.disconnectWebSocket()
  })

  it('reconnects for a different user', () => {
    const client = makeClient()
    client.setIdentity('first', token('first', 7 * 24 * HOUR, user('first')))
    client.connectWebSocket()
    latestSocket().accept()

    client.setIdentity('second', token('second', 7 * 24 * HOUR, user('second')))

    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toContain('second')
    client.disconnectWebSocket()
  })

  it('reconnects for a refreshed member token, which the server closes at expiry', () => {
    const member = { kind: 'MEMBER', uid: 'account-id', environment_id: 'environment-id' }
    const client = makeClient()
    client.setIdentity(undefined, token('first', HOUR, member))
    client.connectWebSocket()
    latestSocket().accept()

    client.setIdentity(undefined, token('renewed', 12 * HOUR, member))

    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toContain('renewed')
    client.disconnectWebSocket()
  })

  it('reconnects on logout', () => {
    const client = makeClient()
    client.setIdentity('member', token('first', 7 * 24 * HOUR, user('member')))
    client.connectWebSocket()
    latestSocket().accept()

    client.setIdentity()

    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(latestSocket().identityToken).toBeNull()
    client.disconnectWebSocket()
  })
})
