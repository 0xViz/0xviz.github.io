/**
 * One price feed for all 15min Binary Wide widgets on the page.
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
import { marketKlineChannelForInterval, type MarketCandle } from '@/market/types'
import type { WidgetStreamConnectionState } from '@/widgets/stream/client'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const CANDLES_RETRY_MS = 5_000
/** Trades arrive in bursts; the chart animates between these updates anyway. */
const PUBLISH_MS = 200

export type BinaryRoundReading = {
  feed: RoundFeed
  connection: WidgetStreamConnectionState
}

let reading: BinaryRoundReading = { feed: EMPTY_FEED, connection: 'connecting' }
let feed = EMPTY_FEED
let candlesRequestedAt = 0
let publishTimer: ReturnType<typeof setTimeout> | null = null
let unsubscribe: (() => void) | null = null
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
    show({ ...reading, feed })
  }, PUBLISH_MS)
}

function loadCandles() {
  const now = Date.now()
  candlesRequestedAt = now
  fetchBinanceKlinesRange('1m', now - minutesKept() * 60_000, now).then(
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
  fetchTradesSince(from, (trades) => update(applyPastTrades(feed, trades))).catch(() => {
    // The minute candles cover the same time, only coarser.
  })
}

function connect() {
  const stopTrades = subscribeWidgetStream(BINANCE_TRADES_CHANNEL, {
    onStateChange: (connection) => {
      show({ ...reading, connection })
      if (connection !== 'open') return
      loadMissedTrades()
      loadCandles()
    },
    onMessage: (message) => {
      if (message.type !== 'event') return
      update(applyTrade(feed, message.payload as PerpTrade, Date.now() / 1000))
    },
  })
  // Volume, high and low of the open minute, and every minute as it closed.
  const stopMinutes = subscribeWidgetStream(marketKlineChannelForInterval('binance', '1m'), {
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
  }
}

/** Keeps at least `count` one-minute candles until the returned function is called. */
export function needBinaryMinutes(count: number): () => void {
  const before = minutesKept()
  const need = { count }
  minuteNeeds.add(need)
  // The first load happens once the connection opens, with every need known by then.
  if (unsubscribe && feed.minutes.length > 0 && count > before) loadCandles()
  return () => {
    minuteNeeds.delete(need)
  }
}

export function readBinaryRound(): BinaryRoundReading {
  return reading
}

export function subscribeBinaryRound(listener: () => void): () => void {
  listeners.add(listener)
  if (!unsubscribe) connect()
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    unsubscribe?.()
    unsubscribe = null
  }
}
