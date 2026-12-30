/** Liquidation levels around the price, for the bands of 15min Binary Zoom. */

/** Smaller levels are left out: the nearest one is often worth a few dollars. */
const LARGE_LEVEL_USD = 100_000

/** How far from the price a level is looked for, as a part of it. */
export const LEVEL_REACH = 0.1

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

/** A level of this worth fills its half of a band and has the strongest color, on every band. */
const FULL_BAND_USD = 10_000_000

/** Length and strength of a level in a band, from 0 to 1: always the same for the same USD. */
export function bandPart(usd: number): number {
  return Math.min(1, usd / FULL_BAND_USD)
}

/** A level's distance from the price in percent, and its worth. */
export type LevelDistance = { percent: number; usd: number }

/** The nearest large level above and below the price. The place of an order counts, not its sign. */
export function nearestDistances(
  book: Iterable<{ price: number; size: number }>,
  price: number,
): Record<'above' | 'below', LevelDistance | null> {
  const byPlace = Array.from(book, ({ price: at, size }) => ({
    price: at,
    size: at < price ? Math.abs(size) : -Math.abs(size),
  }))
  const levels = nearestLargeLevels(byPlace, price)
  const distance = (side: LargeLevel['side']) => {
    const level = levels.find((level) => level.side === side)
    return level ? { percent: (level.price / price - 1) * 100, usd: level.usd } : null
  }
  return { above: distance('short'), below: distance('long') }
}
