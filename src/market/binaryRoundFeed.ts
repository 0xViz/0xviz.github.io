/**
 * One price feed per exchange for all 15min Binary Wide widgets on the page.
 *
 * It keeps what it has while no widget is open and after a lost connection, so only the
 * missing trades are read again.
 */
import {
  applyCandles,
  applyMinutes,
  applyPastTrades,
  applyTrade,
  currentReference,
  EMPTY_FEED,
  FEED_SECONDS,
  MINUTES_KEPT,
  type RoundFeed,
} from '@/lib/binaryRound'
import { fetchBinanceKlinesRange } from '@/market/binanceKlinesDirect'
import { fetchTradesSince } from '@/market/binanceTradeHistory'
import { BINANCE_TRADES_CHANNEL, type PerpTrade } from '@/market/binanceTrades'
import { fetchHyperliquidKlinesRange } from '@/market/hyperliquidKlinesDirect'
import { HYPERLIQUID_TRADES_CHANNEL } from '@/market/hyperliquidTrades'
import {
  marketKlineChannelForInterval,
  type MarketCandle,
  type MarketExchange,
} from '@/market/types'
import {
  HYPERLIQUID_ROUND_POINTS_KEY,
  loadRoundPoints,
  saveRoundPoints,
} from '@/market/savedRoundPoints'
import type { WidgetStreamConnectionState } from '@/widgets/stream/client'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const CANDLES_RETRY_MS = 5_000
/** Trades arrive in bursts; the chart animates between these updates anyway. */
const PUBLISH_MS = 200
/** A reload saves too; this is for a browser that ends without a word. */
const SAVE_MS = 10_000

export type BinaryRoundReading = {
  feed: RoundFeed
  connection: WidgetStreamConnectionState
}

type FeedSource = {
  tradesChannel: string
  fetchCandles: (interval: '1m', startMs: number, endMs: number) => Promise<MarketCandle[]>
  /** Missing where the exchange has no past trades; the minute candles then stand in for them. */
  fetchTradesSince?: (from: number, onTrades: (trades: PerpTrade[]) => void) => Promise<void>
  /** Where the received prices are kept for the next visit, if they cannot be read again. */
  savedPointsKey?: string
}

const SOURCES: Record<MarketExchange, FeedSource> = {
  binance: {
    tradesChannel: BINANCE_TRADES_CHANNEL,
    fetchCandles: fetchBinanceKlinesRange,
    fetchTradesSince,
  },
  hyperliquid: {
    tradesChannel: HYPERLIQUID_TRADES_CHANNEL,
    fetchCandles: fetchHyperliquidKlinesRange,
    savedPointsKey: HYPERLIQUID_ROUND_POINTS_KEY,
  },
}

function createRoundFeed(exchange: MarketExchange) {
  const source = SOURCES[exchange]
  let reading: BinaryRoundReading = { feed: EMPTY_FEED, connection: 'connecting' }
  let feed = EMPTY_FEED
  let candlesRequestedAt = 0
  let publishTimer: ReturnType<typeof setTimeout> | null = null
  let unsubscribe: (() => void) | null = null
  let savedAt = 0
  const listeners = new Set<() => void>()
  /** One-minute candles each open widget needs. */
  const minuteNeeds = new Set<{ count: number }>()

  const minutesKept = () =>
    Math.max(MINUTES_KEPT, ...[...minuteNeeds].map(({ count }) => count))

  function show(next: BinaryRoundReading) {
    reading = next
    for (const listener of [...listeners]) listener()
  }

  function update(next: RoundFeed) {
    feed = next
    publishTimer ??= setTimeout(() => {
      publishTimer = null
      if (
        unsubscribe &&
        !currentReference(feed) &&
        Date.now() - candlesRequestedAt >= CANDLES_RETRY_MS
      ) {
        loadCandles()
      }
      if (unsubscribe && Date.now() - savedAt >= SAVE_MS) savePoints()
      show({ ...reading, feed })
    }, PUBLISH_MS)
  }

  function savePoints() {
    // Without a price this visit has added nothing to what is stored.
    if (!source.savedPointsKey || feed.price === null) return
    savedAt = Date.now()
    saveRoundPoints(source.savedPointsKey, feed.points)
  }

  function loadCandles() {
    const now = Date.now()
    candlesRequestedAt = now
    source.fetchCandles('1m', now - minutesKept() * 60_000, now).then(
      (candles) => {
        const shown = candles.filter(({ time }) => time >= now / 1000 - FEED_SECONDS)
        update(applyCandles(applyMinutes(feed, candles, minutesKept()), shown))
      },
      () => {
        // Asked again while the opening price is missing.
      },
    )
  }

  function loadMissedTrades() {
    const earliest = Date.now() / 1000 - FEED_SECONDS
    const from = Math.max(earliest, feed.points.at(-1)?.time ?? earliest)
    source.fetchTradesSince?.(from, (trades) => update(applyPastTrades(feed, trades))).catch(() => {
      // The minute candles cover the same time, only coarser.
    })
  }

  function connect() {
    if (source.savedPointsKey) {
      if (feed.points.length === 0) {
        feed = { ...feed, points: loadRoundPoints(source.savedPointsKey, Date.now() / 1000) }
      }
      window.addEventListener('pagehide', savePoints)
    }
    const stopTrades = subscribeWidgetStream(source.tradesChannel, {
      onStateChange: (connection) => {
        show({ ...reading, connection })
        if (connection !== 'open') return
        loadMissedTrades()
        loadCandles()
      },
      onMessage: (message) => {
        if (message.type !== 'event') return
        // Hyperliquid sends several trades at once.
        const trades = [message.payload as PerpTrade | PerpTrade[]].flat()
        const now = Date.now() / 1000
        update(trades.reduce((next, trade) => applyTrade(next, trade, now), feed))
      },
    })
    // Volume, high and low of the open minute, and every minute as it closed.
    const stopMinutes = subscribeWidgetStream(marketKlineChannelForInterval(exchange, '1m'), {
      onStateChange: (state) => {
        if (state === 'open' && Date.now() - candlesRequestedAt >= CANDLES_RETRY_MS) loadCandles()
      },
      onMessage: (message) => {
        if (message.type !== 'event') return
        update(applyMinutes(feed, [message.payload as MarketCandle], minutesKept()))
      },
    })
    unsubscribe = () => {
      stopTrades()
      stopMinutes()
      window.removeEventListener('pagehide', savePoints)
      savePoints()
    }
  }

  /** Keeps at least `count` one-minute candles until the returned function is called. */
  function needMinutes(count: number): () => void {
    const before = minutesKept()
    const need = { count }
    minuteNeeds.add(need)
    // The first load happens once the connection opens, with every need known by then.
    if (unsubscribe && feed.minutes.length > 0 && count > before) loadCandles()
    return () => {
      minuteNeeds.delete(need)
    }
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    if (!unsubscribe) connect()
    return () => {
      listeners.delete(listener)
      if (listeners.size > 0) return
      unsubscribe?.()
      unsubscribe = null
    }
  }

  return { read: () => reading, subscribe, needMinutes }
}

/** They connect only while a widget shows them. */
const FEEDS = {
  binance: createRoundFeed('binance'),
  hyperliquid: createRoundFeed('hyperliquid'),
} satisfies Record<MarketExchange, unknown>

export function binaryRoundFeed(exchange: MarketExchange) {
  return FEEDS[exchange]
}
