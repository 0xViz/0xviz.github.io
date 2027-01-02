import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { applyLiveCandle } from './parseMarketCandle.ts'
import {
  createRelayKlineStream,
  readMissedRelayCandles,
  STALE_ANSWER_WAIT_MS,
  type RelayKlineReader,
} from './relayKlineStream.ts'
import type { MarketCandle, MarketExchange } from './types.ts'

const MINUTE = 60_000
const T0 = Date.UTC(2026, 11, 27, 10, 0, 0)
const CHANNEL = 'test-channel'

function candle(minute: number, close = 1, closed = true, exchange: MarketExchange = 'binance'): MarketCandle {
  return {
    symbol: exchange === 'binance' ? 'BTCUSDT' : 'BTC', interval: '1m', time: T0 / 1000 + minute * 60,
    open: 1, high: 9, low: 1, close, volume: 1, closed,
  }
}

class FakeSocket extends EventTarget {
  closed = false
  close() {
    if (this.closed) return
    this.closed = true
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  }
  open() { this.dispatchEvent(new Event('open')) }
  drop() { this.dispatchEvent(new Event('close')) }
  receive(payload: MarketCandle, channel = CHANNEL) {
    const data = JSON.stringify({ type: 'event', channel, timestamp: 'now', payload })
    this.dispatchEvent(new MessageEvent('message', { data }))
  }
}

/** A backend that knows `stored`; `reads` are its requests. */
function backend(stored: () => MarketCandle[]) {
  const reads: string[] = []
  const answer = (candles: MarketCandle[]) =>
    Promise.resolve({ symbol: candles[0]?.symbol ?? 'BTCUSDT', interval: '1m', candles } as const)
  const reader: RelayKlineReader = {
    latest: (_exchange, _interval, limit) => {
      reads.push(`latest ${limit}`)
      return answer(stored().slice(-limit))
    },
    history: (_exchange, _interval, before) => {
      reads.push(`history ${(before - T0 / 1000) / 60}`)
      return answer(stored().filter((item) => item.time < before).slice(-1_000))
    },
  }
  return { reader, reads }
}

function setup(reader: RelayKlineReader, exchange: MarketExchange = 'binance') {
  const sockets: FakeSocket[] = []
  const chart: MarketCandle[] = []
  const states: string[] = []
  const client = createRelayKlineStream({
    channel: CHANNEL, url: 'ws://test', exchange, interval: '1m', reader,
    onMessage: (message) => {
      if (message.type === 'event') applyLiveCandle(chart, message.payload as MarketCandle)
    },
    onStateChange: (state) => states.push(state),
    createSocket: () => {
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket as unknown as WebSocket
    },
  })
  /** What the chart shows: `minute:close`. */
  const shown = () => chart.map((item) => `${(item.time - T0 / 1000) / 60}:${item.close}`)
  return { client, sockets, states, shown }
}

const flush = () => new Promise<void>((resolve) => setImmediate(resolve))

