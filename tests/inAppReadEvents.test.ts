import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Client, WebsocketMessage } from '../src/index'
import { FetchInAppMessagesAggregateDocument, FetchInAppMessagesDocument } from '../src/generated'

const ACCOUNT_UID = 'user-1'
const aggregateVariables = { input: { accountUid: ACCOUNT_UID, filter: { readAt: 'null' }, maxCount: 100 } }

function makeClient() {
  const client = new Client({ publicKey: 'pk_test', targetEnvironment: 'test' })
  client.setIdentity(ACCOUNT_UID, 'token-1')
  return client
}

function message(id: string, sentAt: string, readAt: string | null = null) {
  return { __typename: 'Message', id, sentAt, readAt, renderedContent: {} }
}

function seed(
  client: Client,
  messages: ReturnType<typeof message>[],
  count: number | null,
  precision: 'EXACT' | 'AT_LEAST' = 'EXACT',
) {
  const { cache } = (client as any).graphqlClient
  cache.writeQuery({
    query: FetchInAppMessagesDocument,
    variables: { input: { accountUid: ACCOUNT_UID } },
    data: { messages },
  })
  if (count != null) {
    cache.writeQuery({
      query: FetchInAppMessagesAggregateDocument,
      variables: aggregateVariables,
      data: { messagesAggregate: { __typename: 'FetchInAppMessagesAggregateResponse', count, precision } },
    })
  }
}

function readState(client: Client) {
  const { cache } = (client as any).graphqlClient
  const list = cache.readQuery({
    query: FetchInAppMessagesDocument,
    variables: { input: { accountUid: ACCOUNT_UID } },
  })
  const aggregate = cache.readQuery({ query: FetchInAppMessagesAggregateDocument, variables: aggregateVariables })
  return {
    readAt: Object.fromEntries((list?.messages ?? []).map((m: any) => [ m.id, m.readAt ])),
    count: aggregate?.messagesAggregate?.count ?? null,
  }
}

async function flushMicrotasks() {
  for (let i = 0; i < 5; i += 1) await Promise.resolve()
}

function frame(client: Client, type: WebsocketMessage, data: any) {
  ;(client as any).handleWebSocketMessage({ type, data })
}

function registerRefetchSpies(client: Client) {
  const list = vi.fn()
  const aggregate = vi.fn()
  client.registerWatchedQuery(list, 'watchFetchInAppMessages')
  client.registerWatchedQuery(aggregate, 'watchFetchInAppMessagesAggregate')
  return { list, aggregate }
}

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('IN_APP_MESSAGE_READ', () => {
  it('patches a loaded message and refetches only the count', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z'), message('m2', '2026-12-02T00:00:00Z') ], 2)
    const spies = registerRefetchSpies(client)

    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'm1', readAt: '2026-12-03T00:00:00Z' })
    vi.runAllTimers()

    expect(readState(client)).toEqual({ readAt: { m1: '2026-12-03T00:00:00Z', m2: null }, count: 2 })
    expect(spies.aggregate).toHaveBeenCalledTimes(1)
    expect(spies.list).not.toHaveBeenCalled()
  })

  it('patches a loaded message back to unread', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z', '2026-12-02T00:00:00Z') ], 0)

    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'm1', readAt: null })

    expect(readState(client).readAt).toEqual({ m1: null })
  })

  it('refetches only the count when the message is not loaded', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], 1)
    const spies = registerRefetchSpies(client)

    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'unknown', readAt: '2026-12-03T00:00:00Z' })
    vi.runAllTimers()

    expect(readState(client)).toEqual({ readAt: { m1: null }, count: 1 })
    expect(spies.aggregate).toHaveBeenCalledTimes(1)
    expect(spies.list).not.toHaveBeenCalled()
  })
})

