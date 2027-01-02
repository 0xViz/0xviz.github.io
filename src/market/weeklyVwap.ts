import type { MarketCandle } from './types.ts'
import { computePeriodVwap, utcDay } from './vwapSums.ts'
import type { PeriodVwapPoint } from './vwapSums.ts'

export type WeeklyVwapPoint = PeriodVwapPoint

// 1970-01-05, the first Monday after the start of the epoch.
const FIRST_MONDAY = 4

/** Whole days from 1970-01-01 to the Monday that starts the week of a time, in UTC. */
export function utcWeekKey(epochSeconds: number): number {
  const week = Math.floor((utcDay(epochSeconds) - FIRST_MONDAY) / 7)
  return FIRST_MONDAY + week * 7
}

export function computeWeeklyVwap(candles: readonly MarketCandle[]): WeeklyVwapPoint[] {
  return computePeriodVwap(candles, utcWeekKey)
}
