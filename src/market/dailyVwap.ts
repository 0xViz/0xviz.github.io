import type { MarketCandle } from './types.ts'
import { computePeriodVwap, utcDay } from './vwapSums.ts'
import type { PeriodVwapPoint } from './vwapSums.ts'

export type DailyVwapPoint = PeriodVwapPoint

export function computeDailyVwap(candles: readonly MarketCandle[]): DailyVwapPoint[] {
  return computePeriodVwap(candles, utcDay)
}
