/** Price feed of the 15min Binary Wide widget: the line and the opening price of the round. */
import { ROUND_SECONDS, roundStart } from './polymarketRound.ts'

/** The 15m window shows a whole round ahead, and this much more. */
export const LEAD_SECONDS = 60
/** It looks back over one and a half rounds. */
export const WIDE_PAST_SECONDS = 1.5 * ROUND_SECONDS
/** A little more than the past any view shows, so its left edge is never empty. */
export const FEED_SECONDS = WIDE_PAST_SECONDS + 60
/** One-minute candles kept for RSI and VWAP, unless their settings need more. */
export const MINUTES_KEPT = 250
/** One point per second in every window, for past and live trades alike. */
const POINT_GAP_SECONDS = 1
/** With a longer pause the first trade seen may not be the first trade of the round. */
const CONTINUOUS_SECONDS = 5
const HISTORY_STEP_SECONDS = 60
const FILL_STEP_SECONDS = 2
/** Shorter gaps are left to the chart, which draws a smooth curve through the points. */
const FILL_FROM_SECONDS = 11

export type FeedPoint = { /** Epoch seconds. */ time: number; value: number }

/** A one-minute candle by its start, in epoch seconds. */
export type RoundMinute = {
  time: number
  high: number
  low: number
  close: number
  volume: number
}

export type RoundFeed = {
  points: FeedPoint[]
  price: number | null
  /** Exchange time of the last trade. */
  tradeTime: number | null
  /** Opening price of the round that starts at `start`. */
  reference: { start: number; price: number } | null
  /** Highest and lowest price of that round; whole once its candles are in. */
  range: { start: number; high: number; low: number } | null
  /** Oldest first; the last one is still open. Its close follows the trades, the rest its candle. */
  minutes: RoundMinute[]
}

export const EMPTY_FEED: RoundFeed = {
  points: [],
  price: null,
  tradeTime: null,
  reference: null,
  range: null,
  minutes: [],
}

function closeMinute(minutes: RoundFeed['minutes'], time: number, close: number) {
  const minute = Math.floor(time / HISTORY_STEP_SECONDS) * HISTORY_STEP_SECONDS
  const last = minutes.at(-1)
  if (last && minute < last.time) return minutes
  if (last?.time === minute) return [...minutes.slice(0, -1), { ...last, close }]
  return [
    // Drops one for each it adds, so a longer list stays as long as it was loaded.
    ...(minutes.length < MINUTES_KEPT ? minutes : minutes.slice(1)),
    { time: minute, high: close, low: close, close, volume: 0 },
  ]
}

function widenRange(range: RoundFeed['range'], start: number, high: number, low: number) {
  if (range && range.start > start) return range
  const known = range?.start === start ? range : { high, low }
  return { start, high: Math.max(known.high, high), low: Math.min(known.low, low) }
}

/** `receivedAt` is the local clock, which the chart's time axis follows. */
export function applyTrade(
  feed: RoundFeed,
  trade: { price: number; time: number },
  receivedAt: number,
): RoundFeed {
  const start = roundStart(trade.time)
  const opensRound =
    feed.tradeTime !== null &&
    roundStart(feed.tradeTime) < start &&
    trade.time - feed.tradeTime <= CONTINUOUS_SECONDS
  const last = feed.points.at(-1)
  const points =
    last && receivedAt - last.time < POINT_GAP_SECONDS
      ? feed.points
      : [
          ...feed.points.filter((point) => point.time >= receivedAt - FEED_SECONDS),
          { time: receivedAt, value: trade.price },
        ]
  return {
    points,
    price: trade.price,
    tradeTime: trade.time,
    reference: opensRound ? { start, price: trade.price } : feed.reference,
    range: widenRange(feed.range, start, trade.price, trade.price),
    minutes: closeMinute(feed.minutes, trade.time, trade.price),
  }
}

/** Adds past trades where no points are yet, in any order. */
export function applyPastTrades(
  feed: RoundFeed,
  trades: readonly { price: number; time: number }[],
): RoundFeed {
  const slot = (time: number) => Math.floor(time / POINT_GAP_SECONDS)
  const taken = new Set(feed.points.map((point) => slot(point.time)))
  const added = new Map<number, FeedPoint>()
  for (const { price, time } of trades) {
    if (!taken.has(slot(time))) added.set(slot(time), { time, value: price })
  }
  if (added.size === 0) return feed
  return {
    ...feed,
    points: [...feed.points, ...added.values()].sort((a, b) => a.time - b.time),
  }
}

