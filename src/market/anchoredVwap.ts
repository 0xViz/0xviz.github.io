import type { MarketCandle } from './types.ts'
import { computePeriodVwap } from './vwapSums.ts'
import type { PeriodVwapPoint } from './vwapSums.ts'

export type AnchoredVwapPoint = PeriodVwapPoint

/** `periodKey` names the period of a time. Equal names belong to one period. */
export function computeAnchoredVwap(
  candles: readonly MarketCandle[],
  periodKey: (epochSeconds: number) => string,
): AnchoredVwapPoint[] {
  return computePeriodVwap(candles, periodKey)
}
