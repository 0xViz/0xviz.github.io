/** Points of the stat card's line: finished minutes from the exchange, then live values. */
export type TrendPoint = { /** Epoch seconds. */ time: number; value: number }

export const STAT_TREND_SECONDS = 3600
/** The line ends at the live value anyway, so storing every tick would only cost memory. */
const LIVE_POINT_GAP_SECONDS = 15

export function appendTrendPoint(points: TrendPoint[], point: TrendPoint): TrendPoint[] {
  const last = points.at(-1)
  if (last && point.time - last.time < LIVE_POINT_GAP_SECONDS) return points
  const from = point.time - STAT_TREND_SECONDS
  return [...points.filter((candidate) => candidate.time >= from), point]
}

/** History replaces what it covers, which also fills the gap a lost connection left. */
export function mergeTrendHistory(history: TrendPoint[], points: TrendPoint[]): TrendPoint[] {
  const last = history.at(-1)
  return last ? [...history, ...points.filter((point) => point.time > last.time)] : points
}
