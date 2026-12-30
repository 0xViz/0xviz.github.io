/**
 * Order books of the 15-minute BTC markets, read by the browser from the exchange. Every parser
 * keeps the book of one connection and returns it after each change; a new connection starts with
 * a whole book again.
 */
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'
import { HYPERLIQUID_WS_URL } from './hyperliquidKlinesDirect.ts'
import { LIGHTER_WS_URL } from './binaryMarkets.ts'
import { emptyBook, setLevel, toCents, type OrderBook } from './orderbook.ts'
import { POLYMARKET_HEARTBEAT_MS, POLYMARKET_WS_URL } from './polymarketQuotes.ts'

const CHANNEL = /^orderbook\.(polymarket|lighter|hyperliquid)\.(\d+)$/

export type OrderBookVenue = 'polymarket' | 'lighter' | 'hyperliquid'

/** `lost`: a change is missing, so the book is wrong until the channel is opened again. */
export type OrderBookPayload = OrderBook | 'lost'
type Parser = (data: unknown) => OrderBookPayload | null

/** `id` is the token of Up on Polymarket and the market's number on the others. */
export function orderBookChannel(venue: OrderBookVenue, id: string): string {
  return `orderbook.${venue}.${id}`
}

export function parseOrderBookChannel(
  channel: string,
): { venue: OrderBookVenue; id: string } | null {
  const match = CHANNEL.exec(channel)
  return match && { venue: match[1] as OrderBookVenue, id: match[2] }
}

function parseJson(data: unknown): unknown {
  try {
    return JSON.parse(String(data))
  } catch {
    return null
  }
}

type PolymarketLevel = { price?: unknown; size?: unknown }
type PolymarketMessage = {
  event_type?: unknown
  asset_id?: unknown
  bids?: PolymarketLevel[]
  asks?: PolymarketLevel[]
  price_changes?: (PolymarketLevel & { asset_id?: unknown; side?: unknown })[]
}

export function createPolymarketBookParser(tokenId: string): Parser {
  let book: OrderBook | null = null
  return (data) => {
    let changed = false
    for (const message of [parseJson(data)].flat() as (PolymarketMessage | null)[]) {
      if (message?.event_type === 'book' && message.asset_id === tokenId) {
        book = emptyBook()
        for (const { price, size } of message.bids ?? []) setLevel(book.bids, price, size)
        for (const { price, size } of message.asks ?? []) setLevel(book.asks, price, size)
        changed = true
      }
      if (message?.event_type !== 'price_change' || !book) continue
      for (const { asset_id, side, price, size } of message.price_changes ?? []) {
        // The same change is reported for Down as well.
        if (asset_id !== tokenId) continue
        setLevel(side === 'BUY' ? book.bids : book.asks, price, size)
        changed = true
      }
    }
    return changed ? book : null
  }
}

type LighterMessage = {
  type?: unknown
  order_book?: {
    bids?: PolymarketLevel[]
    asks?: PolymarketLevel[]
    nonce?: unknown
    begin_nonce?: unknown
  }
}

export function createLighterBookParser(): Parser {
  let book: OrderBook | null = null
  let nonce: unknown
  return (data) => {
    const message = parseJson(data) as LighterMessage | null
    const change = message?.order_book
    if (!change) return null
    if (message.type === 'subscribed/order_book') book = emptyBook()
    else if (message.type !== 'update/order_book' || !book) return null
    // Every change names the one before it.
    else if (change.begin_nonce !== nonce) {
      book = null
      return 'lost'
    }
    nonce = change.nonce
    for (const { price, size } of change.bids ?? []) setLevel(book.bids, price, size)
    for (const { price, size } of change.asks ?? []) setLevel(book.asks, price, size)
    return book
  }
}

/** Prices of each side in a `fast` book. */
const FAST_LEVELS = 5

type HyperliquidLevel = { px?: unknown; sz?: unknown }

/**
 * Hyperliquid sends the best 20 prices of each side every few seconds and, as `fast`, the best 5
 * twice a second. The fast ones replace the top of the book; what lies behind them stays until the
 * next whole one. Only the book of Yes is read, because the one of No is its mirror image.
 */
export function createHyperliquidBookParser(id: string): Parser {
  let book: OrderBook | null = null
  let time = 0
  return (data) => {
    const message = parseJson(data) as {
      channel?: unknown
      data?: { coin?: unknown; time?: unknown; fast?: unknown; levels?: HyperliquidLevel[][] }
    } | null
    const update = message?.channel === 'l2Book' ? message.data : undefined
    if (update?.coin !== `#${id}0` || !Array.isArray(update.levels)) return null
    if (Number(update.time) < time) return null
    time = Number(update.time)
    const next = emptyBook()
    for (const [index, side] of (['bids', 'asks'] as const).entries()) {
      const levels = update.levels[index] ?? []
      for (const { px, sz } of levels) setLevel(next[side], px, sz)
      // With fewer than five prices there is nothing behind them.
      if (!update.fast || !book || levels.length < FAST_LEVELS) continue
      const edge = toCents(levels.at(-1)?.px)
      for (const [price, size] of book[side]) {
        if (side === 'bids' ? price < edge : price > edge) next[side].set(price, size)
      }
    }
    book = next
    return book
  }
}

export function createOrderBookStream({
  venue,
  id,
  ...options
}: DirectStreamHandlers & {
  channel: string
  venue: OrderBookVenue
  id: string
  createSocket?: (url: string) => WebSocket
}): DirectStreamClient<OrderBookPayload> {
  const sources = {
    polymarket: () => ({
      url: POLYMARKET_WS_URL,
      subscribeMessage: JSON.stringify({ assets_ids: [id], type: 'market' }),
      heartbeatMessage: 'PING',
      heartbeatMs: POLYMARKET_HEARTBEAT_MS,
      parse: createPolymarketBookParser(id),
    }),
    lighter: () => ({
      url: LIGHTER_WS_URL,
      subscribeMessage: JSON.stringify({ type: 'subscribe', channel: `order_book/${id}` }),
      heartbeatMessage: JSON.stringify({ type: 'ping' }),
      parse: createLighterBookParser(),
    }),
    hyperliquid: () => ({
      url: HYPERLIQUID_WS_URL,
      subscribeMessage: [{}, { fast: true }].map((speed) =>
        JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'l2Book', coin: `#${id}0`, ...speed },
        }),
      ),
      heartbeatMessage: JSON.stringify({ method: 'ping' }),
      parse: createHyperliquidBookParser(id),
    }),
  }
  return new DirectStreamClient({ ...options, source: sources[venue]() })
}
