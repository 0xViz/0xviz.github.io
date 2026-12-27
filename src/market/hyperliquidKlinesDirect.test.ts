import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  fetchHyperliquidKlinesContext,
  fetchHyperliquidKlinesHistory,
  fetchHyperliquidKlinesRange,
} from './hyperliquidKlinesDirect.ts'

const MINUTE = 60_000
const NOW = Date.UTC(2026, 11, 27, 10, 0, 30)
const HORIZON = NOW - 5000 * MINUTE

/** Fake exchange: like the real one, includes the candle already open at startTime. */
function fakeHyperliquid() {
  const requests: { startTime: number; endTime: number }[] = []
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    const { req } = JSON.parse(String(init.body))
    requests.push(req)
    const items = []
    for (let t = Math.floor(req.startTime / MINUTE) * MINUTE; t <= req.endTime; t += MINUTE) {
      items.push({ t, T: t + MINUTE - 1, s: 'BTC', i: '1m', o: '1', h: '3', l: '1', c: '2', v: '4', n: 1 })
    }
    return new Response(JSON.stringify(items.slice(-5000)))
  }) as typeof fetch
  return { requests, deps: { fetchImpl, now: () => NOW } }
}

describe('Hyperliquid direct candles', () => {
  it('returns only candles that open inside the window, without gaps', async () => {
    const { deps } = fakeHyperliquid()
    const candles = await fetchHyperliquidKlinesRange('1m', NOW - 10 * MINUTE, NOW, deps)
    assert.equal(candles.length, 10)
    assert.equal(candles[0].time * 1000, Math.ceil((NOW - 10 * MINUTE) / MINUTE) * MINUTE)
    assert.equal(candles.at(-1)?.closed, false)
    assert.equal(candles.at(-2)?.closed, true)
  })

  it('clamps a long context to the 5000-candle horizon and reports it', async () => {
    const { deps, requests } = fakeHyperliquid()
    const response = await fetchHyperliquidKlinesContext('weekly', '1m', deps)
    assert.equal(requests.length, 1)
    assert.equal(requests[0].startTime, HORIZON)
    assert.equal(response.candles.length, 5000)
    assert.equal(response.available_from, HORIZON / 1000)
    assert.equal(response.history_limit, 5000)
    assert.deepEqual([response.exchange, response.symbol], ['hyperliquid', 'BTC'])
  })

  it('pages 500 bars strictly before the cursor', async () => {
    const { deps } = fakeHyperliquid()
    const before = Math.floor(NOW / MINUTE) * 60 - 1000 * 60
    const page = await fetchHyperliquidKlinesHistory('1m', before, deps)
    assert.equal(page.candles.length, 500)
    assert.equal(page.candles.at(-1)?.time, before - 60)
    assert.equal(page.history_unavailable, false)
  })

  it('flags the page that crosses the horizon and never requests beyond it', async () => {
    const { deps, requests } = fakeHyperliquid()
    const crossing = await fetchHyperliquidKlinesHistory('1m', HORIZON / 1000 + 100 * 60, deps)
    assert.equal(crossing.history_unavailable, true)
    assert.equal(crossing.candles.length, 100)
    const beyond = await fetchHyperliquidKlinesHistory('1m', HORIZON / 1000, deps)
    assert.deepEqual([beyond.candles, beyond.history_unavailable], [[], true])
    assert.equal(requests.length, 1)
  })

  it('names Hyperliquid in failures and rejects candles of another market', async () => {
    const run = (body: string, status = 200) =>
      fetchHyperliquidKlinesRange('1m', NOW - MINUTE, NOW, {
        fetchImpl: (async () => new Response(body, { status })) as unknown as typeof fetch,
        now: () => NOW,
      })
    await assert.rejects(run('{}', 429), /Hyperliquid rate limit/)
    await assert.rejects(run('null'), /Hyperliquid .* invalid/)
    await assert.rejects(run('[{"s":"ETH","i":"1m"}]'), /invalid/)
    await assert.rejects(run('[null]'), /invalid/)
  })
})
