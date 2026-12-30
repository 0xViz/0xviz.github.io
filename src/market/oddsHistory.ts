/** Price of Up since the start of a round, read by the browser from the exchange. */
import { HYPERLIQUID_INFO_URL } from './hyperliquidKlinesDirect.ts'
import type { Btc15mMarketId } from './btc15mMarkets.ts'
import { ROUND_SECONDS } from '../lib/polymarketRound.ts'
import type { TrendPoint } from '../lib/statTrend.ts'

const TIMEOUT_MS = 10_000
const MINUTE = 60

async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`)
  return response.json()
}

/** Points in cents that belong to the round and are not in the future, oldest first. */
function inRound(points: TrendPoint[], start: number, now: number): TrendPoint[] {
  return points
    .filter(({ time, value }) => time >= start && time <= now && value >= 0 && value <= 100)
    .sort((a, b) => a.time - b.time)
}

type PolymarketHistory = { data?: { timestamp?: unknown; price?: unknown }[] }

export function parsePolymarketHistory(response: unknown, start: number, now: number): TrendPoint[] {
  const points = (response as PolymarketHistory | null)?.data ?? []
  return inRound(
    points.map(({ timestamp, price }) => ({
      time: Number(timestamp),
      value: Number(price ?? NaN) * 100,
    })),
    start,
    now,
  )
}

type Candle = { t?: unknown; o?: unknown; c?: unknown }

/** One-minute candles of Hyperliquid and Lighter, which use the same short names. */
export function parseOddsCandles(candles: unknown, start: number, now: number): TrendPoint[] {
  const points = (Array.isArray(candles) ? (candles as Candle[]) : []).flatMap(({ t, o, c }, i) => {
    const time = Number(t) / 1000
    const close = { time: time + MINUTE, value: Number(c ?? NaN) * 100 }
    return i === 0 ? [{ time, value: Number(o ?? NaN) * 100 }, close] : [close]
  })
  return inRound(points, start, now)
}

/** `source` is the token of Up on Polymarket and the market id everywhere else. */
export async function fetchOddsHistory(
  market: Btc15mMarketId,
  source: string,
  start: number,
): Promise<TrendPoint[]> {
  const now = Date.now() / 1000
  if (market === 'polymarket') {
    const query = new URLSearchParams({
      token_id: source,
      start: String(start),
      end: String(start + ROUND_SECONDS),
      bucket_seconds: String(MINUTE),
    })
    const url = `https://data-api.polymarket.com/v2/prices-history?${query}`
    return parsePolymarketHistory(await getJson(url), start, now)
  }
  if (market === 'lighter') {
    const query = new URLSearchParams({
      market_id: source,
      resolution: '1m',
      start_timestamp: String(start * 1000),
      end_timestamp: String(Math.floor(now * 1000)),
      count_back: String(ROUND_SECONDS / MINUTE),
    })
    const url = `https://mainnet.zklighter.elliot.ai/api/v1/candles?${query}`
    return parseOddsCandles(((await getJson(url)) as { c?: unknown } | null)?.c, start, now)
  }
  const candles = await getJson(HYPERLIQUID_INFO_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'candleSnapshot',
      // The book of Yes; see `binaryMarkets.ts`.
      req: { coin: `#${source}0`, interval: '1m', startTime: start * 1000, endTime: Math.floor(now * 1000) },
    }),
  })
  return parseOddsCandles(candles, start, now)
}
