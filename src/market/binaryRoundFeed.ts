/**
 * One price feed per exchange for all 15min Binary Wide widgets on the page.
 *
 * It keeps what it has while no widget is open, after a lost connection and over a reload, so only
 * the missing trades are read again.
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
import { marketRetryAt } from '@/market/chartLoadRetry'
import {
  loadTradeProgress,
  NO_PROGRESS,
  openHole,
  saveTradeProgress,
  withoutPast,
  type TradeProgress,
} from '@/market/tradeHoles'
import {
  BINANCE_ROUND_POINTS_KEY,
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
/** After past trades could not be read. */
const TRADES_RETRY_MS = 30_000

export type BinaryRoundReading = {
  feed: RoundFeed
  connection: WidgetStreamConnectionState
}

type FeedSource = {
  tradesChannel: string
  fetchCandles: (interval: '1m', startMs: number, endMs: number) => Promise<MarketCandle[]>
  /** Missing where the exchange has no past trades; the minute candles then stand in for them. */
  fetchTradesSince?: typeof fetchTradesSince
  /** Where the prices are kept for the next visit. */
  savedPointsKey: string
  /** Where it is kept which past trades are missing among them. */
  progressKey?: string
}

const SOURCES: Record<MarketExchange, FeedSource> = {
  binance: {
    tradesChannel: BINANCE_TRADES_CHANNEL,
    fetchCandles: fetchBinanceKlinesRange,
    fetchTradesSince,
    savedPointsKey: BINANCE_ROUND_POINTS_KEY,
    progressKey: '0xdeck-binance-round-progress',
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
  let progress: TradeProgress = NO_PROGRESS
  /** Ends the reading of past trades. */
  let tradesReader = new AbortController()
  let retryTimer: ReturnType<typeof setTimeout> | undefined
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
    if (feed.price === null) return
    savedAt = Date.now()
    saveRoundPoints(source.savedPointsKey, feed.points)
    if (source.progressKey) saveTradeProgress(source.progressKey, progress)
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

  /** Everything since the last trade is missing after a (re)connection. */
  function loadMissedTrades() {
    if (!source.fetchTradesSince) return
    const now = Date.now() / 1000
    progress = { ...progress, holes: openHole(progress, now - FEED_SECONDS, now) }
    void readHoles()
  }

  function stopReading() {
    tradesReader.abort()
    clearTimeout(retryTimer)
  }

  /** One hole after the other, the newest first. The minute candles stand in until then. */
  async function readHoles() {
    stopReading()
    const reader = new AbortController()
    tradesReader = reader
    try {
      for (;;) {
        const holes = withoutPast(progress.holes, Date.now() / 1000 - FEED_SECONDS)
        progress = { ...progress, holes }
        const [hole, ...rest] = holes
        if (!hole) return
        await source.fetchTradesSince?.(
          hole.from,
          (trades) => {
            if (!reader.signal.aborted) update(applyPastTrades(feed, trades))
          },
          {
            beforeId: hole.beforeId,
            signal: reader.signal,
            onReached: ({ id, time }) => {
              if (reader.signal.aborted) return
              const left = { from: hole.from, to: time, beforeId: id }
              progress = { ...progress, holes: time > hole.from && id > 0 ? [left, ...rest] : rest }
            },
          },
        )
        if (reader.signal.aborted) return
        // Its budget is used up: the rest stays on minute candles until the next visit.
        if (progress.holes.length > rest.length) return
      }
    } catch (error) {
      if (reader.signal.aborted) return
      const wait = Math.max(TRADES_RETRY_MS, (marketRetryAt(error) ?? 0) - Date.now())
      retryTimer = setTimeout(() => void readHoles(), wait)
    }
  }

  function connect() {
    if (feed.points.length === 0) {
      const now = Date.now() / 1000
      feed = { ...feed, points: loadRoundPoints(source.savedPointsKey, now) }
      // Without the prices nothing is known about what is missing.
      if (source.progressKey && feed.points.length > 0) {
        progress = loadTradeProgress(source.progressKey, now)
      }
    }
    window.addEventListener('pagehide', savePoints)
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
        progress = { ...progress, lastTrade: now }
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
      stopReading()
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
