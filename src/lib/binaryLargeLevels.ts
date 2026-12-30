/** Liquidation levels around the price, for the labels and the band of 15min Binary Zoom. */
import { CANDLE_WIDTH } from './binaryChartPaint.ts'

/** The band stands this far from the price axis, in pixels; it is as wide as the candle of the round. */
export const LEVEL_BAND = { right: 4, width: CANDLE_WIDTH }

/** Smaller levels are not named: the nearest one is often worth a few dollars. */
const LARGE_LEVEL_USD = 100_000

export type LargeLevel = { side: 'long' | 'short'; price: number; usd: number }

/** The price nearest to the current one, on each side, where at least `LARGE_LEVEL_USD` is liquidated. */
export function nearestLargeLevels(
  /** Long positions have a positive size. */
  positions: Iterable<{ price: number; size: number }>,
  price: number,
): LargeLevel[] {
  const usd = { long: new Map<number, number>(), short: new Map<number, number>() }
  for (const { price: at, size } of positions) {
    const side = size > 0 ? 'long' : 'short'
    if (at === price || (side === 'long') !== at < price) continue
    usd[side].set(at, (usd[side].get(at) ?? 0) + Math.abs(size) * at)
  }
  return (['long', 'short'] as const).flatMap((side) => {
    let nearest: LargeLevel | null = null
    for (const [at, value] of usd[side]) {
      if (value < LARGE_LEVEL_USD) continue
      if (!nearest || Math.abs(at - price) < Math.abs(nearest.price - price)) {
        nearest = { side, price: at, usd: value }
      }
    }
    return nearest ? [nearest] : []
  })
}

/** The band reaches this far from the price on each side, as a part of it: a round rarely moves further. */
export const BAND_REACH = 0.01
const BAND_STEPS = 40

/**
 * How much is liquidated until the price has moved each step of the way to `BAND_REACH`, from 0 to
 * 1 of the larger side's total. A level already counts in part on the way to it, so the band gets
 * stronger towards it instead of starting there. It only grows, so its ends are the strongest.
 */
export function cumulativeLevels(
  /** Long positions have a positive size. */
  positions: Iterable<{ price: number; size: number }>,
  price: number,
): Record<'long' | 'short', number[]> {
  const usd = {
    long: new Array<number>(BAND_STEPS).fill(0),
    short: new Array<number>(BAND_STEPS).fill(0),
  }
  for (const { price: at, size } of positions) {
    const side = size > 0 ? 'long' : 'short'
    if (at === price || (side === 'long') !== at < price) continue
    const step = Math.floor((Math.abs(at / price - 1) / BAND_REACH) * BAND_STEPS)
    if (step < BAND_STEPS) usd[side][step] += Math.abs(size) * at
  }
  const sum = (values: number[]) =>
    values.map((_, step) =>
      values.reduce(
        (total, value, at) => total + value * Math.min(1, (step + 1) / (at + 1)) ** 2,
        0,
      ),
    )
  const totals = { long: sum(usd.long), short: sum(usd.short) }
  const highest = Math.max(1, totals.long[BAND_STEPS - 1], totals.short[BAND_STEPS - 1])
  return {
    long: totals.long.map((value) => value / highest),
    short: totals.short.map((value) => value / highest),
  }
}
