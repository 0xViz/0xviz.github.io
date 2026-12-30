/** Large liquidation levels, for the labels at the edges of 15min Binary Zoom. */

/** Smaller levels are not named: the nearest one is often worth a few dollars. */
export const LARGE_LEVEL_USD = 100_000
/** The label is at its strongest from here. */
const STRONGEST_USD = 10_000_000
/** At this distance from the price, in percent, and beyond it the label has its faintest outline. */
const FAR_PERCENT = 2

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

/** From 0 to 1: how large a level is, each tenfold the same step, and how near the price is to it. */
export function levelStrength(usd: number, percent: number): { size: number; nearness: number } {
  const size = Math.log(usd / LARGE_LEVEL_USD) / Math.log(STRONGEST_USD / LARGE_LEVEL_USD)
  return {
    size: Math.min(1, Math.max(0, size)),
    nearness: Math.max(0, 1 - Math.abs(percent) / FAR_PERCENT),
  }
}