describe('trackMessage', () => {
  function captureUpdate(client: Client) {
    const { cache } = (client as any).graphqlClient
    let runUpdate: () => void = () => {}
    ;(client as any).graphqlClient.mutate = vi.fn(({ update }: any) => {
      runUpdate = () => update(cache)
      return Promise.resolve({})
    })
    return () => runUpdate()
  }

  it('marks the message read with the submitted timestamp and decrements the count', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], 1)
    const runUpdate = captureUpdate(client)

    client.trackMessage({ id: 'm1', status: 'READ', timestamp: '2026-12-03T00:00:00Z' })
    runUpdate()

    expect(readState(client)).toEqual({ readAt: { m1: '2026-12-03T00:00:00Z' }, count: 0 })
  })

  it('leaves the count alone when the echo already applied the change', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], 1)
    const runUpdate = captureUpdate(client)

    client.trackMessage({ id: 'm1', status: 'READ', timestamp: '2026-12-03T00:00:00Z' })
    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'm1', readAt: '2026-12-03T00:00:01Z' })
    runUpdate()

    expect(readState(client)).toEqual({ readAt: { m1: '2026-12-03T00:00:01Z' }, count: 1 })
  })

  it('keeps a capped count a lower bound when a message is read', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], 100, 'AT_LEAST')
    const runUpdate = captureUpdate(client)

    client.trackMessage({ id: 'm1', status: 'READ', timestamp: '2026-12-03T00:00:00Z' })
    runUpdate()

    const { cache } = (client as any).graphqlClient
    expect(cache.readQuery({ query: FetchInAppMessagesAggregateDocument, variables: aggregateVariables })
      ?.messagesAggregate).toMatchObject({ count: 99, precision: 'AT_LEAST' })
  })

  it('leaves the count unseeded when it was never loaded', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], null)
    const runUpdate = captureUpdate(client)

    client.trackMessage({ id: 'm1', status: 'READ' })
    runUpdate()

    expect(readState(client).count).toBeNull()
  })
})

describe('addInAppMessageToCache', () => {
  function readPrecision(client: Client, variables = aggregateVariables) {
    const { cache } = (client as any).graphqlClient
    return cache.readQuery({ query: FetchInAppMessagesAggregateDocument, variables })?.messagesAggregate
  }

  it('stops the count at the cap and marks it AT_LEAST', () => {
    const client = makeClient()
    seed(client, [], 100)

    client.addInAppMessageToCache(message('m1', '2026-12-01T00:00:00Z'))

    expect(readPrecision(client)).toMatchObject({ count: 100, precision: 'AT_LEAST' })
  })

  it('does not seed a count that was never loaded', () => {
    const client = makeClient()
    seed(client, [], null)

    client.addInAppMessageToCache(message('m1', '2026-12-01T00:00:00Z'))

    expect(readPrecision(client)).toBeUndefined()
  })

  it('counts past 100 when the client counts exactly', () => {
    const client = new Client({ publicKey: 'pk_test', targetEnvironment: 'test', inAppUnreadCountMax: null })
    client.setIdentity(ACCOUNT_UID, 'token-1')
    const exactVariables = { input: { ...aggregateVariables.input, maxCount: null } }
    ;(client as any).graphqlClient.cache.writeQuery({
      query: FetchInAppMessagesAggregateDocument,
      variables: exactVariables,
      data: { messagesAggregate: { __typename: 'FetchInAppMessagesAggregateResponse', count: 100, precision: 'EXACT' } },
    })

    client.addInAppMessageToCache(message('m1', '2026-12-01T00:00:00Z'))

    expect(readPrecision(client, exactVariables)).toMatchObject({ count: 101, precision: 'EXACT' })
  })
})

describe('trackAllMessages', () => {
  it('settles the count of the account it was called for, after an account switch', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], 1)
    const { cache } = (client as any).graphqlClient
    let runUpdate: () => void = () => {}
    ;(client as any).graphqlClient.mutate = vi.fn(({ update }: any) => {
      runUpdate = () => update(cache)
      return Promise.resolve({})
    })

    client.trackAllMessages()
    client.setIdentity('user-2', 'token-2')
    const otherVariables = { input: { ...aggregateVariables.input, accountUid: 'user-2' } }
    cache.writeQuery({
      query: FetchInAppMessagesAggregateDocument,
      variables: otherVariables,
      data: { messagesAggregate: { __typename: 'FetchInAppMessagesAggregateResponse', count: 5, precision: 'EXACT' } },
    })
    runUpdate()

    expect(readState(client).count).toBe(0)
    expect(cache.readQuery({ query: FetchInAppMessagesAggregateDocument, variables: otherVariables })
      ?.messagesAggregate?.count).toBe(5)
  })
})

