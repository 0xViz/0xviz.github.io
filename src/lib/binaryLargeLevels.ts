/** Liquidation levels around the price, for the labels and the bands of 15min Binary Zoom. */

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

/** The bands reach this far from the price on each side, as a part of it: a round rarely moves further. */
export const BAND_REACH = 0.01
const BAND_STEPS = 40

type Book = Iterable<{ price: number; size: number }>

/**
 * How much of each book the price meets until it has moved each step of the way to `BAND_REACH`,
 * from 0 to 1 of the largest total of them all, so the bands can be compared. A level already
 * counts in part on the way to it, so a band gets stronger towards it instead of starting there.
 * It only grows, so its ends are the strongest.
 */
export function cumulativeLevels(books: Book[], price: number): Record<'above' | 'below', number[]>[] {
  const totals = books.map((book) => {
    const usd = {
      above: new Array<number>(BAND_STEPS).fill(0),
      below: new Array<number>(BAND_STEPS).fill(0),
    }
    for (const { price: at, size } of book) {
      const step = Math.floor((Math.abs(at / price - 1) / BAND_REACH) * BAND_STEPS)
      if (step < BAND_STEPS) usd[at > price ? 'above' : 'below'][step] += Math.abs(size) * at
    }
    return { above: sumOnTheWay(usd.above), below: sumOnTheWay(usd.below) }
  })
  const highest = Math.max(1, ...totals.flatMap(({ above, below }) => [above.at(-1)!, below.at(-1)!]))
  const toPart = (value: number) => value / highest
  return totals.map(({ above, below }) => ({ above: above.map(toPart), below: below.map(toPart) }))
}

/** A level's distance from the price in percent, and its worth. */
export type LevelDistance = { percent: number; usd: number }

/** The nearest large level above and below the price. The place of an order counts, not its sign. */
export function nearestDistances(
  book: Book,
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

function sumOnTheWay(values: number[]): number[] {
  return values.map((_, step) =>
    values.reduce(
      (total, value, at) => total + value * Math.min(1, (step + 1) / (at + 1)) ** 2,
      0,
    ),
  )
}
