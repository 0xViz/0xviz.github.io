import type { MarketCandle } from './types.ts'

/** A volume-weighted average price and the standard deviation around it. */
export type VwapSpread = { average: number; deviation: number }

export type PeriodVwapPoint = {
  time: number
  vwap: number | null
  upper1: number | null
  lower1: number | null
  upper2: number | null
  lower2: number | null
  previousVwap: number | null
  previousUpper1: number | null
  previousLower1: number | null
  previousUpper2: number | null
  previousLower2: number | null
}

/** The candles in ascending time. Of several with one time, the last one given is kept. */
export function orderCandles(candles: readonly MarketCandle[]): MarketCandle[] {
  const byTime = new Map(candles.map((candle) => [candle.time, candle]))
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

/** Returns a function that adds one candle and gives the spread of all candles added so far. */
export function createVwapSums(): (candle: MarketCandle) => VwapSpread | null {
  let volumeSum = 0
  let priceSum = 0
  let squareSum = 0

  return ({ high, low, close, volume }) => {
    const price = (high + low + close) / 3
    volumeSum += volume
    priceSum += price * volume
    // The order of these factors decides the last bit of the result.
    squareSum += volume * price * price
    if (volumeSum === 0 || !Number.isFinite(volumeSum)) return null

    const average = priceSum / volumeSum
    const variance = squareSum / volumeSum - average * average
    return { average, deviation: Math.sqrt(Math.max(0, variance)) }
  }
}

/** The price `multiplier` deviations above the average, or below it if negative. */
export function bandPrice(spread: VwapSpread | null, multiplier: number): number | null {
  return spread && spread.average + multiplier * spread.deviation
}

/** Starts new sums whenever `periodOf` gives another value than for the candle before. */
export function computePeriodVwap(
  candles: readonly MarketCandle[],
  periodOf: (epochSeconds: number) => string | number,
): PeriodVwapPoint[] {
  let period: string | number | undefined
  let addCandle = createVwapSums()
  let latest: VwapSpread | null = null
  let previous: VwapSpread | null = null

  return orderCandles(candles).map((candle) => {
    const candlePeriod = periodOf(candle.time)
    if (candlePeriod !== period) {
      period = candlePeriod
      addCandle = createVwapSums()
      previous = latest
      latest = null
    }
    const current = addCandle(candle)
    latest = current ?? latest

    return {
      time: candle.time,
      vwap: current?.average ?? null,
      upper1: bandPrice(current, 1),
      lower1: bandPrice(current, -1),
      upper2: bandPrice(current, 2),
      lower2: bandPrice(current, -2),
      previousVwap: previous?.average ?? null,
      previousUpper1: bandPrice(previous, 1),
      previousLower1: bandPrice(previous, -1),
      previousUpper2: bandPrice(previous, 2),
      previousLower2: bandPrice(previous, -2),
    }
  })
}

/** Whole days from 1970-01-01 to the UTC day of a time. */
export function utcDay(epochSeconds: number): number {
  return Math.floor(epochSeconds / 86_400)
}