describe('watchFetchInAppMessagesAggregate registrations', () => {
  it('keeps refetching for the consumers still watching when one stops', () => {
    const client = makeClient()
    const panelRefetch = vi.fn().mockResolvedValue(undefined)
    const bellRefetch = vi.fn().mockResolvedValue(undefined)
    const refetches = [ panelRefetch, bellRefetch ]
    vi.spyOn((client as any).graphqlClient, 'watchQuery').mockImplementation(() => ({
      refetch: refetches.shift(),
      subscribe: () => ({ unsubscribe: vi.fn() }),
    }) as any)

    const stopPanel = client.watchFetchInAppMessagesAggregate(() => {})
    client.watchFetchInAppMessagesAggregate(() => {})
    stopPanel()
    ;(client as any).scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
    vi.runAllTimers()

    expect(panelRefetch).not.toHaveBeenCalled()
    expect(bellRefetch).toHaveBeenCalledTimes(1)
  })
})

describe('trackMessage across an account switch', () => {
  it('adjusts the count of the account that marked the message', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z') ], 3)
    const { cache } = (client as any).graphqlClient
    let runUpdate: () => void = () => {}
    ;(client as any).graphqlClient.mutate = vi.fn(({ update }: any) => {
      runUpdate = () => update(cache)
      return Promise.resolve({})
    })
    const otherVariables = { input: { ...aggregateVariables.input, accountUid: 'user-2' } }

    client.trackMessage({ id: 'm1', status: 'READ', timestamp: '2026-12-03T00:00:00Z' })
    client.setIdentity('user-2', 'token-2')
    cache.writeQuery({
      query: FetchInAppMessagesAggregateDocument,
      variables: otherVariables,
      data: { messagesAggregate: { __typename: 'FetchInAppMessagesAggregateResponse', count: 5, precision: 'EXACT' } },
    })
    runUpdate()

    expect(readState(client).count).toBe(2)
    expect(cache.readQuery({ query: FetchInAppMessagesAggregateDocument, variables: otherVariables })
      ?.messagesAggregate?.count).toBe(5)
  })
})

describe('inAppUnreadCountMax', () => {
  function watchedMaxCount(inAppUnreadCountMax: number | null) {
    const client = new Client({ publicKey: 'pk_test', targetEnvironment: 'test', inAppUnreadCountMax })
    client.setIdentity(ACCOUNT_UID, 'token-1')
    const watchQuery = vi.spyOn((client as any).graphqlClient, 'watchQuery').mockImplementation(() => ({
      refetch: vi.fn(),
      subscribe: () => ({ unsubscribe: vi.fn() }),
    }) as any)
    client.watchFetchInAppMessagesAggregate(() => {})
    return (watchQuery.mock.calls[0][0] as any).variables.input.maxCount
  }

  it('keeps the cap within what the server accepts', () => {
    expect(watchedMaxCount(0)).toBe(1)
    expect(watchedMaxCount(-5)).toBe(1)
    expect(watchedMaxCount(2.7)).toBe(2)
    expect(watchedMaxCount(5000)).toBe(1000)
    expect(watchedMaxCount(Number.NaN)).toBe(100)
    expect(watchedMaxCount(null)).toBeNull()
  })
})

describe('IN_APP_MESSAGES_READ_ALL', () => {
  it('marks loaded messages up to the watermark read and refetches only the count', () => {
    const client = makeClient()
    seed(client, [
      message('newer', '2026-12-05T00:00:00Z'),
      message('older', '2026-12-01T00:00:00Z'),
      message('already', '2026-12-01T00:00:00Z', '2026-12-02T00:00:00Z'),
    ], 5)
    const spies = registerRefetchSpies(client)

    frame(client, WebsocketMessage.IN_APP_MESSAGES_READ_ALL, { readAt: '2026-12-04T00:00:00Z' })
    vi.runAllTimers()

    expect(readState(client).readAt).toEqual({
      newer: null,
      older: '2026-12-04T00:00:00Z',
      already: '2026-12-02T00:00:00Z',
    })
    expect(spies.aggregate).toHaveBeenCalledTimes(1)
    expect(spies.list).not.toHaveBeenCalled()
  })
})

