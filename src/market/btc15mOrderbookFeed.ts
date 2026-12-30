/**
 * Order books of the 15-minute BTC markets that are open right now, one feed per market, shared by
 * all BTC 15m Orderbook widgets on the page. Moves on to the next market when a round ends.
 */
import { roundStart } from '@/lib/polymarketRound'
import { fetchHyperliquidMarkets, fetchLighterMarket } from '@/market/binaryMarkets'
import type { Btc15mMarketId } from '@/market/btc15mMarkets'
import { sortBook, type BookSides, type OrderBook } from '@/market/orderbook'
import { orderBookChannel, type OrderBookPayload } from '@/market/orderbookStreams'
import { fetchUpMarket } from '@/market/polymarketQuotes'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const TICK_MS = 1_000
const RETRY_MS = 5_000
const MAX_RETRY_MS = 60_000
/** Polymarket changes its book hundreds of times per second. */
const PUBLISH_MS = 250

export type OrderBookReading = {
  /** Start of the round, epoch seconds. */
  start: number
  /** Book of Up; `null` until the first one arrives. */
  book: BookSides | null
  live: boolean
  /** The exchange could not be asked for the market, or has none for this round. */
  isMissing: boolean
}

export type OrderBookFeed = {
  read: () => OrderBookReading
  subscribe: (listener: () => void) => () => void
}

async function findChannel(market: Btc15mMarketId, start: number): Promise<string | null> {
  if (market === 'polymarket') {
    const found = await fetchUpMarket(start)
    return found && orderBookChannel('polymarket', found.token)
  }
  if (market === 'lighter') {
    const id = await fetchLighterMarket(start)
    return id === null ? null : orderBookChannel('lighter', String(id))
  }
  const found = (await fetchHyperliquidMarkets(start)).find(({ series }) => series === market)
  return found ? orderBookChannel('hyperliquid', String(found.market)) : null
}

const emptyReading = (start: number): OrderBookReading => ({
  start,
  book: null,
  live: false,
  isMissing: false,
})

function createFeed(market: Btc15mMarketId): OrderBookFeed {
  let reading = emptyReading(0)
  /** Newer than `reading` while `publishTimer` runs. */
  let book: OrderBook | null = null
  let live = false
  let isMissing = false
  let publishTimer: ReturnType<typeof setTimeout> | null = null
  let tickTimer: ReturnType<typeof setInterval> | null = null
  let leaveChannel: (() => void) | null = null
  let channel: string | null = null
  let attempts = 0
  let askAt = 0
  const listeners = new Set<() => void>()

  const publish = () => {
    if (publishTimer) clearTimeout(publishTimer)
    publishTimer = null
    reading = { start: reading.start, book: book && sortBook(book), live, isMissing }
    for (const listener of [...listeners]) listener()
  }
  const schedule = () => {
    publishTimer ??= setTimeout(publish, PUBLISH_MS)
  }

  const leave = () => {
    leaveChannel?.()
    leaveChannel = null
    live = false
  }

  const follow = (name: string) => {
    leaveChannel = subscribeWidgetStream(name, {
      onStateChange: (state) => {
        live = state === 'open'
        schedule()
      },
      onMessage: (message) => {
        if (message.type !== 'event') return
        const payload = message.payload as OrderBookPayload
        if (payload === 'lost') {
          // The next tick opens it again, which starts with a whole book.
          leave()
        } else {
          book = payload
        }
        schedule()
      },
    })
  }

  const ask = (start: number) => {
    askAt = Date.now() + Math.min(RETRY_MS * 2 ** attempts, MAX_RETRY_MS)
    attempts += 1
    const settle = (found: string | null) => {
      if (reading.start !== start || channel) return
      channel = found
      isMissing = found === null
      schedule()
      if (tickTimer) tick()
    }
    findChannel(market, start).then(settle, () => settle(null))
  }

  function tick() {
    const start = roundStart(Date.now() / 1000)
    if (reading.start !== start) {
      leave()
      channel = null
      attempts = 0
      askAt = 0
      book = null
      isMissing = false
      reading = emptyReading(start)
      publish()
    }
    if (channel) {
      if (!leaveChannel) follow(channel)
    } else if (Date.now() >= askAt) {
      ask(start)
    }
  }

  return {
    read: () => reading,
    subscribe: (listener) => {
      listeners.add(listener)
      if (!tickTimer) {
        tickTimer = setInterval(tick, TICK_MS)
        tick()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size > 0) return
        if (tickTimer) clearInterval(tickTimer)
        tickTimer = null
        leave()
        // Who comes back later must not see an old book as a live one.
        book = null
        publish()
      }
    },
  }
}

const feeds = new Map<Btc15mMarketId, OrderBookFeed>()

export function btc15mOrderBookFeed(market: Btc15mMarketId): OrderBookFeed {
  const feed = feeds.get(market) ?? createFeed(market)
  feeds.set(market, feed)
  return feed
}
