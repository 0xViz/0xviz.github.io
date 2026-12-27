import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fetchFixedRangeVolumeProfileKlines } from '../api/fixedRangeVolumeProfileClient.ts'
import {
  fetchVolumeProfileKlinesDirect,
  selectVolumeProfileSourceInterval,
} from './volumeProfileKlinesDirect.ts'

const NOW = Date.UTC(2026, 11, 27, 10, 0, 30)
const DAY = 86_400
const END = Date.UTC(2026, 11, 27, 10) / 1000

/** One candle per 3 minutes, in Hyperliquid's shape. */
const hyperliquid3m = (async (_url: string, init: RequestInit) => {
  const { req } = JSON.parse(String(init.body))
  assert.equal(req.interval, '3m')
  const items = []
  for (let t = Math.ceil(req.startTime / 180_000) * 180_000; t <= req.endTime; t += 180_000) {
    items.push({ t, T: t + 179_999, s: 'BTC', i: '3m', o: '2', h: '3', l: '1', c: '2', v: '4' })
  }
  return new Response(JSON.stringify(items))
}) as typeof fetch

describe('volume profile source candles', () => {
  it('picks the finest interval that stays within 5000 candles', () => {
    const pick = (seconds: number) => selectVolumeProfileSourceInterval(END - seconds, END)
    assert.equal(pick(5000 * 60), '1m')
    assert.equal(pick(5000 * 60 + 1), '3m')
    assert.equal(pick(30 * DAY), '15m')
    assert.equal(pick(5000 * DAY), '1d')
    assert.throws(() => pick(5001 * DAY), /too large/)
  })

  it('serves a 3m Hyperliquid range that the strict response parser accepts', async () => {
    const response = await fetchFixedRangeVolumeProfileKlines({
      startTime: END - 5 * DAY,
      endTime: END,
      exchange: 'hyperliquid',
      fetchImpl: hyperliquid3m,
      source: 'direct',
    })
    assert.equal(response.source_interval, '3m')
    assert.ok(response.candles.every((candle) => candle.time >= END - 5 * DAY && candle.time < END))
  })

  it('reports a range that starts before the Hyperliquid horizon', async () => {
    const start = END - 5000 * 60
    const deps = { fetchImpl: (async () => new Response('[]')) as unknown as typeof fetch }
    const inside = await fetchVolumeProfileKlinesDirect('hyperliquid', start + 120, END, {
      ...deps,
      now: () => NOW,
    })
    assert.equal(inside.history_unavailable, false)
    const outside = await fetchVolumeProfileKlinesDirect('hyperliquid', start, END, {
      ...deps,
      now: () => NOW,
    })
    assert.equal(outside.history_unavailable, true)
    const binance = await fetchVolumeProfileKlinesDirect('binance', start, END, deps)
    assert.deepEqual([binance.history_unavailable, binance.available_from], [false, null])
  })
})