describe('scheduleWatchedQueryRefetch', () => {
  it('merges a burst of requests into one refetch per query', () => {
    const client = makeClient()
    seed(client, [], 3)
    const spies = registerRefetchSpies(client)

    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'a', readAt: '2026-12-03T00:00:00Z' })
    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'b', readAt: '2026-12-03T00:00:00Z' })
    frame(client, WebsocketMessage.IN_APP_MESSAGES_READ_ALL, { readAt: '2026-12-03T00:00:00Z' })
    vi.runAllTimers()

    expect(spies.aggregate).toHaveBeenCalledTimes(1)
    expect(spies.list).not.toHaveBeenCalled()
  })

  it('a full refetch request widens a pending narrow one', () => {
    const client = makeClient()
    const spies = registerRefetchSpies(client)

    ;(client as any).scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
    ;(client as any).scheduleWatchedQueryRefetch()
    ;(client as any).scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
    vi.runAllTimers()

    expect(spies.aggregate).toHaveBeenCalledTimes(1)
    expect(spies.list).toHaveBeenCalledTimes(1)
  })

  it('drops a pending read-event refetch when the account changes', () => {
    const client = makeClient()
    const spies = registerRefetchSpies(client)

    ;(client as any).scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
    client.setIdentity('user-2', 'token-2')
    vi.runAllTimers()

    expect(spies.aggregate).not.toHaveBeenCalled()
    expect(spies.list).not.toHaveBeenCalled()
  })

  it('starts a fresh round after the timer fires', () => {
    const client = makeClient()
    const spies = registerRefetchSpies(client)

    ;(client as any).scheduleWatchedQueryRefetch()
    vi.runAllTimers()
    ;(client as any).scheduleWatchedQueryRefetch([ 'watchFetchInAppMessagesAggregate' ])
    vi.runAllTimers()

    expect(spies.aggregate).toHaveBeenCalledTimes(2)
    expect(spies.list).toHaveBeenCalledTimes(1)
  })
})

describe('watchFetchInAppMessages', () => {
  function stubWatchQuery(client: Client) {
    let emit: (_response: any) => void = () => {}
    ;(client as any).graphqlClient = {
      watchQuery: vi.fn(() => ({
        refetch: vi.fn(),
        subscribe: ({ next }: any) => {
          emit = next
          return { unsubscribe: vi.fn() }
        },
      })),
    }
    return (_r: any) => emit(_r)
  }

  it('skips the data-less loading placeholder but passes a real empty inbox', () => {
    const client = makeClient()
    const emit = stubWatchQuery(client)
    const callback = vi.fn()

    client.watchFetchInAppMessages(callback)
    emit({ data: undefined, loading: true })
    expect(callback).not.toHaveBeenCalled()

    emit({ data: { messages: [] }, loading: false })
    expect(callback).toHaveBeenCalledWith([])
  })
})

describe('read frame timestamps', () => {
  it('takes the server timestamp over a differing local one', () => {
    const client = makeClient()
    seed(client, [ message('m1', '2026-12-01T00:00:00Z', '2026-12-03T00:00:05Z') ], 0)

    frame(client, WebsocketMessage.IN_APP_MESSAGE_READ, { id: 'm1', readAt: '2026-12-03T00:00:00Z' })

    expect(readState(client).readAt).toEqual({ m1: '2026-12-03T00:00:00Z' })
  })
})

describe('refetch cancellation on account change', () => {
  it('keeps a pending reconnect refetch', () => {
    const client = makeClient()
    const spies = registerRefetchSpies(client)

    ;(client as any).scheduleWatchedQueryRefetch()
    client.setIdentity('user-2', 'token-2')
    vi.runAllTimers()

    expect(spies.list).toHaveBeenCalledTimes(1)
    expect(spies.aggregate).toHaveBeenCalledTimes(1)
  })
})

describe('fetchMoreInAppMessages', () => {
  function page(prefix: string, size: number) {
    return Array.from({ length: size }, (_, i) => message(`${prefix}${i}`, '2026-12-01T00:00:00Z'))
  }

  function stubList(client: Client) {
    const gql = (client as any).graphqlClient
    vi.spyOn(gql, 'watchQuery').mockImplementation(() => ({
      refetch: vi.fn(),
      subscribe: () => ({ unsubscribe: vi.fn() }),
    }))
    let resolve: (_value: any) => void = () => {}
    vi.spyOn(gql, 'query').mockImplementation(() => new Promise((r) => { resolve = r }))
    return (data: any) => resolve({ data })
  }

  it('appends the next page while the same list is open', async () => {
    const client = makeClient()
    seed(client, page('a', 20), null)
    const respond = stubList(client)
    client.watchFetchInAppMessages(() => {})

    const pending = client.fetchMoreInAppMessages()
    respond({ messages: page('b', 20) })

    expect(await pending).toEqual({ hasMore: true })
    expect(Object.keys(readState(client).readAt)).toHaveLength(40)
  })

  it('drops a page that lands after the list was closed and reopened', async () => {
    const client = makeClient()
    seed(client, page('a', 20), null)
    const respond = stubList(client)
    const unwatch = client.watchFetchInAppMessages(() => {})

    const pending = client.fetchMoreInAppMessages()
    unwatch()
    client.watchFetchInAppMessages(() => {})
    respond({ messages: page('b', 20) })

    expect(await pending).toEqual({ hasMore: true })
    expect(Object.keys(readState(client).readAt)).toHaveLength(20)
  })
})

