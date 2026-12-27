import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { AggregatedLiquidationEvent } from './aggregatedLiquidations.ts'
import { createLiquidationBucketsFeed } from './liquidationBucketsFeed.ts'
import { parseBinanceForceOrder } from './liquidationsDirect.ts'

const HOUR = 3_600_000
const T0 = Date.UTC(2026, 11, 27, 10, 0, 0)

function event(tradeTime: number, notional = 100, id = `e${tradeTime}`): AggregatedLiquidationEvent {
  return {
    id, exchange: 'binance', symbol: 'BTCUSDT', side: 'long',
    price: notional, quantity: 1, notional, time: tradeTime, tradeTime,
  }
}

describe('parseBinanceForceOrder', () => {
  const order = { s: 'BTCUSDT', S: 'SELL', ap: '49921.20', z: '0.003', T: 1798373015058 }
  const frame = (o: object, e = 'forceOrder') => JSON.stringify({ e, E: 1798373016063, o })

  it('builds the same event and id as the recorder', () => {
    const parsed = parseBinanceForceOrder(frame(order))
    assert.equal(parsed?.id, 'binance|BTCUSDT|SELL|1798373016063|1798373015058|0.003|49921.20')
    assert.equal(parsed?.side, 'long')
    assert.equal(parsed?.tradeTime, 1798373015058)
    assert.ok(Math.abs((parsed?.notional ?? 0) - 149.7636) < 1e-9)
    assert.equal(parseBinanceForceOrder(frame({ ...order, S: 'BUY' }))?.side, 'short')
  })

  it('ignores heartbeat replies, other symbols and malformed frames', () => {
    for (const data of [
      '{"result":["btcusdt@forceOrder"],"id":1}', 'null', '{', frame(order, 'kline'),
      frame({ ...order, s: 'ETHUSDT' }), frame({ ...order, S: 'X' }), frame({ ...order, z: '0' }),
    ]) assert.equal(parseBinanceForceOrder(data), null)
  })
})

describe('createLiquidationBucketsFeed', () => {
  const window = { interval: '1h' as const, from: T0 - 2 * HOUR, to: T0 + HOUR }

  /** A server that stores `stored` and answers like the real routes. */
  function setup(stored: AggregatedLiquidationEvent[], pageSize = 2) {
    const calls = { buckets: 0, pages: 0, subscribed: 0 }
    let fail = false
    let handlers: { onOpenChange: (o: boolean) => void; onEvent: (e: AggregatedLiquidationEvent) => void }
    const feed = createLiquidationBucketsFeed({
      subscribe: (next) => {
        handlers = next
        calls.subscribed += 1
        return () => { calls.subscribed -= 1 }
      },
      fetchNewestPage: async () => {
        calls.pages += 1
        if (fail) throw new Error('down')
        const newest = [...stored].sort((a, b) => b.tradeTime - a.tradeTime)
        const events = newest.slice(0, pageSize)
        return {
          exchange: 'binance', symbol: 'BTCUSDT', events, hasMore: newest.length > pageSize,
          nextBefore: events.at(-1)?.tradeTime ?? null, nextBeforeId: null,
        }
      },
      fetchBuckets: async ({ interval, from, to }) => {
        calls.buckets += 1
        const totals = new Map<number, number>()
        for (const e of stored) {
          if (e.tradeTime < from || e.tradeTime >= to) continue
          const time = Math.floor(e.tradeTime / HOUR) * 3600
          totals.set(time, (totals.get(time) ?? 0) + e.notional)
        }
        return {
          exchange: 'binance', symbol: 'BTCUSDT', interval, truncated: false,
          buckets: [...totals].map(([time, long]) => ({ time, long, short: 0 })),
        }
      },
    })
    const total = async (to = window.to) =>
      (await feed.read({ ...window, to })).buckets.reduce((sum, b) => sum + b.long, 0)
    return {
      feed, calls, total,
      open: (o: boolean) => handlers.onOpenChange(o),
      emit: (e: AggregatedLiquidationEvent) => handlers.onEvent(e),
      setFail: (f: boolean) => { fail = f },
    }
  }

  const history = [T0 - HOUR, T0 + 1, T0 + 2, T0 + 2, T0 + 3].map((t, i) => event(t, 100, `h${i}`))

  it('counts stored and live events exactly once, also when the cut splits a bucket', async () => {
    const t = setup(history)
    t.feed.retain()
    t.open(true)
    assert.equal(await t.total(), 500)
    t.emit(history[4])
    t.emit(event(T0 + 9))
    assert.equal(await t.total(), 600)
    assert.deepEqual((await t.feed.read(window)).buckets, [
      { time: (T0 - HOUR) / 1000, long: 100, short: 0 },
      { time: T0 / 1000, long: 500, short: 0 },
    ])
    assert.deepEqual([t.calls.pages, t.calls.buckets], [1, 1])
  })

  it('keeps live events of a new candle without re-reading history', async () => {
    const t = setup(history)
    t.feed.retain()
    t.open(true)
    await t.total()
    t.emit(event(T0 + HOUR + 5))
    assert.equal(await t.total(), 500)
    assert.equal(await t.total(window.to + HOUR), 600)
    assert.equal(t.calls.pages, 1)
  })

  it('reads the server while the socket is down and again after a reconnect', async () => {
    const stored = [...history]
    const t = setup(stored)
    t.feed.retain()
    assert.equal(await t.total(), 500)
    stored.push(event(T0 + 20))
    assert.equal(await t.total(), 600)
    t.open(true)
    assert.equal(await t.total(), 600)
    t.open(false)
    stored.push(event(T0 + 30), event(T0 + 31), event(T0 + 32))
    t.open(true)
    assert.equal(await t.total(), 900)
  })

  it('falls back to live events when history fails, and recovers', async () => {
    const t = setup(history)
    t.feed.retain()
    t.setFail(true)
    await assert.rejects(t.feed.read(window), /down/)
    t.open(true)
    t.emit(event(T0 + 50))
    const read = await t.feed.read(window)
    assert.match(String(read.historyError), /down/)
    assert.deepEqual(read.buckets, [{ time: T0 / 1000, long: 100, short: 0 }])
    t.setFail(false)
    assert.equal(await t.total(), 600)
    assert.equal((await t.feed.read(window)).historyError, undefined)
  })

  it('shares one stream and one in-flight read between panels', async () => {
    const t = setup(history)
    const releases = [t.feed.retain(), t.feed.retain()]
    t.open(true)
    await Promise.all([t.total(), t.total()])
    assert.deepEqual(t.calls, { buckets: 1, pages: 1, subscribed: 1 })
    releases[0]()
    releases[0]()
    assert.equal(t.calls.subscribed, 1)
    releases[1]()
    assert.equal(t.calls.subscribed, 0)
  })

  it('stays exact when the live buffer is trimmed', async () => {
    const stored = [...history]
    const t = setup(stored, 200)
    t.feed.retain()
    t.open(true)
    await t.total()
    for (let i = 0; i < 6_000; i += 1) {
      const next = event(T0 + 100 + i)
      stored.push(next)
      t.emit(next)
    }
    assert.equal(await t.total(), 500 + 600_000)
  })
})
