/** Large liquidation levels, for the labels at the edges of 15min Binary Zoom. */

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
