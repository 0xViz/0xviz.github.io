/**
 * Binance's BTCUSDT spot order book, read by the browser from the exchange: a whole book of the
 * best 5,000 prices of each side once, then its changes every second.
 *
 * The spot book is used because the one of the perpetual ends about $120 from the price.
 */
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'

export const BINANCE_SPOT_BOOK_CHANNEL = 'binance.btcusdt.spot-book'
const SNAPSHOT_URL = 'https://data-api.binance.vision/api/v3/depth?symbol=BTCUSDT&limit=5000'
const SNAPSHOT_TIMEOUT_MS = 15_000

/** Dollars of price in one row. */
export const BOOK_ROW_STEP = 10
/** A new wall takes so long to reach its full strength. */
const RISE_SECONDS = 30

type Level = [price: number, size: number]
export type SpotBookChange = { first: number; last: number; bids: Level[]; asks: Level[] }
export type SpotBookSnapshot = { last: number; bids: Level[]; asks: Level[] }
export type SpotBook = {
  last: number
  bids: Map<number, number>
  asks: Map<number, number>
  /** Prices the snapshot reached. Beyond them the changes tell only a part. */
  low: number
  high: number
}
/** Dollars waiting in each row, by its number: the row starts at `number * BOOK_ROW_STEP`. */
export type BookRows = ReadonlyMap<number, { bid: number; ask: number }>

function parseLevels(value: unknown): Level[] | null {
  if (!Array.isArray(value)) return null
  const levels = value.map((level): Level => [Number(level?.[0]), Number(level?.[1])])
  return levels.every(([price, size]) => price > 0 && size >= 0 && Number.isFinite(price + size))
    ? levels
    : null
}

/** `null` for every message that is not a change of this book. */
export function parseSpotBookChange(data: unknown): SpotBookChange | null {
  let message: Record<string, unknown> | null
  try {
    message = JSON.parse(String(data))
  } catch {
    return null
  }
  if (message?.e !== 'depthUpdate' || message.s !== 'BTCUSDT') return null
  const bids = parseLevels(message.b)
  const asks = parseLevels(message.a)
  const first = Number(message.U)
  const last = Number(message.u)
  return bids && asks && first > 0 && last >= first ? { first, last, bids, asks } : null
}

export function parseSpotBookSnapshot(value: unknown): SpotBookSnapshot | null {
  const message = value as Record<string, unknown> | null
  const bids = parseLevels(message?.bids)
  const asks = parseLevels(message?.asks)
  const last = Number(message?.lastUpdateId)
  return bids?.length && asks?.length && last > 0 ? { last, bids, asks } : null
}

export async function fetchSpotBookSnapshot(): Promise<SpotBookSnapshot> {
  const response = await fetch(SNAPSHOT_URL, { signal: AbortSignal.timeout(SNAPSHOT_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`Binance spot book: HTTP ${response.status}`)
  const snapshot = parseSpotBookSnapshot(await response.json())
  if (!snapshot) throw new Error('Binance spot book: unexpected answer')
  return snapshot
}

export function openSpotBook({ last, bids, asks }: SpotBookSnapshot): SpotBook {
  return {
    last,
    bids: new Map(bids),
    asks: new Map(asks),
    low: bids[bids.length - 1][0],
    high: asks[asks.length - 1][0],
  }
}

/** `false` when a change before this one is missing: the book is wrong from then on. */
export function applySpotBookChange(book: SpotBook, change: SpotBookChange): boolean {
  if (change.last <= book.last) return true
  if (change.first > book.last + 1) return false
  for (const side of ['bids', 'asks'] as const) {
    for (const [price, size] of change[side]) {
      if (size === 0) book[side].delete(price)
      else book[side].set(price, size)
    }
  }
  book.last = change.last
  return true
}

/** Middle of the best prices, or `null` while a side is empty. */
export function spotBookMiddle({ bids, asks }: SpotBook): number | null {
  let bid = 0
  let ask = Infinity
  for (const price of bids.keys()) if (price > bid) bid = price
  for (const price of asks.keys()) if (price < ask) ask = price
  return bid > 0 && ask < Infinity ? (bid + ask) / 2 : null
}

export function spotBookRows({ bids, asks, low, high }: SpotBook): BookRows {
  const rows = new Map<number, { bid: number; ask: number }>()
  const add = (levels: Map<number, number>, side: 'bid' | 'ask') => {
    for (const [price, size] of levels) {
      if (price < low || price > high) continue
      const index = Math.floor(price / BOOK_ROW_STEP)
      let row = rows.get(index)
      if (!row) rows.set(index, (row = { bid: 0, ask: 0 }))
      row[side] += price * size
    }
  }
  add(bids, 'bid')
  add(asks, 'ask')
  return rows
}

/**
 * Lets what is new in a row grow over `RISE_SECONDS`, and takes away at once what has left it.
 * Orders that only show up for a moment stay faint this way.
 */
export function riseRows(
  before: BookRows,
  now: BookRows,
  seconds: number,
  /** Prices known before: what lies outside was not new, only out of reach. */
  known: { low: number; high: number },
): BookRows {
  const part = seconds / RISE_SECONDS
  const rows = new Map<number, { bid: number; ask: number }>()
  for (const [index, row] of now) {
    const low = index * BOOK_ROW_STEP
    if (low < known.low || low + BOOK_ROW_STEP > known.high) {
      rows.set(index, row)
      continue
    }
    const old = before.get(index)
    const rise = (from: number, to: number) => Math.min(to, from + to * part)
    rows.set(index, { bid: rise(old?.bid ?? 0, row.bid), ask: rise(old?.ask ?? 0, row.ask) })
  }
  return rows
}

export function createSpotBookStream(
  options: DirectStreamHandlers & {
    channel: string
    createSocket?: (url: string) => WebSocket
  },
): DirectStreamClient<SpotBookChange> {
  return new DirectStreamClient({
    ...options,
    source: {
      url: 'wss://data-stream.binance.vision/ws/btcusdt@depth',
      parse: parseSpotBookChange,
    },
  })
}
