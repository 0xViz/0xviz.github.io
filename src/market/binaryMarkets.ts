/**
 * 15-minute BTC markets on Lighter and Hyperliquid, read by the browser from the exchange.
 * Polymarket's are in `polymarketQuotes.ts`.
 *
 * Prices are in cents for Up (Yes); Down (No) is always 100¢ minus Up.
 */
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'
import { HYPERLIQUID_INFO_URL, HYPERLIQUID_WS_URL } from './hyperliquidKlinesDirect.ts'
import { ROUND_SECONDS } from '../lib/polymarketRound.ts'

const LIGHTER_API_URL = 'https://mainnet.zklighter.elliot.ai/api/v1'
export const LIGHTER_WS_URL = 'wss://mainnet.zklighter.elliot.ai/stream'
const TIMEOUT_MS = 10_000
const CHANNEL = /^(lighter|hyperliquid)\.binary\.(\d+(?:-\d+)*)$/

export type BinaryVenue = 'lighter' | 'hyperliquid'

/** An empty side counts as 0 or 100, because nobody offers a better price than that. */
export type BinaryQuote = { market: number; bid: number; ask: number }

/** Contracts traded on a market so far; each one pays $1 if it wins. */
export type BinaryVolume = { market: number; volume: number }

/** One connection for all `markets` of a venue: Hyperliquid allows only a few per visitor. */
export function binaryQuotesChannel(venue: BinaryVenue, markets: readonly number[]): string {
  return `${venue}.binary.${markets.join('-')}`
}

export function parseBinaryQuotesChannel(
  channel: string,
): { venue: BinaryVenue; markets: number[] } | null {
  const match = CHANNEL.exec(channel)
  return match && { venue: match[1] as BinaryVenue, markets: match[2].split('-').map(Number) }
}

