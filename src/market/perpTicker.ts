/**
 * Live BTC perpetual price and 24h change, read by the browser from the exchange.
 *
 * Lighter exists here only: the chart's `MarketExchange` stays Binance and
 * Hyperliquid, because Lighter has no candle provider for it.
 */
import { fetchBinanceKlinesRange } from './binanceKlinesDirect.ts'
import {
  invalidMarketResponse,
  readMarketNumber,
  requestMarketRows,
  type DirectMarketDeps,
} from './directMarketRequest.ts'
import {
  DirectStreamClient,
  type DirectStreamHandlers,
  type DirectStreamSource,
} from './directStreamClient.ts'
import { fetchHyperliquidKlinesRange, HYPERLIQUID_WS_URL } from './hyperliquidKlinesDirect.ts'
import { LIGHTER_BTC_PERP_MARKET_ID } from './lighterAccount.ts'

export const TICKER_EXCHANGE_OPTIONS = [
  { value: 'binance', label: 'BN', name: 'Binance' },
  { value: 'lighter', label: 'LG', name: 'Lighter' },
  { value: 'hyperliquid', label: 'HL', name: 'Hyperliquid' },
] as const

export type TickerExchange = (typeof TICKER_EXCHANGE_OPTIONS)[number]['value']

export type PerpTicker = { price: number; changePercent: number }

export type PricePoint = { /** Epoch seconds. */ time: number; value: number }

export function isTickerExchange(value: unknown): value is TickerExchange {
  return TICKER_EXCHANGE_OPTIONS.some((option) => option.value === value)
}

export function tickerExchangeName(exchange: TickerExchange): string {
  return TICKER_EXCHANGE_OPTIONS.find((option) => option.value === exchange)!.name
}

const CHANNEL_SUFFIX = '.btc.ticker'

export function perpTickerChannel(exchange: TickerExchange): string {
  return `${exchange}${CHANNEL_SUFFIX}`
}

export function parsePerpTickerChannel(channel: string): TickerExchange | null {
  if (!channel.endsWith(CHANNEL_SUFFIX)) return null
  const exchange = channel.slice(0, -CHANNEL_SUFFIX.length)
  return isTickerExchange(exchange) ? exchange : null
}

function readNumber(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const parsed = value === '' ? NaN : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function toTicker(price: number | null, changePercent: number | null): PerpTicker | null {
  return price !== null && price > 0 && changePercent !== null ? { price, changePercent } : null
}

/** `null` for every message that is not a BTC price, such as a subscription reply. */
export function parsePerpTicker(exchange: TickerExchange, data: unknown): PerpTicker | null {
  let message: Record<string, unknown> | null
  try {
    message = JSON.parse(String(data))
  } catch {
    return null
  }
  if (!message || typeof message !== 'object') return null

  if (exchange === 'binance') {
    if (message.e !== '24hrTicker' || message.s !== 'BTCUSDT') return null
    return toTicker(readNumber(message.c), readNumber(message.P))
  }
  if (exchange === 'lighter') {
    const stats = message.market_stats as Record<string, unknown> | undefined
    if (stats?.market_id !== LIGHTER_BTC_PERP_MARKET_ID) return null
    return toTicker(readNumber(stats.last_trade_price), readNumber(stats.daily_price_change))
  }
  const update = message.data as { coin?: unknown; ctx?: Record<string, unknown> } | undefined
  if (message.channel !== 'activeAssetCtx' || update?.coin !== 'BTC') return null
  // This feed has no last trade; the mark price is what Hyperliquid itself shows.
  const price = readNumber(update.ctx?.markPx)
  const dayAgo = readNumber(update.ctx?.prevDayPx)
  return toTicker(price, price && dayAgo ? (price / dayAgo - 1) * 100 : null)
}

const CONNECTIONS: Record<
  TickerExchange,
  Pick<DirectStreamSource<PerpTicker>, 'url' | 'subscribeMessage'>
> = {
  binance: { url: 'wss://fstream.binance.com/market/ws/btcusdt@ticker' },
  lighter: {
    url: 'wss://mainnet.zklighter.elliot.ai/stream',
    subscribeMessage: JSON.stringify({
      type: 'subscribe',
      channel: `market_stats/${LIGHTER_BTC_PERP_MARKET_ID}`,
    }),
  },
  hyperliquid: {
    url: HYPERLIQUID_WS_URL,
    subscribeMessage: JSON.stringify({
      method: 'subscribe',
      subscription: { type: 'activeAssetCtx', coin: 'BTC' },
    }),
  },
}

export function createPerpTickerStream({
  exchange,
  ...options
}: DirectStreamHandlers & {
  channel: string
  exchange: TickerExchange
  createSocket?: (url: string) => WebSocket
}): DirectStreamClient<PerpTicker> {
  return new DirectStreamClient({
    ...options,
    source: { ...CONNECTIONS[exchange], parse: (data) => parsePerpTicker(exchange, data) },
  })
}

const LIGHTER_CANDLES_URL = 'https://mainnet.zklighter.elliot.ai/api/v1/candles'

async function fetchLighterMinuteCloses(
  startMs: number,
  endMs: number,
  { fetchImpl = fetch, ...deps }: DirectMarketDeps,
): Promise<PricePoint[]> {
  const query = new URLSearchParams({
    market_id: String(LIGHTER_BTC_PERP_MARKET_ID),
    resolution: '1m',
    start_timestamp: String(startMs),
    end_timestamp: String(endMs),
    count_back: String(Math.ceil((endMs - startMs) / 60_000)),
  })
  // The shared request reads arrays; Lighter wraps its candles in `{ c: [] }`.
  const unwrap: typeof fetch = async (...args) => {
    const response = await fetchImpl(...args)
    if (!response.ok) return response
    return Response.json(((await response.json()) as { c?: unknown } | null)?.c ?? null)
  }
  const rows = await requestMarketRows('Lighter', `${LIGHTER_CANDLES_URL}?${query}`, {}, {
    ...deps,
    fetchImpl: unwrap,
  })
  return rows.map((row) => {
    if (!row || typeof row !== 'object') throw invalidMarketResponse('Lighter')
    const { t, c } = row as { t?: unknown; c?: unknown }
    return {
      time: readMarketNumber('Lighter', t) / 1000 + 60,
      value: readMarketNumber('Lighter', c),
    }
  })
}

/** Closing price of every finished minute in the last `seconds`, oldest first. */
export async function fetchPriceHistory(
  exchange: TickerExchange,
  seconds: number,
  deps: DirectMarketDeps = {},
): Promise<PricePoint[]> {
  const endMs = (deps.now ?? Date.now)()
  const startMs = endMs - seconds * 1000
  let points: PricePoint[]
  if (exchange === 'lighter') {
    points = await fetchLighterMinuteCloses(startMs, endMs, deps)
  } else {
    const fetchRange =
      exchange === 'hyperliquid' ? fetchHyperliquidKlinesRange : fetchBinanceKlinesRange
    const candles = await fetchRange('1m', startMs, endMs, deps)
    points = candles.map((candle) => ({ time: candle.time + 60, value: candle.close }))
  }
  return points.filter((point) => point.time * 1000 <= endMs)
}
