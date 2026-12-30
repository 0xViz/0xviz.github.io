/** Past Binance USD-M BTCUSDT trades, read backwards from now. */
import type { PerpTrade } from './binanceTrades.ts'
import { requestBinanceRows, type BinanceRequestDeps } from './binanceRequest.ts'
import { invalidMarketResponse, readMarketNumber } from './directMarketRequest.ts'

const TRADES_URL = 'https://fapi.binance.com/fapi/v1/aggTrades'
const PAGE_LIMIT = 1000
/**
 * A page costs 20 of the 2400 request weight per minute that all charts share, four times as much
 * as 1000 candles. The first pages, about the last 15 minutes on a normal day, arrive at once.
 * Older ones follow one by one, slowly enough to leave most of the weight to the charts.
 */
const PAGE_COST = { weight: 20, budget: 'detail' } as const
const BURST_PAGES = 20
const PACED_PAGE_MS = 3000
/** Only an extreme rush needs more; its oldest part then stays on minute candles. */
const MAX_PAGES = 80

type Page = { firstId: number; trades: PerpTrade[] }

async function fetchPage(fromId: number | null, deps: BinanceRequestDeps): Promise<Page> {
  const query = new URLSearchParams({ symbol: 'BTCUSDT', limit: String(PAGE_LIMIT) })
  if (fromId !== null) query.set('fromId', String(fromId))
  const rows = await requestBinanceRows(`${TRADES_URL}?${query}`, PAGE_COST, deps)
  const read = (row: unknown, field: string) =>
    readMarketNumber('Binance', (row as Record<string, unknown> | null)?.[field])
  if (rows.length === 0) throw invalidMarketResponse('Binance')
  return {
    firstId: read(rows[0], 'a'),
    trades: rows.map((row) => ({ price: read(row, 'p'), time: read(row, 'T') / 1000 })),
  }
}

/**
 * Delivers the trades since `from` (epoch seconds) page by page, the newest page first. `onReached`
 * is told how far back there is no hole any more, so that a later call can go on from there.
 */
export async function fetchTradesSince(
  from: number,
  onTrades: (trades: PerpTrade[]) => void,
  {
    pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    beforeId = null,
    onReached,
    ...deps
  }: BinanceRequestDeps & {
    pause?: (ms: number) => Promise<void>
    /** Only trades before this one. */
    beforeId?: number | null
    onReached?: (oldest: { id: number; time: number }) => void
  } = {},
): Promise<void> {
  const deliver = ({ trades }: Page) => onTrades(trades.filter((trade) => trade.time >= from))
  const first = beforeId === null ? null : Math.max(0, beforeId - PAGE_LIMIT)
  const newest = await fetchPage(first, deps)
  deliver(newest)

  let nextId = newest.firstId
  let oldest = newest.trades[0].time
  let pageSeconds = Math.max(1, newest.trades.at(-1)!.time - oldest)
  let read = 1
  onReached?.({ id: nextId, time: oldest })
  // Ids have no gaps, so the pages that should reach `from` are read at the same time.
  while (oldest > from && nextId > 0 && read < MAX_PAGES) {
    const isPaced = read >= BURST_PAGES
    if (isPaced) await pause(PACED_PAGE_MS)
    const count = isPaced
      ? 1
      : Math.min(BURST_PAGES - read, Math.ceil((oldest - from) / pageSeconds))
    read += count
    const pages = await Promise.all(
      Array.from({ length: count }, async (_, index) => {
        const page = await fetchPage(Math.max(0, nextId - PAGE_LIMIT * (index + 1)), deps)
        deliver(page)
        return page
      }),
    )
    const last = pages.at(-1)!
    pageSeconds = Math.max(1, (oldest - last.trades[0].time) / count)
    nextId = last.firstId
    oldest = last.trades[0].time
    onReached?.({ id: nextId, time: oldest })
  }
}
