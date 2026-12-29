import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { STREAM_HEARTBEAT_MS, STREAM_SILENCE_MS } from './directStreamClient.ts'
import { hyperliquidUserFillsChannel, parseHyperliquidUserFillsChannel } from './hyperliquidAccount.ts'
import { parseHyperliquidFill } from './hyperliquidFills.ts'
import {
  createDirectUserFillsStream,
  fetchHyperliquidFillsByTimeDirect,
  HYPERLIQUID_FILLS_MAX_PAGES,
  HYPERLIQUID_FILLS_RESPONSE_CAP,
} from './hyperliquidFillsDirect.ts'

const ADDRESS = '0xABCDEFabcdefABCDEFabcdefABCDEFabcdefABCD'

function fill(tid: number, time: number, coin = 'BTC') {
  return { coin, px: '100', sz: '1', side: 'B', time, startPosition: '0', dir: 'Open Long', closedPnl: '0', hash: '0x1', oid: tid, fee: '0.1', tid }
}

/** Fake exchange: ascending fills from startTime, capped at 2000 per response. */
function fakeFills(all: ReturnType<typeof fill>[]) {
  const starts: number[] = []
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body))
    assert.equal(body.type, 'userFillsByTime')
    assert.equal(body.user, ADDRESS.toLowerCase())
    starts.push(body.startTime)
    const page = all.filter((item) => item.time >= body.startTime && item.time <= body.endTime)
    return new Response(JSON.stringify(page.slice(0, HYPERLIQUID_FILLS_RESPONSE_CAP)))
  }) as typeof fetch
  return { fetchImpl, starts }
}

describe('fetchHyperliquidFillsByTimeDirect', () => {
  it('returns BTC fills the panel parser accepts', async () => {
    const { fetchImpl } = fakeFills([fill(1, 10), fill(2, 20, 'ETH'), fill(3, 30)])
    const response = await fetchHyperliquidFillsByTimeDirect(ADDRESS, 1, 100, { fetchImpl })
    assert.deepEqual(response.fills.map((item) => item.tid), [1, 3])
    assert.deepEqual([response.truncated, response.loaded_until], [false, null])
    const parsed = parseHyperliquidFill(response.fills[0])
    assert.deepEqual([parsed?.price, parsed?.startPosition, parsed?.direction], [100, 0, 'Open Long'])
  })

  it('pages without losing or repeating fills that share a timestamp', async () => {
    const all = Array.from({ length: 3000 }, (_, i) => fill(i + 1, 1000 + Math.floor(i / 3)))
    const { fetchImpl, starts } = fakeFills(all)
    const response = await fetchHyperliquidFillsByTimeDirect(ADDRESS, 1, 10_000, { fetchImpl })
    assert.equal(starts.length, 2)
    assert.equal(response.count, 3000)
    assert.equal(new Set(response.fills.map((item) => item.tid)).size, 3000)
    assert.equal(response.truncated, false)
  })

  it('stops at the page budget and reports the result as truncated', async () => {
    const all = Array.from({ length: 12_000 }, (_, i) => fill(i + 1, 1000 + i))
    const { fetchImpl, starts } = fakeFills(all)
    const response = await fetchHyperliquidFillsByTimeDirect(ADDRESS, 1, 99_999, { fetchImpl })
    assert.equal(starts.length, HYPERLIQUID_FILLS_MAX_PAGES)
    assert.deepEqual([response.truncated, response.complete], [true, false])
    // Pages share the fill at their edge, so five of them end four fills earlier.
    assert.equal(response.loaded_until, 1000 + HYPERLIQUID_FILLS_MAX_PAGES * 2000 - 5)
    assert.equal(response.fills.at(-1)?.time, response.loaded_until)
  })

  it('does not loop on a full page inside one millisecond', async () => {
    const all = Array.from({ length: 2500 }, (_, i) => fill(i + 1, 1000))
    const { fetchImpl, starts } = fakeFills(all)
    const response = await fetchHyperliquidFillsByTimeDirect(ADDRESS, 1, 5000, { fetchImpl })
    assert.equal(starts.length, 2)
    assert.equal(response.truncated, true)
  })
})

class FakeSocket extends EventTarget {
  closed = false
  sent: string[] = []
  close() { this.closed = true }
  send(data: string) { this.sent.push(data) }
  receive(data: unknown) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) }))
  }
}

describe('createDirectUserFillsStream', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 }))
  afterEach(() => mock.timers.reset())

  function setup() {
    const sockets: FakeSocket[] = []
    const received: unknown[] = []
    const client = createDirectUserFillsStream({
      channel: hyperliquidUserFillsChannel(ADDRESS),
      address: ADDRESS,
      onMessage: (message) => { if (message.type === 'event') received.push(message.payload) },
      createSocket: () => {
        const socket = new FakeSocket()
        sockets.push(socket)
        return socket as unknown as WebSocket
      },
    })
    client.connect()
    sockets[0].dispatchEvent(new Event('open'))
    return { client, sockets, received }
  }

  it('forwards only fills of the subscribed account', () => {
    const { client, sockets, received } = setup()
    assert.deepEqual(JSON.parse(sockets[0].sent[0]).subscription, {
      type: 'userFills', user: ADDRESS.toLowerCase(),
    })
    sockets[0].receive({ channel: 'pong' })
    sockets[0].receive({ channel: 'userFills', data: { user: '0x1', fills: [fill(1, 1)] } })
    sockets[0].receive({ channel: 'userFills', data: { user: ADDRESS, isSnapshot: true, fills: [fill(2, 2)] } })
    assert.deepEqual(received, [
      { user: ADDRESS.toLowerCase(), is_snapshot: true, fills: [fill(2, 2)] },
    ])
    client.disconnect()
  })

  it('keeps an idle account connected while pings are answered', () => {
    const { client, sockets } = setup()
    for (let i = 0; i < 10; i += 1) {
      mock.timers.tick(STREAM_HEARTBEAT_MS)
      assert.equal(JSON.parse(sockets[0].sent.at(-1) ?? '{}').method, 'ping')
      sockets[0].receive({ channel: 'pong' })
    }
    assert.equal(sockets[0].closed, false)
    assert.equal(sockets.length, 1)
    client.disconnect()
  })

  it('reconnects and resubscribes when pings go unanswered', () => {
    const { client, sockets } = setup()
    mock.timers.tick(STREAM_SILENCE_MS)
    assert.equal(sockets[0].closed, true)
    mock.timers.tick(1_000)
    sockets[1].dispatchEvent(new Event('open'))
    assert.equal(JSON.parse(sockets[1].sent[0]).method, 'subscribe')
    client.disconnect()
  })
})

describe('parseHyperliquidUserFillsChannel', () => {
  it('round-trips the account channel and rejects others', () => {
    assert.equal(
      parseHyperliquidUserFillsChannel(hyperliquidUserFillsChannel(ADDRESS)),
      ADDRESS.toLowerCase(),
    )
    assert.equal(parseHyperliquidUserFillsChannel('hyperliquid.btc.kline.1m'), null)
  })
})
