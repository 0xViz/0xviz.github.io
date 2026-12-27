import { CANDLE_INTERVAL_DURATION_SECONDS } from './candleIntervalDuration.ts'
import type { CandleInterval, MarketCandle } from './types.ts'

/** Intervals an exchange can serve; `3m` only feeds volume profiles, never a chart. */
export type SourceInterval = CandleInterval | '3m'

export const SOURCE_INTERVAL_DURATION_SECONDS: Record<SourceInterval, number> = {
  ...CANDLE_INTERVAL_DURATION_SECONDS,
  '3m': 180,
}

export type SourceCandle<Interval extends SourceInterval> = Omit<MarketCandle, 'interval'> & {
  interval: Interval
}