describe('createRelayKlineStream', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'], now: T0 }))
  afterEach(() => mock.timers.reset())

  for (const exchange of ['binance', 'hyperliquid'] as const) {
    it(`${exchange}: fills the candles missed while disconnected, each once`, async () => {
      const at = (minute: number, close: number, closed = true) => candle(minute, close, closed, exchange)
      const { reader, reads } = backend(() => [at(-1, 1), at(0, 5), at(1, 6), at(2, 7), at(3, 8, false)])
      const { client, sockets, states, shown } = setup(reader, exchange)
      client.connect()
      sockets[0].open()
      sockets[0].receive(at(0, 2, false))
      assert.deepEqual(reads, [])
      sockets[0].drop()
      mock.timers.tick(1_000)
      mock.timers.setTime(T0 + 3 * MINUTE + 10_000)
      sockets[1].open()
      // Live candles that arrive during the read wait, also one that the read brings too.
      sockets[1].receive(at(3, 9, false))
      assert.deepEqual(shown(), ['0:2'])
      await flush()
      assert.deepEqual(shown(), ['0:5', '1:6', '2:7', '3:9'])
      assert.equal(states.at(-1), 'open')
      client.disconnect()
    })
  }

  it('reads nothing while candles close and follow each other', async () => {
    const { client, sockets, shown } = setup(backend(() => assert.fail('unexpected read')).reader)
    client.connect()
    sockets[0].open()
    for (const item of [candle(0, 2, false), candle(0, 3), candle(1, 4, false), candle(1, 5), candle(2, 6, false)]) {
      sockets[0].receive(item)
    }
    await flush()
    assert.equal(sockets.length, 1)
    assert.deepEqual(shown(), ['0:3', '1:5', '2:6'])
    client.disconnect()
  })

  for (const [name, before, after] of [
    ['leaves candles out', candle(0, 2), candle(3, 9, false)],
    ['never closes a candle', candle(0, 2, false), candle(1, 9, false)],
  ] as const) {
    it(`connects again when the backend ${name}`, async () => {
      const stored = [candle(0, 5), candle(1, 6), candle(2, 7), candle(3, 8)]
      const { reader } = backend(() => [...stored.filter((item) => item.time < after.time), after])
      const { client, sockets, shown } = setup(reader)
      client.connect()
      sockets[0].open()
      sockets[0].receive(before)
      mock.timers.setTime(after.time * 1000 + 5_000)
      sockets[0].receive(after)
      await flush()
      assert.deepEqual(shown(), ['0:2'])
      mock.timers.tick(1_000)
      sockets[1].open()
      sockets[1].receive(after)
      await flush()
      const filled = stored.filter((item) => item.time < after.time)
      assert.deepEqual(shown(), [...filled, after].map((item) => `${(item.time - T0 / 1000) / 60}:${item.close}`))
      sockets[1].receive(after)
      assert.equal(sockets.length, 2)
      client.disconnect()
    })
  }

  /** A backend that loses the exchange from second `from` to `to`; a full candle has the value 60. */
  async function simulate(from: number, to: number, clockAheadMs = 0, openedAt = 0) {
    let second = openedAt
    const at = (minute: number) => candle(minute, Math.min(60, second - minute * 60 + 1), second >= minute * 60 + 59)
    const { reader } = backend(() => Array.from({ length: Math.floor(second / 60) + 3 }, (_, index) => at(index - 2)))
    mock.timers.setTime(T0 + openedAt * 1000 + clockAheadMs)
    const { client, sockets, shown } = setup(reader)
    client.connect()
    const opened = new Set<FakeSocket>()
    for (; second < to + 200; second += 1) {
      const socket = sockets.at(-1)!
      if (!opened.has(socket)) {
        opened.add(socket)
        socket.open()
      }
      if (second < from || second >= to) socket.receive(at(Math.floor(second / 60)))
      await flush()
      mock.timers.tick(1_000)
      await flush()
    }
    client.disconnect()
    return { shown: shown(), connections: sockets.length, newest: Math.floor((second - 1) / 60) }
  }

  for (const clockAheadMs of [0, 10 * MINUTE, -10 * MINUTE]) {
    it(`leaves no hole or unfinished candle, however long the exchange is silent (clock ${clockAheadMs / MINUTE} min)`, async () => {
      for (const from of [20, 59, 130]) {
        for (const length of [1, 10, 31, 45, 50, 61, 95, 170, 585]) {
          const { shown, connections, newest } = await simulate(from, from + length, clockAheadMs)
          const closed = shown.slice(0, -1).filter((item) => !item.startsWith('-'))
          assert.deepEqual(closed, Array.from({ length: newest }, (_, minute) => `${minute}:60`), `${from} s + ${length} s`)
          assert.ok(connections <= 3 + length / 30, `${connections} connections for ${length} s`)
        }
      }
    })
  }

  it('reads the end of the candle that was open when the page connected', async () => {
    const { shown } = await simulate(0, 65, 0, 50)
    assert.deepEqual(shown.slice(-5, -1), ['0:60', '1:60', '2:60', '3:60'])
  })

  it('keeps trying while the backend is down, longer than five attempts', async () => {
    const { client, sockets, states } = setup(backend(() => []).reader)
    client.connect()
    for (let attempt = 0; attempt < 12; attempt += 1) {
      sockets.at(-1)!.drop()
      mock.timers.tick(30_000)
    }
    assert.equal(sockets.length, 13)
    assert.equal(states.at(-1), 'reconnecting')
    client.disconnect()
    mock.timers.tick(MINUTE)
    assert.equal(sockets.length, 13)
  })

  it('tries again instead of leaving a hole when the read fails', async () => {
    const { reader } = backend(() => [])
    const { client, sockets, shown } = setup({ ...reader, latest: () => Promise.reject(new Error('down')) })
    client.connect()
    sockets[0].drop()
    mock.timers.tick(1_000)
    sockets[1].open()
    sockets[1].receive(candle(3))
    await flush()
    assert.deepEqual(shown(), [])
    mock.timers.tick(2_000)
    assert.equal(sockets.length, 3)
    client.disconnect()
  })

  it('ignores other channels and unreadable messages', () => {
    const { client, sockets, shown } = setup(backend(() => []).reader)
    client.connect()
    sockets[0].open()
    sockets[0].receive(candle(0), 'other')
    sockets[0].dispatchEvent(new MessageEvent('message', { data: '{' }))
    assert.deepEqual(shown(), [])
    client.disconnect()
  })
})

describe('readMissedRelayCandles', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'], now: T0 }))
  afterEach(() => mock.timers.reset())

  it('reads older pages after a long interruption', async () => {
    mock.timers.setTime(T0 + 2_500 * MINUTE)
    const { reader, reads } = backend(() => Array.from({ length: 2_601 }, (_, index) => candle(index - 100)))
    const missed = await readMissedRelayCandles('binance', '1m', T0, reader)
    assert.deepEqual(missed.map((item) => item.time), Array.from({ length: 2_501 }, (_, index) => T0 / 1000 + index * 60))
    assert.deepEqual(reads, ['latest 1000', 'history 1501', 'history 501'])
  })

  it('stops where the exchange has nothing older', async () => {
    mock.timers.setTime(T0 + 2_500 * MINUTE)
    const { reader } = backend(() => Array.from({ length: 1_200 }, (_, index) => candle(index + 1_301)))
    assert.equal((await readMissedRelayCandles('hyperliquid', '1m', T0, reader)).length, 1_200)
  })

  it('reads again when the answer is older than the newest candle', async () => {
    mock.timers.setTime(T0 + MINUTE + 1_000)
    const answers = [[candle(0, 2, false)], [candle(0, 5), candle(1, 6, false)]]
    const { reader, reads } = backend(() => answers.shift()!)
    const missed = readMissedRelayCandles('binance', '1m', T0, reader)
    await flush()
    mock.timers.tick(STALE_ANSWER_WAIT_MS)
    assert.deepEqual((await missed).map((item) => item.close), [5, 6])
    assert.equal(reads.length, 2)
  })

  it('stops waiting when the chart is closed', async () => {
    mock.timers.setTime(T0 + MINUTE + 1_000)
    const abort = new AbortController()
    const { reader, reads } = backend(() => [candle(0, 2, false)])
    const missed = readMissedRelayCandles('binance', '1m', T0, reader, abort.signal)
    await flush()
    abort.abort()
    await assert.rejects(missed)
    assert.equal(reads.length, 1)
  })
})
