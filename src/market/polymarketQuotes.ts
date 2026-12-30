/**
 * Polymarket's 15-minute BTC markets, read by the browser from Polymarket.
 *
 * Every round is a market of its own, with an Up and a Down token. Both share one order book,
 * so the price of Down is always 100¢ minus the price of Up and only Up is followed.
 */
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'

export const POLYMARKET_QUOTES_PREFIX = 'polymarket.quotes.'
const TIMEOUT_MS = 10_000
export const POLYMARKET_WS_URL = 'wss://ws-subscriptions-clob.polymarket.com/ws/market'
/** Polymarket asks for one at least every 10 seconds. */
export const POLYMARKET_HEARTBEAT_MS = 9_000
/** With a wider spread the middle says little; Polymarket shows the last trade then. */
const MAX_SPREAD = 0.1

/** In cents. `trade` only counts while the spread is too wide for a middle price. */
export type PolymarketQuote =
  | { kind: 'middle' | 'wide'; value: number; bid: number; ask: number }
  | { kind: 'trade'; value: number }

export function polymarketQuotesChannel(tokenId: string): string {
  return `${POLYMARKET_QUOTES_PREFIX}${tokenId}`
}

export function parsePolymarketQuotesChannel(channel: string): string | null {
  const id = channel.startsWith(POLYMARKET_QUOTES_PREFIX)
    ? channel.slice(POLYMARKET_QUOTES_PREFIX.length)
    : ''
  return /^\d+$/.test(id) ? id : null
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`Polymarket answered ${response.status}`)
  return response.json()
}

export type UpMarket = {
  /** Token of Up. */
  token: string
  /** Polymarket's own name of the market. */
  name: string | null
}

/** The market of the round that starts at `start`; `null` while Polymarket has none for it. */
export async function fetchUpMarket(start: number): Promise<UpMarket | null> {
  const markets = await getJson(
    `https://gamma-api.polymarket.com/markets?slug=btc-updown-15m-${start}`,
  )
  return parseUpMarket(markets)
}

export function parseUpMarket(markets: unknown): UpMarket | null {
  const market = Array.isArray(markets) ? markets[0] : null
  if (!market) return null
  const outcomes: unknown = JSON.parse(market.outcomes)
  const tokens: unknown = JSON.parse(market.clobTokenIds)
  if (!Array.isArray(outcomes) || !Array.isArray(tokens)) return null
  const id = tokens[outcomes.indexOf('Up')]
  if (typeof id !== 'string' || !/^\d+$/.test(id)) return null
  return { token: id, name: typeof market.question === 'string' ? market.question : null }
}

function quoteOf(bid: number, ask: number): PolymarketQuote | null {
  if (!(bid >= 0 && ask <= 1 && ask >= bid)) return null
  const kind = ask - bid > MAX_SPREAD ? 'wide' : 'middle'
  return { kind, value: ((bid + ask) / 2) * 100, bid: bid * 100, ask: ask * 100 }
}

/** `null` for every message without a price of `tokenId`. */
export function parsePolymarketQuote(data: unknown, tokenId: string): PolymarketQuote | null {
  const text = String(data)
  // Hundreds of these arrive per second, and `best_bid_ask` reports what matters in them.
  if (text.includes('"event_type":"price_change"')) return null
  let messages: Record<string, unknown>[]
  try {
    messages = [JSON.parse(text)].flat()
  } catch {
    return null
  }
  const message = messages.findLast((item) => item?.asset_id === tokenId)
  if (message?.event_type === 'best_bid_ask') {
    // An empty side has no price: nobody bids for the losing token.
    return quoteOf(Number(message.best_bid || 0), Number(message.best_ask || 1) || 1)
  }
  if (message?.event_type === 'book') {
    const prices = (side: unknown) =>
      Array.isArray(side) ? side.map((level: { price: string }) => Number(level.price)) : []
    return quoteOf(Math.max(0, ...prices(message.bids)), Math.min(1, ...prices(message.asks)))
  }
  if (message?.event_type === 'last_trade_price') {
    const price = Number(message.price)
    return price > 0 && price < 1 ? { kind: 'trade', value: price * 100 } : null
  }
  return null
}

export function createPolymarketQuotesStream(
  options: DirectStreamHandlers & {
    channel: string
    tokenId: string
    createSocket?: (url: string) => WebSocket
  },
): DirectStreamClient<PolymarketQuote> {
  const { tokenId, ...rest } = options
  return new DirectStreamClient({
    ...rest,
    source: {
      url: POLYMARKET_WS_URL,
      subscribeMessage: JSON.stringify({
        assets_ids: [tokenId],
        type: 'market',
        // Adds `best_bid_ask`.
        custom_feature_enabled: true,
      }),
      heartbeatMessage: 'PING',
      heartbeatMs: POLYMARKET_HEARTBEAT_MS,
      parse: (data) => parsePolymarketQuote(data, tokenId),
    },
  })
}

export function parsePolymarketTarget(events: unknown): number | null {
  const price = Array.isArray(events) ? Number(events[0]?.eventMetadata?.priceToBeat) : 0
  return price > 0 ? price : null
}

/** Polymarket's servers keep an answer for 5 minutes, also one without the target. */
const TARGET_CACHE_MS = 15_000

/**
 * The Chainlink price at `start`, which Up has to reach; `null` until Polymarket has it, about a
 * minute into the round. `at` only makes the address new, so that an older answer is not repeated.
 */
export async function fetchPolymarketTarget(start: number): Promise<number | null> {
  const at = Math.floor(Date.now() / TARGET_CACHE_MS)
  return parsePolymarketTarget(
    await getJson(`https://gamma-api.polymarket.com/events?slug=btc-updown-15m-${start}&at=${at}`),
  )
}

export function parsePolymarketVolume(markets: unknown): number | null {
  const volume = Number((Array.isArray(markets) ? markets[0]?.volumeNum : null) ?? NaN)
  return volume >= 0 ? volume : null
}

/** Contracts traded on the market of the round; Polymarket calls it dollars, but counts contracts. */
export async function fetchPolymarketVolume(start: number): Promise<number | null> {
  return parsePolymarketVolume(
    await getJson(
      `https://gamma-api.polymarket.com/markets?slug=btc-updown-15m-${start}&at=${Date.now()}`,
    ),
  )
}