async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`)
  return response.json()
}

type LighterEvents = { events?: { start_at?: unknown; order_books?: { market_id?: unknown }[] }[] }

export function parseLighterMarket(response: unknown, start: number): number | null {
  const event = (response as LighterEvents | null)?.events?.find(
    (item) => item.start_at === start * 1000,
  )
  const id = event?.order_books?.[0]?.market_id
  return typeof id === 'number' ? id : null
}

/** Market id of the round that starts at `start`; `null` while Lighter has none for it. */
export async function fetchLighterMarket(start: number): Promise<number | null> {
  const query = new URLSearchParams({
    tag: 'btc-updown-15m',
    start_from: String(start * 1000),
    start_before: String((start + ROUND_SECONDS) * 1000),
  })
  return parseLighterMarket(await getJson(`${LIGHTER_API_URL}/events?${query}`), start)
}

type LighterPrices = { candles?: { timestamp?: unknown; close?: unknown }[] }

export function parseLighterTarget(response: unknown, start: number): number | null {
  const candle = (response as LighterPrices | null)?.candles?.find(
    ({ timestamp }) => timestamp === start,
  )
  const price = Number(candle?.close)
  return price > 0 ? price : null
}

/** The Chainlink price at `start`, which Up has to reach; `null` until Lighter has it. */
export async function fetchLighterTarget(start: number): Promise<number | null> {
  const query = new URLSearchParams({
    symbol: 'btc',
    duration: '15m',
    resolution: '1s',
    start_timestamp: String(start),
    end_timestamp: String(start + 1),
  })
  return parseLighterTarget(await getJson(`${LIGHTER_API_URL}/upDownCandles?${query}`), start)
}

/** Everyone can open markets on Hyperliquid; these are the three 15-minute BTC series. */
export const HYPERLIQUID_SERIES = ['outfox-chainlink', 'outfox-perp', 'outcome-mark'] as const
export type HyperliquidSeries = (typeof HYPERLIQUID_SERIES)[number]
export type HyperliquidMarket = { series: HyperliquidSeries; market: number; target: number }

type Outcome = { outcome?: unknown; venue?: unknown; description?: unknown }

/** `20261230-0145` */
function hyperliquidTime(time: number): string {
  const [date, clock] = new Date(time * 1000).toISOString().split('T')
  return `${date.replaceAll('-', '')}-${clock.slice(0, 5).replace(':', '')}`
}

function seriesOf({ venue, description }: Outcome): HyperliquidSeries | null {
  const text = String(description)
  if (venue === 'fox') {
    if (text.includes('|instrument:BTC/USD|') && !text.includes('5-minute round')) {
      return 'outfox-chainlink'
    }
    return text.startsWith('perp:BTC|') && text.includes('; 15m)') ? 'outfox-perp' : null
  }
  return venue === 'out' && text.startsWith('perp:BTC|priceDescription:BTC-USDC perp mark|seconds:60|')
    ? 'outcome-mark'
    : null
}

/** The markets of the round that ends at `end`, as far as they are open already. */
export function parseHyperliquidMarkets(meta: unknown, end: number): HyperliquidMarket[] {
  const outcomes = (meta as { outcomes?: Outcome[] } | null)?.outcomes ?? []
  const time = `|time:${hyperliquidTime(end)}`
  const found = outcomes.flatMap((item) => {
    const series = seriesOf(item)
    const target = Number(/\|threshold:([\d.]+)/.exec(String(item.description))?.[1])
    if (!series || typeof item.outcome !== 'number' || !(target > 0)) return []
    return String(item.description).endsWith(time) ? [{ series, market: item.outcome, target }] : []
  })
  return HYPERLIQUID_SERIES.flatMap((series) => {
    const own = found.filter((item) => item.series === series)
    // Outcome's daily markets end together with one round and look the same,
    // except that their targets are multiples of $500.
    return own.length > 1 ? own.filter(({ target }) => target % 500 !== 0).slice(0, 1) : own
  })
}

export async function fetchHyperliquidMarkets(start: number): Promise<HyperliquidMarket[]> {
  const meta = await getJson(HYPERLIQUID_INFO_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'outcomeMeta' }),
  })
  return parseHyperliquidMarkets(meta, start + ROUND_SECONDS)
}

function toQuote(market: number, bid: number, ask: number): BinaryQuote | null {
  if (!(bid >= 0 && ask <= 1)) return null
  return { market, bid: bid * 100, ask: ask * 100 }
}

/**
 * What one Up and one Down cost together, in cents and before fees. One of the two always pays
 * 100¢. Down is bought at 100¢ minus the bid for Up, so this is 100¢ plus the spread; it is less
 * than 100¢ when the Yes and No books of Hyperliquid disagree.
 */
export function pairCost({ bid, ask }: Pick<BinaryQuote, 'bid' | 'ask'>): number {
  return Math.round((100 + ask - bid) * 10) / 10
}

function parseMessage(data: unknown): Record<string, unknown> | null {
  try {
    const message: unknown = JSON.parse(String(data))
    return message && typeof message === 'object' ? (message as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function toVolume(value: unknown): number | null {
  const volume = Number(value ?? NaN)
  return volume >= 0 ? volume : null
}

export function parseLighterQuote(data: unknown): (BinaryQuote & Partial<BinaryVolume>) | null {
  const stats = parseMessage(data)?.bo_market_stats as Record<string, unknown> | undefined
  if (typeof stats?.market_id !== 'number') return null
  const quote = toQuote(
    stats.market_id,
    Number(stats.best_bid_price || 0),
    Number(stats.best_ask_price || 1) || 1,
  )
  const volume = toVolume(stats.lifetime_base_token_volume)
  return quote && volume !== null ? { ...quote, volume } : quote
}

type Level = { px?: unknown } | null | undefined

/**
 * Yes and No have a book each. Yes plus No always pays 100¢ and can be bought or returned as a
 * pair, so a bid for No is an offer of Yes at 100¢ minus that bid. The better price of both counts,
 * and there is no price before both books are known.
 *
 * `l2Book` gives the whole book at once and every few seconds; `bbo` is immediate, but silent until
 * the best price changes, which can take minutes in a quiet market.
 */
export function createHyperliquidQuoteParser(): (data: unknown) => BinaryQuote | null {
  const books = new Map<number, { time: number; bid: number; ask: number }>()
  return (data) => {
    const message = parseMessage(data)
    if (message?.channel !== 'l2Book' && message?.channel !== 'bbo') return null
    const { coin, time, bbo, levels } = (message.data ?? {}) as {
      coin?: unknown
      time?: unknown
      bbo?: Level[]
      levels?: Level[][]
    }
    const best = message.channel === 'bbo' ? bbo : levels?.map((side) => side[0])
    const book = Number(/^#(\d+)$/.exec(String(coin))?.[1])
    if (Number.isNaN(book) || !Array.isArray(best)) return null
    if (Number(time) < (books.get(book)?.time ?? 0)) return null
    books.set(book, {
      time: Number(time),
      bid: Number(best[0]?.px ?? 0),
      ask: Number(best[1]?.px ?? 1),
    })
    const market = Math.floor(book / 10)
    const yes = books.get(market * 10)
    const no = books.get(market * 10 + 1)
    if (!yes || !no) return null
    return toQuote(market, Math.max(yes.bid, 1 - no.ask), Math.min(yes.ask, 1 - no.bid))
  }
}

/**
 * Every trade counts for Yes and for No with the same size, so only Yes is read. The volume is that
 * of the last 24 hours, which is all of it: a market opens shortly before its round.
 */
export function parseHyperliquidVolume(data: unknown): BinaryVolume | null {
  const message = parseMessage(data)
  if (message?.channel !== 'activeSpotAssetCtx') return null
  const { coin, ctx } = (message.data ?? {}) as { coin?: unknown; ctx?: { dayBaseVlm?: unknown } }
  const market = Number(/^#(\d+)0$/.exec(String(coin))?.[1])
  const volume = toVolume(ctx?.dayBaseVlm)
  return Number.isNaN(market) || volume === null ? null : { market, volume }
}

export function createBinaryQuotesStream({
  venue,
  markets,
  ...options
}: DirectStreamHandlers & {
  channel: string
  venue: BinaryVenue
  markets: readonly number[]
  createSocket?: (url: string) => WebSocket
}): DirectStreamClient<BinaryQuote | BinaryVolume> {
  const parseHyperliquidQuote = createHyperliquidQuoteParser()
  return new DirectStreamClient({
    ...options,
    source:
      venue === 'lighter'
        ? {
            url: LIGHTER_WS_URL,
            subscribeMessage: markets.map((market) =>
              JSON.stringify({ type: 'subscribe', channel: `bo_market_stats/${market}` }),
            ),
            heartbeatMessage: JSON.stringify({ type: 'ping' }),
            parse: parseLighterQuote,
          }
        : {
            url: HYPERLIQUID_WS_URL,
            subscribeMessage: markets.flatMap((market) =>
              [
                ['l2Book', 0],
                ['bbo', 0],
                ['l2Book', 1],
                ['bbo', 1],
                ['activeAssetCtx', 0],
              ].map(([type, side]) =>
                JSON.stringify({
                  method: 'subscribe',
                  subscription: { type, coin: `#${market * 10 + Number(side)}` },
                }),
              ),
            ),
            heartbeatMessage: JSON.stringify({ method: 'ping' }),
            parse: (data) => parseHyperliquidQuote(data) ?? parseHyperliquidVolume(data),
          },
  })
}