describe('fetchMoreInAppMessages across resets', () => {
  function page(prefix: string, size: number) {
    return Array.from({ length: size }, (_, i) => message(`${prefix}${i}`, '2026-12-01T00:00:00Z'))
  }

  function stub(client: Client) {
    const gql = (client as any).graphqlClient
    let finishRefetch: () => void = () => {}
    vi.spyOn(gql, 'watchQuery').mockImplementation(() => ({
      refetch: () => new Promise<void>((r) => { finishRefetch = r }),
      subscribe: () => ({ unsubscribe: vi.fn() }),
    }))
    let resolve: (_value: any) => void = () => {}
    const query = vi.spyOn(gql, 'query').mockImplementation(() => new Promise((r) => { resolve = r }))
    return { respond: (data: any) => resolve({ data }), finishRefetch: () => finishRefetch(), query }
  }

  it('drops a page that lands during a page-1 refetch', async () => {
    const client = makeClient()
    seed(client, page('a', 20), null)
    const harness = stub(client)
    client.watchFetchInAppMessages(() => {})

    const pending = client.fetchMoreInAppMessages()
    await Promise.resolve()
    ;(client as any).refetchWatchedQueries()
    harness.respond({ messages: page('c', 20) })

    expect(await pending).toEqual({ hasMore: true })
    expect(Object.keys(readState(client).readAt)).toHaveLength(20)
  })

  it('waits for a running page-1 refetch before requesting the next page', async () => {
    const client = makeClient()
    seed(client, page('a', 20), null)
    const harness = stub(client)
    client.watchFetchInAppMessages(() => {})

    ;(client as any).refetchWatchedQueries()
    const pending = client.fetchMoreInAppMessages()
    await flushMicrotasks()
    expect(harness.query).not.toHaveBeenCalled()

    harness.finishRefetch()
    await flushMicrotasks()
    expect(harness.query.mock.calls[0][0].variables.input.page).toBe(2)
    harness.respond({ messages: page('b', 20) })

    expect(await pending).toEqual({ hasMore: true })
    expect(Object.keys(readState(client).readAt)).toHaveLength(40)
  })

  it('refuses to page a list that belongs to the previous account', async () => {
    const client = makeClient()
    const harness = stub(client)
    client.watchFetchInAppMessages(() => {})

    client.setIdentity('user-2', 'token-2')

    expect(await client.fetchMoreInAppMessages()).toEqual({ hasMore: false })
    expect(harness.query).not.toHaveBeenCalled()
  })
})

describe('watched in-app queries after an account change', () => {
  it('do not refetch for the previous account', () => {
    const client = makeClient()
    const refetch = vi.fn().mockResolvedValue(undefined)
    vi.spyOn((client as any).graphqlClient, 'watchQuery').mockImplementation(() => ({
      refetch,
      subscribe: () => ({ unsubscribe: vi.fn() }),
    }))
    client.watchFetchInAppMessages(() => {})
    client.watchFetchInAppMessagesAggregate(() => {})

    client.setIdentity('user-2', 'token-2')
    ;(client as any).refetchWatchedQueries()

    expect(refetch).not.toHaveBeenCalled()
  })
})

describe('fetchMoreInAppMessages waiting on a refetch', () => {
  it('abandons the page when the list is replaced while it waits', async () => {
    const client = makeClient()
    const gql = (client as any).graphqlClient
    let finishRefetch: () => void = () => {}
    vi.spyOn(gql, 'watchQuery').mockImplementation(() => ({
      refetch: () => new Promise<void>((r) => { finishRefetch = r }),
      subscribe: () => ({ unsubscribe: vi.fn() }),
    }))
    const query = vi.spyOn(gql, 'query')
    const unwatch = client.watchFetchInAppMessages(() => {})

    ;(client as any).refetchWatchedQueries()
    const pending = client.fetchMoreInAppMessages()
    unwatch()
    client.setIdentity('user-2', 'token-2')
    client.watchFetchInAppMessages(() => {})
    finishRefetch()

    expect(await pending).toEqual({ hasMore: true })
    expect(query).not.toHaveBeenCalled()
  })
})
