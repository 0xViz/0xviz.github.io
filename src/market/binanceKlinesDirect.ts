/**
 * Binance USD-M BTCUSDT candles read straight from the browser.
 *
 * Mirrors `backend/app/market/binance_usdm_btc.py` (same windows, page size and
 * response shape), so the chart cannot tell which one answered.
 */
import { candleIntervalDurationSeconds } from './candleIntervalDuration.ts'
import { requestBinanceRows, type BinanceRequestDeps } from './binanceRequest.ts'
import { invalidMarketResponse, readMarketNumber } from './directMarketRequest.ts'
import type { VwapContextLevel } from './indicators.ts'
import type { SourceCandle, SourceInterval } from './sourceInterval.ts'
import type { CandleInterval, MarketCandle, MarketKlinesResponse } from './types.ts'
import { contextFetchStartMs, HISTORY_BATCH_BARS } from './vwapContextWindow.ts'

export const BINANCE_KLINES_URL = 'https://fapi.binance.com/fapi/v1/klines'
export const BINANCE_KLINES_PAGE_LIMIT = 1000

const EXCHANGE = 'Binance'
const MAX_PAGES = 32

const readPrice = (value: unknown) => readMarketNumber(EXCHANGE, value)

export function parseBinanceRestKline<Interval extends SourceInterval>(
  row: unknown,
  interval: Interval,
  nowMs: number,
): SourceCandle<Interval> {
  if (!Array.isArray(row) || row.length < 7) throw invalidMarketResponse(EXCHANGE)
  return {
    symbol: 'BTCUSDT',
    interval,
    time: Math.floor(readPrice(row[0]) / 1000),
    open: readPrice(row[1]),
    high: readPrice(row[2]),
    low: readPrice(row[3]),
    close: readPrice(row[4]),
    volume: readPrice(row[5]),
    closed: nowMs >= readPrice(row[6]),
  }
}

/** What Binance counts for one page of `limit` candles. */
function klinesWeight(limit: number): number {
  if (limit < 100) return 1
  return limit < 500 ? 2 : 5
}

function requestRows(
  params: Record<string, string>,
  deps: BinanceRequestDeps,
): Promise<unknown[]> {
  const query = new URLSearchParams({ symbol: 'BTCUSDT', ...params })
  const cost = { weight: klinesWeight(Number(params.limit)), budget: 'candles' } as const
  return requestBinanceRows(`${BINANCE_KLINES_URL}?${query}`, cost, deps)
}

/** Every candle whose open time is inside `[startMs, endMs]`, oldest first. */
export async function fetchBinanceKlinesRange<Interval extends SourceInterval>(
  interval: Interval,
  startMs: number,
  endMs: number,
  deps: BinanceRequestDeps = {},
): Promise<SourceCandle<Interval>[]> {
  const nowMs = (deps.now ?? Date.now)()
  const byTime = new Map<number, SourceCandle<Interval>>()
  let cursor = Math.max(0, startMs)

  for (let page = 0; cursor <= endMs; page += 1) {
    // A partial window would leave a silent hole in the chart.
    if (page >= MAX_PAGES) throw invalidMarketResponse(EXCHANGE)
    const rows = await requestRows(
      {
        interval,
        startTime: String(cursor),
        endTime: String(endMs),
        limit: String(BINANCE_KLINES_PAGE_LIMIT),
      },
      deps,
    )
    let lastOpenMs = -1
    for (const row of rows) {
      const candle = parseBinanceRestKline(row, interval, nowMs)
      lastOpenMs = candle.time * 1000
      if (lastOpenMs >= startMs && lastOpenMs <= endMs) byTime.set(candle.time, candle)
    }
    if (rows.length < BINANCE_KLINES_PAGE_LIMIT) break
    if (lastOpenMs < cursor) throw invalidMarketResponse(EXCHANGE)
    cursor = lastOpenMs + 1
  }

  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

function toResponse(interval: CandleInterval, candles: MarketCandle[]): MarketKlinesResponse {
  return { exchange: 'binance', symbol: 'BTCUSDT', interval, candles }
}

export async function fetchBinanceKlinesLatest(
  interval: CandleInterval,
  limit: number,
  deps: BinanceRequestDeps = {},
): Promise<MarketKlinesResponse> {
  const nowMs = (deps.now ?? Date.now)()
  const safeLimit = Math.max(1, Math.min(limit, BINANCE_KLINES_PAGE_LIMIT))
  const rows = await requestRows({ interval, limit: String(safeLimit) }, deps)
  return toResponse(
    interval,
    rows.map((row) => parseBinanceRestKline(row, interval, nowMs)),
  )
}

export async function fetchBinanceKlinesContext(
  level: VwapContextLevel,
  interval: CandleInterval,
  deps: BinanceRequestDeps = {},
): Promise<MarketKlinesResponse> {
  const nowMs = (deps.now ?? Date.now)()
  const startMs = contextFetchStartMs(level, interval, nowMs)
  return toResponse(interval, await fetchBinanceKlinesRange(interval, startMs, nowMs, deps))
}

export async function fetchBinanceKlinesHistory(
  interval: CandleInterval,
  beforeEpochSeconds: number,
  deps: BinanceRequestDeps = {},
): Promise<MarketKlinesResponse> {
  const beforeMs = beforeEpochSeconds * 1000
  const startMs =
    beforeMs - HISTORY_BATCH_BARS * candleIntervalDurationSeconds(interval) * 1000
  return toResponse(
    interval,
    await fetchBinanceKlinesRange(interval, startMs, beforeMs - 1, deps),
  )
}
