import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  BINANCE_KLINES_PAGE_LIMIT,
  fetchBinanceKlinesContext,
  fetchBinanceKlinesHistory,
  fetchBinanceKlinesRange,
} from './binanceKlinesDirect.ts'
import { vwapContextStartMs } from './vwapContextWindow.ts'

const MINUTE = 60_000
const NOW = Date.UTC(2026, 11, 27, 10, 0, 30)

function row(openMs: number): unknown[] {
  return [openMs, '100.0', '110.0', '90.0', '105.0', '1.5', openMs + MINUTE - 1, '0', 1, '0', '0', '0']
}

/** Fake exchange: one candle per minute, honouring startTime/endTime/limit. */
function fakeBinance(firstOpenMs = 0) {
  const urls: URL[] = []
  const fetchImpl = (async (input: string) => {
    const url = new URL(input)
    urls.push(url)
    const start = Math.max(Number(url.searchParams.get('startTime')), firstOpenMs)
    const end = Number(url.searchParams.get('endTime'))
    const limit = Number(url.searchParams.get('limit'))
    const rows: unknown[] = []
    for (let t = Math.ceil(start / MINUTE) * MINUTE; t <= end && rows.length < limit; t += MINUTE) {
      rows.push(row(t))
    }
    return new Response(JSON.stringify(rows))
  }) as typeof fetch
  return { fetchImpl, urls }
}

const respond = (body: string, status = 200) =>
  (async () => new Response(body, { status })) as unknown as typeof fetch

describe('fetchBinanceKlinesRange', () => {
  it('pages through a long window without gaps or duplicates', async () => {
    const { fetchImpl, urls } = fakeBinance()
    const start = NOW - 2500 * MINUTE
    const candles = await fetchBinanceKlinesRange('1m', start, NOW, { fetchImpl, now: () => NOW })
    assert.equal(urls.length, 3)
    assert.equal(candles.length, 2500)
    for (let i = 1; i < candles.length; i += 1) {
      assert.equal(candles[i].time - candles[i - 1].time, 60)
    }
    assert.equal(candles.at(-1)?.closed, false)
    assert.equal(candles.at(-2)?.closed, true)
  })

  it('fails instead of returning a truncated window', async () => {
    const { fetchImpl } = fakeBinance()
    await assert.rejects(
      fetchBinanceKlinesRange('1m', NOW - 40 * BINANCE_KLINES_PAGE_LIMIT * MINUTE, NOW, { fetchImpl }),
      /invalid/,
    )
  })

  it('explains rate limits, blocked regions, network failures and bad payloads', async () => {
    const run = (fetchImpl: typeof fetch) => fetchBinanceKlinesRange('1m', 0, 1, { fetchImpl })
    await assert.rejects(run(respond('{}', 429)), /rate limit/)
    await assert.rejects(run(respond('{}', 451)), /location/)
    await assert.rejects(run(respond('{}', 500)), /HTTP 500/)
    await assert.rejects(run(respond('<html>')), /invalid/)
    await assert.rejects(run(respond('[[1,"x","1","1","1","1",2]]')), /invalid/)
    await assert.rejects(
      run((async () => { throw new TypeError('Failed to fetch') }) as typeof fetch),
      (error: Error) => !(error instanceof TypeError) && /could not be reached/.test(error.message),
    )
  })

  it('surfaces a caller abort as an abort, not as a market error', async () => {
    const signal = AbortSignal.abort()
    const fetchImpl = (async () => { throw signal.reason }) as typeof fetch
    await assert.rejects(fetchBinanceKlinesRange('1m', 0, 1, { fetchImpl, signal }), {
      name: 'AbortError',
    })
  })
})

describe('history and context windows', () => {
  it('returns 500 bars strictly before the cursor', async () => {
    const { fetchImpl } = fakeBinance()
    const before = Date.UTC(2026, 11, 27) / 1000
    const { candles, symbol, exchange } = await fetchBinanceKlinesHistory('1m', before, { fetchImpl })
    assert.equal(candles.length, 500)
    assert.equal(candles.at(-1)?.time, before - 60)
    assert.deepEqual([exchange, symbol], ['binance', 'BTCUSDT'])
  })

  it('returns an empty page before the listing date', async () => {
    const { fetchImpl } = fakeBinance(NOW)
    const { candles } = await fetchBinanceKlinesHistory('1m', NOW / 1000 - 86_400, { fetchImpl })
    assert.deepEqual(candles, [])
  })

  it('starts at the previous UTC calendar period', () => {
    const start = (level: Parameters<typeof vwapContextStartMs>[0], now = NOW) =>
      new Date(vwapContextStartMs(level, now)).toISOString().slice(0, 10)
    assert.equal(start('daily'), '2026-12-26')
    // 2026-12-27 is a Sunday, the last day of the week starting Monday 12-21.
    assert.equal(start('weekly'), '2026-12-14')
    assert.equal(start('monthly'), '2026-11-01')
    assert.equal(start('quarterly'), '2026-07-01')
    assert.equal(start('yearly'), '2025-01-01')
    const january = Date.UTC(2026, 0, 5)
    assert.equal(start('weekly', january), '2025-12-29')
    assert.equal(start('monthly', january), '2025-12-01')
    assert.equal(start('quarterly', january), '2025-10-01')
  })

  it('loads at least 750 bars even when the calendar window is shorter', async () => {
    const { fetchImpl } = fakeBinance()
    const justAfterMidnight = Date.UTC(2026, 11, 27, 0, 0, 30)
    const daily = await fetchBinanceKlinesContext('daily', '1m', { fetchImpl, now: () => justAfterMidnight })
    assert.equal(daily.candles[0].time, Date.UTC(2026, 11, 26) / 1000)
    let hourlyStart = 0
    const hourly = (async (input: string) => {
      hourlyStart = Number(new URL(input).searchParams.get('startTime'))
      return new Response('[]')
    }) as typeof fetch
    await fetchBinanceKlinesContext('daily', '1h', { fetchImpl: hourly, now: () => NOW })
    assert.equal(hourlyStart, NOW - 750 * 60 * MINUTE)
  })
})
