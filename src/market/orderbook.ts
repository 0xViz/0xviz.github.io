/** The order book of one binary market: what it holds, how it is shown, what an order would cost. */

/** Contracts at each price of Up in cents. */
export type OrderBook = { bids: Map<number, number>; asks: Map<number, number> }

/** `[price in cents, contracts]`, best price first. */
export type BookLevel = readonly [price: number, size: number]
export type BookSides = { bids: BookLevel[]; asks: BookLevel[] }

export type BookSide = 'up' | 'down'

export const emptyBook = (): OrderBook => ({ bids: new Map(), asks: new Map() })

/** Prices arrive as `0.39795`; this keeps the rounding errors of the conversion out. */
export function toCents(price: unknown): number {
  return Math.round(Number(price) * 1e7) / 1e5
}

export function setLevel(side: Map<number, number>, price: unknown, size: unknown) {
  const cents = toCents(price)
  if (!(cents > 0 && cents < 100)) return
  if (Number(size) > 0) side.set(cents, Number(size))
  else side.delete(cents)
}

export function sortBook({ bids, asks }: OrderBook): BookSides {
  return {
    bids: [...bids].sort((a, b) => b[0] - a[0]),
    asks: [...asks].sort((a, b) => a[0] - b[0]),
  }
}

/** Yes plus No always pays 100¢, so a bid for Up is an offer of Down at 100¢ minus that bid. */
export function bookOf(side: BookSide, book: BookSides): BookSides {
  if (side === 'up') return book
  const mirror = (levels: BookLevel[]) =>
    levels.map(([price, size]): BookLevel => [toCents((100 - price) / 100), size])
  return { bids: mirror(book.asks), asks: mirror(book.bids) }
}

/** Whole cents, and tenths near 0 and 100, where the exchanges trade in smaller steps. */
export function rowStep({ bids, asks }: BookSides): number {
  const best = [bids[0]?.[0], asks[0]?.[0]].filter((price) => price !== undefined)
  return best.some((price) => price < 4 || price > 96) ? 0.1 : 1
}

export type BookRow = {
  price: number
  size: number
  /** Contracts from the best price up to this row. */
  total: number
}

/** Rows of `step` cents, best first. Prices are rounded away from the middle, never to a better one. */
export function bookRows(
  levels: readonly BookLevel[],
  kind: 'bids' | 'asks',
  step: number,
  count: number,
): BookRow[] {
  const rows: BookRow[] = []
  let total = 0
  for (const [price, size] of levels) {
    const steps = Math.round((price / step) * 1e4) / 1e4
    const rounded = Math.round((kind === 'bids' ? Math.floor(steps) : Math.ceil(steps)) * step * 10) / 10
    const last = rows.at(-1)
    if (last?.price !== rounded && rows.length === count) break
    total += size
    if (last?.price === rounded) {
      last.size += size
      last.total = total
    } else {
      rows.push({ price: rounded, size, total })
    }
  }
  return rows
}

export type Fill = {
  /** Contracts the book has for this order; fewer than asked for in a thin market. */
  filled: number
  /** Average price in cents, before fees. */
  average: number
  /** How much the average is above the best price, in cents. */
  slippage: number
  /** In dollars, before fees. */
  cost: number
}

/** What buying `contracts` at once would cost; `null` when nobody sells. */
export function fillOrder(asks: readonly BookLevel[], contracts: number): Fill | null {
  let filled = 0
  let cents = 0
  for (const [price, size] of asks) {
    const taken = Math.min(size, contracts - filled)
    if (taken <= 0) break
    filled += taken
    cents += taken * price
  }
  if (filled === 0) return null
  const average = cents / filled
  return { filled, average, slippage: Math.max(0, average - asks[0][0]), cost: cents / 100 }
}
