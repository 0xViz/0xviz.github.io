/** The small line of the BTC 15m Watchlist: the price of Up since the round started, in cents. */
import type { TrendPoint } from './statTrend.ts'
import type { PlacedPoint } from './statTrendGeometry.ts'

/** At most 90 points in a round, however often the price changes. */
export const ROUND_TREND_STEP_SECONDS = 10
/** A smaller range fills only a part of the height, so that a move of 1¢ does not look like a jump. */
const MIN_RANGE = 20
/** Room for the dot at the end. */
const INSET = 3

/** `points` itself while the current step has a point already. */
export function addRoundTrendPoint(points: TrendPoint[], value: number, now: number): TrendPoint[] {
  const time = Math.floor(now / ROUND_TREND_STEP_SECONDS) * ROUND_TREND_STEP_SECONDS
  const last = points.at(-1)
  return last && last.time >= time ? points : [...points, { time, value }]
}

/** From the first point at the left edge to the last one at the right. */
export function placeRoundTrend(points: TrendPoint[], width: number, height: number): PlacedPoint[] {
  if (points.length < 2) return []
  const start = points[0].time
  const seconds = points[points.length - 1].time - start
  const values = points.map(({ value }) => value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = Math.max(max - min, MIN_RANGE)
  const top = (min + max + range) / 2
  return points.map((point) => ({
    x: INSET + ((point.time - start) / seconds) * (width - 2 * INSET),
    y: INSET + ((top - point.value) / range) * (height - 2 * INSET),
    point,
  }))
}

/** Whether prices are missing before the first point or between two: opened late, or disconnected. */
export function hasRoundTrendGap(points: TrendPoint[], start: number): boolean {
  return points.some(
    ({ time }, i) => time - (points[i - 1]?.time ?? start) > 2 * ROUND_TREND_STEP_SECONDS,
  )
}
