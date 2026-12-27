import { candleIntervalDurationSeconds } from './candleIntervalDuration.ts'
import { MARKET_CHART_MIN_INITIAL_HISTORY_BARS } from './chartInitialVisibleRange.ts'
import type { VwapContextLevel } from './indicators.ts'
import type { CandleInterval } from './types.ts'

/** Bars in one backward-history page (mirrors the backend). */
export const HISTORY_BATCH_BARS = 500

const DAY_MS = 86_400_000

/** Start of the previous UTC day/week/month/quarter/year. */
export function vwapContextStartMs(level: VwapContextLevel, nowMs: number): number {
  const now = new Date(nowMs)
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  const dayStart = Date.UTC(year, month, now.getUTCDate())
  switch (level) {
    case 'daily':
      return dayStart - DAY_MS
    case 'weekly':
      // ISO week: Monday is day 0.
      return dayStart - (((now.getUTCDay() + 6) % 7) + 7) * DAY_MS
    case 'monthly':
      return Date.UTC(year, month - 1, 1)
    case 'quarterly':
      return Date.UTC(year, Math.floor(month / 3) * 3 - 3, 1)
    case 'yearly':
      return Date.UTC(year - 1, 0, 1)
  }
}

/** Earliest open needed for both the calendar VWAP and the initial viewport. */
export function contextFetchStartMs(
  level: VwapContextLevel,
  interval: CandleInterval,
  nowMs: number,
): number {
  const recentStartMs =
    nowMs - MARKET_CHART_MIN_INITIAL_HISTORY_BARS * candleIntervalDurationSeconds(interval) * 1000
  return Math.min(vwapContextStartMs(level, nowMs), recentStartMs)
}
