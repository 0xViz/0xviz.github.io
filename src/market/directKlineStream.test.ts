import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import {
  createDirectKlineStream,
  parseBinanceStreamKline,
  parseHyperliquidStreamKline,
} from './directKlineStream.ts'
import { STREAM_SILENCE_MS } from './directStreamClient.ts'
import type { MarketCandle, MarketExchange } from './types.ts'

const T0 = Date.UTC(2026, 11, 27, 10, 0, 0)

function tick(openMs: number, close = '105', extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    e: 'kline',
    k: { t: openMs, s: 'BTCUSDT', i: '1m', o: '100', h: '110', l: '90', c: close, v: '2', x: false, ...extra },
  })
}

function hyperliquidTick(openMs: number, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    channel: 'candle',
    data: { t: openMs, T: openMs + 59_999, s: 'BTC', i: '1m', o: '1', h: '3', l: '1', c: '2', v: '4', n: 1, ...extra },
  })
}

function candle(openMs: number): MarketCandle {
  return {
    symbol: 'BTCUSDT', interval: '1m', time: openMs / 1000,
    open: 1, high: 1, low: 1, close: 1, volume: 1, closed: true,
  }
}

class FakeSocket extends EventTarget {
  closed = false
  sent: string[] = []
  close() { this.closed = true }
  open() { this.dispatchEvent(new Event('open')) }
  drop() { this.dispatchEvent(new Event('close')) }
  /** Client → exchange. */
  send(data: string) { this.sent.push(data) }
  /** Exchange → client. */
  receive(data: string) { this.dispatchEvent(new MessageEvent('message', { data })) }
}

function setup(
  fetchRange: (interval: string, from: number) => Promise<MarketCandle[]>,
  exchange: MarketExchange = 'binance',
) {
  const sockets: FakeSocket[] = []
  const times: number[] = []
  const states: string[] = []
  const client = createDirectKlineStream({
    channel: 'test-channel',
    exchange,
    interval: '1m',
    onMessage: (message) => {
      if (message.type === 'event') times.push((message.payload as MarketCandle).time * 1000)
    },
    onStateChange: (state) => states.push(state),
    createSocket: () => {
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket as unknown as WebSocket
    },
    fetchRange: fetchRange as never,
  })
  return { client, sockets, times, states }
}

const flush = () => new Promise<void>((resolve) => setImmediate(resolve))

describe('createDirectKlineStream', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'], now: T0 }))
  afterEach(() => mock.timers.reset())

  it('forwards live ticks without a backfill on the first connection', async () => {
    const { client, sockets, times, states } = setup(() => assert.fail('unexpected backfill'))
    client.connect()
    sockets[0].open()
    sockets[0].receive(tick(T0))
    assert.deepEqual(times, [T0])
    assert.deepEqual(states, ['connecting', 'open'])
    client.disconnect()
  })

  it('delivers missed candles before held live ticks after a reconnect', async () => {
    let from = 0
    let resolve: (candles: MarketCandle[]) => void = () => {}
    const { client, sockets, times, states } = setup((_interval, start) => {
      from = start
      return new Promise((done) => { resolve = done })
    })
    client.connect()
    sockets[0].open()
    sockets[0].receive(tick(T0))
    sockets[0].drop()
    mock.timers.tick(1_000)
    sockets[1].open()
    sockets[1].receive(tick(T0 + 180_000))
    assert.deepEqual(times, [T0])
    assert.equal(from, T0)
    resolve([candle(T0), candle(T0 + 60_000), candle(T0 + 120_000)])
    await flush()
    assert.deepEqual(times, [T0, T0, T0 + 60_000, T0 + 120_000, T0 + 180_000])
    assert.equal(states.at(-1), 'open')
    client.disconnect()
  })

  it('retries when the backfill fails instead of resuming with a hole', async () => {
    const { client, sockets, times, states } = setup(() => Promise.reject(new Error('down')))
    client.connect()
    sockets[0].drop()
    mock.timers.tick(1_000)
    sockets[1].open()
    sockets[1].receive(tick(T0 + 60_000))
    await flush()
    assert.deepEqual(times, [])
    assert.equal(sockets[1].closed, true)
    assert.equal(states.at(-1), 'reconnecting')
    client.disconnect()
  })

  it('never gives up and caps the retry delay at 30 s', () => {
    const { client, sockets } = setup(async () => [])
    client.connect()
    for (let i = 0; i < 12; i += 1) {
      sockets.at(-1)?.drop()
      mock.timers.tick(30_000)
      assert.equal(sockets.length, i + 2)
    }
    client.disconnect()
  })

  it('replaces a silent connection', () => {
    const { client, sockets } = setup(async () => [])
    client.connect()
    sockets[0].open()
    mock.timers.tick(STREAM_SILENCE_MS)
    assert.equal(sockets[0].closed, true)
    mock.timers.tick(1_000)
    assert.equal(sockets.length, 2)
    client.disconnect()
  })

  it('subscribes on every Hyperliquid connection and ignores the acknowledgement', async () => {
    const { client, sockets, times } = setup(async () => [], 'hyperliquid')
    client.connect()
    sockets[0].open()
    sockets[0].receive('{"channel":"subscriptionResponse","data":{}}')
    sockets[0].receive(hyperliquidTick(T0))
    assert.deepEqual(times, [T0])
    sockets[0].drop()
    mock.timers.tick(1_000)
    sockets[1].open()
    await flush()
    for (const socket of sockets) {
      assert.deepEqual(socket.sent.map((message) => JSON.parse(message)), [
        { method: 'subscribe', subscription: { type: 'candle', coin: 'BTC', interval: '1m' } },
      ])
    }
    client.disconnect()
  })

  it('stops completely on disconnect', () => {
    const { client, sockets, times } = setup(async () => [])
    client.connect()
    sockets[0].drop()
    client.disconnect()
    mock.timers.tick(120_000)
    sockets[0].receive(tick(T0))
    assert.equal(sockets.length, 1)
    assert.deepEqual(times, [])
    assert.equal(client.getConnectionState(), 'closed')
  })
})

describe('parseBinanceStreamKline', () => {
  it('accepts only well-formed ticks for the requested symbol and interval', () => {
    assert.equal(parseBinanceStreamKline(tick(T0), '1m')?.close, 105)
    assert.equal(parseBinanceStreamKline(tick(T0), '5m'), null)
    assert.equal(parseBinanceStreamKline(tick(T0, 'x'), '1m'), null)
    assert.equal(parseBinanceStreamKline(tick(T0, '1', { s: 'ETHUSDT' }), '1m'), null)
    assert.equal(parseBinanceStreamKline('null', '1m'), null)
    assert.equal(parseBinanceStreamKline('{', '1m'), null)
  })
})

describe('parseHyperliquidStreamKline', () => {
  it('accepts only well-formed BTC ticks for the requested interval', () => {
    assert.equal(parseHyperliquidStreamKline(hyperliquidTick(T0), '1m')?.close, 2)
    assert.equal(parseHyperliquidStreamKline(hyperliquidTick(T0), '5m'), null)
    assert.equal(parseHyperliquidStreamKline(hyperliquidTick(T0, { s: 'ETH' }), '1m'), null)
    assert.equal(parseHyperliquidStreamKline(hyperliquidTick(T0, { c: 'x' }), '1m'), null)
    assert.equal(parseHyperliquidStreamKline('{"channel":"candle"}', '1m'), null)
    assert.equal(parseHyperliquidStreamKline('null', '1m'), null)
  })
})
