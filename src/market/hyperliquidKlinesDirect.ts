/**
 * Hyperliquid BTC candles read straight from the browser.
 *
 * Mirrors `backend/app/market/hyperliquid_btc.py`, including its availability
 * metadata: only the most recent 5000 candles per interval exist, and the panel
 * shows that limit instead of filling the gap from another exchange.
 */
import { candleIntervalDurationSeconds } from './candleIntervalDuration.ts'
import {
  invalidMarketResponse,
  readMarketNumber,
  requestMarketRows,
  type DirectMarketDeps,
} from './directMarketRequest.ts'
import type { VwapContextLevel } from './indicators.ts'
import {
  HYPERLIQUID_HISTORY_LIMIT_CANDLES,
  marketHistoryAvailableFromSeconds,
} from './marketExchange.ts'
import type { CandleInterval, MarketCandle, MarketKlinesResponse } from './types.ts'
import { contextFetchStartMs, HISTORY_BATCH_BARS } from './vwapContextWindow.ts'

export const HYPERLIQUID_INFO_URL = 'https://api.hyperliquid.xyz/info'
const EXCHANGE = 'Hyperliquid'

export function parseHyperliquidKline(
  item: unknown,
  interval: CandleInterval,
  nowMs: number,
): MarketCandle {
  const record = (item ?? {}) as Record<string, unknown>
  if (record.s !== 'BTC' || record.i !== interval) throw invalidMarketResponse(EXCHANGE)
  const read = (key: string) => readMarketNumber(EXCHANGE, record[key])
  return {
    symbol: 'BTC',
    interval,
    time: Math.floor(read('t') / 1000),
    open: read('o'),
    high: read('h'),
    low: read('l'),
    close: read('c'),
    volume: read('v'),
    // `T` is the last millisecond that still belongs to the candle.
    closed: nowMs > read('T'),
  }
}

function availableFromSeconds(interval: CandleInterval, nowMs: number): number {
  return Math.floor(marketHistoryAvailableFromSeconds('hyperliquid', interval, nowMs / 1000) ?? 0)
}

/**
 * Every candle whose open time is inside `[startMs, endMs]`, oldest first.
 *
 * One request is enough: the window is clamped to the 5000-candle horizon, and
 * a snapshot returns up to 5000 candles.
 */
export async function fetchHyperliquidKlinesRange(
  interval: CandleInterval,
  startMs: number,
  endMs: number,
  deps: DirectMarketDeps = {},
): Promise<MarketCandle[]> {
  const nowMs = (deps.now ?? Date.now)()
  const from = Math.max(startMs, availableFromSeconds(interval, nowMs) * 1000)
  if (from > endMs) return []
  const items = await requestMarketRows(
    EXCHANGE,
    HYPERLIQUID_INFO_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'candleSnapshot',
        req: { coin: 'BTC', interval, startTime: from, endTime: endMs },
      }),
    },
    deps,
  )
  const byTime = new Map<number, MarketCandle>()
  for (const item of items) {
    const candle = parseHyperliquidKline(item, interval, nowMs)
    // The snapshot also returns the candle that was already open at `from`.
    if (candle.time * 1000 >= from && candle.time * 1000 <= endMs) byTime.set(candle.time, candle)
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

function toResponse(
  interval: CandleInterval,
  candles: MarketCandle[],
  nowMs: number,
  historyUnavailable = false,
): MarketKlinesResponse {
  return {
    exchange: 'hyperliquid',
    symbol: 'BTC',
    interval,
    candles,
    history_limit: HYPERLIQUID_HISTORY_LIMIT_CANDLES,
    available_from: availableFromSeconds(interval, nowMs),
    history_unavailable: historyUnavailable,
  }
}

export async function fetchHyperliquidKlinesLatest(
  interval: CandleInterval,
  limit: number,
  deps: DirectMarketDeps = {},
): Promise<MarketKlinesResponse> {
  const nowMs = (deps.now ?? Date.now)()
  const startMs = nowMs - limit * candleIntervalDurationSeconds(interval) * 1000
  return toResponse(interval, await fetchHyperliquidKlinesRange(interval, startMs, nowMs, deps), nowMs)
}

export async function fetchHyperliquidKlinesContext(
  level: VwapContextLevel,
  interval: CandleInterval,
  deps: DirectMarketDeps = {},
): Promise<MarketKlinesResponse> {
  const nowMs = (deps.now ?? Date.now)()
  const startMs = contextFetchStartMs(level, interval, nowMs)
  return toResponse(interval, await fetchHyperliquidKlinesRange(interval, startMs, nowMs, deps), nowMs)
}

export async function fetchHyperliquidKlinesHistory(
  interval: CandleInterval,
  beforeEpochSeconds: number,
  deps: DirectMarketDeps = {},
): Promise<MarketKlinesResponse> {
  const nowMs = (deps.now ?? Date.now)()
  const beforeMs = beforeEpochSeconds * 1000
  const startMs = beforeMs - HISTORY_BATCH_BARS * candleIntervalDurationSeconds(interval) * 1000
  const reachesHorizon = startMs < availableFromSeconds(interval, nowMs) * 1000
  const candles = await fetchHyperliquidKlinesRange(interval, startMs, beforeMs - 1, deps)
  return toResponse(interval, candles, nowMs, reachesHorizon)
}