/** Takes over one-minute candles; the close of the open minute stays with the live trades. */
export function applyMinutes(
  feed: RoundFeed,
  candles: readonly (RoundMinute & { closed: boolean })[],
  kept = MINUTES_KEPT,
): RoundFeed {
  const minutes = new Map(feed.minutes.map((minute) => [minute.time, minute]))
  for (const { time, high, low, close, volume, closed } of candles) {
    const live = closed ? undefined : minutes.get(time)
    minutes.set(time, { time, high, low, close: live?.close ?? close, volume })
  }
  const sorted = [...minutes.values()].sort((a, b) => a.time - b.time)
  return { ...feed, minutes: sorted.slice(-kept) }
}

/** Adds one-minute candles where no live points are, and the opening price they hold. */
export function applyCandles(
  feed: RoundFeed,
  candles: readonly {
    time: number
    open: number
    high: number
    low: number
    close: number
    closed: boolean
  }[],
): RoundFeed {
  const latest = candles.at(-1)
  if (!latest) return feed
  const missing = candles
    .filter((candle) => candle.closed)
    .map((candle) => ({ time: candle.time + HISTORY_STEP_SECONDS, value: candle.close }))
    .filter(
      ({ time }) =>
        !feed.points.some((point) => Math.abs(point.time - time) < HISTORY_STEP_SECONDS / 2),
    )
  const start = roundStart(latest.time)
  const opening = candles.find((candle) => candle.time === start)
  const inRound = candles.filter((candle) => candle.time >= start)
  const isNewer = !feed.reference || start >= feed.reference.start
  return {
    ...feed,
    points: [...missing, ...feed.points].sort((a, b) => a.time - b.time),
    reference: opening && isNewer ? { start, price: opening.open } : feed.reference,
    range: widenRange(
      feed.range,
      start,
      Math.max(...inRound.map(({ high }) => high)),
      Math.min(...inRound.map(({ low }) => low)),
    ),
  }
}

/**
 * Points along the straight line between sparse ones. The chart drops everything left of its
 * window, so with one point per minute the line would start up to a minute late.
 */
export function fillGaps(points: readonly FeedPoint[]): FeedPoint[] {
  return points.flatMap((point, index) => {
    const next = points[index + 1]
    const isGap = next && next.time - point.time >= FILL_FROM_SECONDS
    const steps = isGap ? Math.ceil((next.time - point.time) / FILL_STEP_SECONDS) : 1
    return Array.from({ length: Math.max(1, steps) }, (_, step) =>
      step === 0
        ? point
        : {
            time: point.time + ((next.time - point.time) * step) / steps,
            value: point.value + ((next.value - point.value) * step) / steps,
          },
    )
  })
}

/** The last point of every five seconds. */
export function fiveSecondEnds(points: readonly FeedPoint[]): FeedPoint[] {
  const slot = (point: FeedPoint) => Math.ceil(point.time / 5)
  return points.filter((point, index) => {
    const next = points[index + 1]
    return !next || slot(next) !== slot(point)
  })
}

export type RoundCandle = { open: number; high: number; low: number; close: number }

/** The candles of the last `count` rounds before the one that starts at `start`, the newest first. */
export function pastRoundCandles(
  minutes: readonly RoundMinute[],
  start: number,
  count: number,
): RoundCandle[] {
  const candles: RoundCandle[] = []
  for (let from = start - ROUND_SECONDS; candles.length < count; from -= ROUND_SECONDS) {
    // A minute has no opening price: the one before it closed there.
    const before = minutes.find(({ time }) => time === from - HISTORY_STEP_SECONDS)
    const inRound = minutes.filter(({ time }) => time >= from && time < from + ROUND_SECONDS)
    if (!before || inRound.length === 0) break
    candles.push({
      open: before.close,
      high: Math.max(before.close, ...inRound.map(({ high }) => high)),
      low: Math.min(before.close, ...inRound.map(({ low }) => low)),
      close: inRound[inRound.length - 1].close,
    })
  }
  return candles
}

/** The opening price of the round being traded; `null` until it is known. */
export function currentReference(feed: RoundFeed): RoundFeed['reference'] {
  const { reference, tradeTime } = feed
  return reference && (tradeTime === null || reference.start >= roundStart(tradeTime))
    ? reference
    : null
}
