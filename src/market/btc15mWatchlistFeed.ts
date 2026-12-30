/**
 * Prices of the 15-minute BTC markets that are open right now, one row per market, shared by all
 * BTC 15m Watchlist widgets on the page. Moves on to the next markets when a round ends.
 */
import { roundStart } from '@/lib/polymarketRound'
import { addRoundTrendPoint } from '@/lib/roundTrend'
import type { TrendPoint } from '@/lib/statTrend'
import {
  binaryQuotesChannel,
  fetchHyperliquidMarkets,
  fetchLighterMarket,
  fetchLighterTarget,
  HYPERLIQUID_SERIES,
  type BinaryQuote,
  type BinaryVolume,
} from '@/market/binaryMarkets'
import {
  fetchPolymarketTarget,
  fetchPolymarketVolume,
  fetchUpMarket,
  polymarketQuotesChannel,
  type PolymarketQuote,
} from '@/market/polymarketQuotes'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const TICK_MS = 1_000
const RETRY_MS = 5_000
const MAX_RETRY_MS = 60_000
const PUBLISH_MS = 250
/** Polymarket's stream has no volume, so it is asked for. */
const POLYMARKET_VOLUME_MS = 15_000
/** With a wider spread the middle says little. Outfox is often near 10¢, so the limit is above that. */
const MAX_SPREAD = 20

export const WATCHLIST_ROWS = [
  { id: 'polymarket', name: 'Polymarket', detail: 'Chainlink' },
  { id: 'lighter', name: 'Lighter', detail: 'Chainlink' },
  { id: 'outfox-chainlink', name: 'Outfox', detail: 'Hyperliquid · Chainlink' },
  { id: 'outfox-perp', name: 'Outfox', detail: 'Hyperliquid · BTC perp trades' },
  { id: 'outcome-mark', name: 'Outcome', detail: 'Hyperliquid · BTC mark price' },
] as const

export type WatchlistRowId = (typeof WATCHLIST_ROWS)[number]['id']

export type WatchlistReading = {
  /** Best prices of Up in cents; `null` until the first one arrives. */
  quote: { bid: number; ask: number } | null
  /** BTC price Up has to reach. */
  target: number | null
  /** Contracts traded on this market so far; each one pays $1 if it wins. */
  volume: number | null
  /** Price of Up in this round, one point every 10 seconds since the first watchlist was opened. */
  trend: TrendPoint[]
  live: boolean
  /** The exchange could not be asked for the market, or has none for this round. */
  isMissing: boolean
}

/** Price of Up in cents: the middle of the best prices; `null` while they are too far apart. */
export function upPrice(quote: WatchlistReading['quote']): number | null {
  return quote && quote.ask - quote.bid <= MAX_SPREAD ? (quote.bid + quote.ask) / 2 : null
}

export type WatchlistSnapshot = {
  /** Start of the round, epoch seconds. */
  start: number
  rows: Record<WatchlistRowId, WatchlistReading>
}

/** What a venue has for a round so far; it is asked again until `isComplete`. */
type Found = {
  channel: string | null
  /** Row of each market in the channel; one entry without a key for a single market. */
  rowOf: (market: number | null) => WatchlistRowId | undefined
  targets: Partial<Record<WatchlistRowId, number | null>>
  isComplete: boolean
}

type Venue = {
  rows: readonly WatchlistRowId[]
  find: (start: number) => Promise<Found>
  found: Found | null
  channel: string | null
  leave: (() => void) | null
  attempts: number
  askAt: number
}

async function findSingle(
  row: WatchlistRowId,
  start: number,
  channelOf: (start: number) => Promise<string | null>,
  targetOf: (start: number) => Promise<number | null>,
): Promise<Found> {
  // A missing target must not hold back the prices.
  const [channel, target] = await Promise.all([channelOf(start), targetOf(start).catch(() => null)])
  return {
    channel,
    rowOf: () => row,
    targets: { [row]: target },
    isComplete: channel !== null && target !== null,
  }
}

const venue = (rows: Venue['rows'], find: Venue['find']): Venue => ({
  rows,
  find,
  found: null,
  channel: null,
  leave: null,
  attempts: 0,
  askAt: 0,
})

const venues: Venue[] = [
  venue(['polymarket'], (start) =>
    findSingle(
      'polymarket',
      start,
      async () => {
        const market = await fetchUpMarket(start)
        return market && polymarketQuotesChannel(market.token)
      },
      fetchPolymarketTarget,
    ),
  ),
  venue(['lighter'], (start) =>
    findSingle(
      'lighter',
      start,
      async () => {
        const market = await fetchLighterMarket(start)
        return market === null ? null : binaryQuotesChannel('lighter', [market])
      },
      fetchLighterTarget,
    ),
  ),
  venue(HYPERLIQUID_SERIES, async (start) => {
    const markets = await fetchHyperliquidMarkets(start)
    return {
      channel: markets.length
        ? binaryQuotesChannel('hyperliquid', markets.map(({ market }) => market))
        : null,
      rowOf: (id) => markets.find(({ market }) => market === id)?.series,
      targets: Object.fromEntries(markets.map(({ series, target }) => [series, target])),
      isComplete: markets.length === HYPERLIQUID_SERIES.length,
    }
  }),
]

const emptySnapshot = (start: number): WatchlistSnapshot => ({
  start,
  rows: Object.fromEntries(
    WATCHLIST_ROWS.map(({ id }): [WatchlistRowId, WatchlistReading] => [
      id,
      { quote: null, target: null, volume: null, trend: [], live: false, isMissing: false },
    ]),
  ) as WatchlistSnapshot['rows'],
})

let snapshot = emptySnapshot(0)
let latest = snapshot
let publishTimer: ReturnType<typeof setTimeout> | null = null
let tickTimer: ReturnType<typeof setInterval> | null = null
let polymarketVolumeAt = 0
const listeners = new Set<() => void>()

function publish() {
  if (publishTimer) clearTimeout(publishTimer)
  publishTimer = null
  snapshot = latest
  for (const listener of [...listeners]) listener()
}

function update(row: WatchlistRowId, change: Partial<WatchlistReading>) {
  latest = { ...latest, rows: { ...latest.rows, [row]: { ...latest.rows[row], ...change } } }
  publishTimer ??= setTimeout(publish, PUBLISH_MS)
}

function leave(item: Venue) {
  item.leave?.()
  item.leave = null
  item.channel = null
}

function follow(item: Venue, { channel, rowOf }: Found) {
  if (!channel || item.channel === channel) return
  leave(item)
  item.channel = channel
  item.leave = subscribeWidgetStream(channel, {
    onStateChange: (state) => {
      for (const row of item.rows) update(row, { live: state === 'open' })
    },
    onMessage: (message) => {
      if (message.type !== 'event') return
      const payload = message.payload as PolymarketQuote | BinaryQuote | BinaryVolume
      const row = rowOf('market' in payload ? payload.market : null)
      if (!row) return
      if ('bid' in payload) update(row, { quote: { bid: payload.bid, ask: payload.ask } })
      if ('volume' in payload && payload.volume !== latest.rows[row].volume) {
        update(row, { volume: payload.volume })
      }
    },
  })
}

function ask(item: Venue, start: number) {
  item.askAt = Date.now() + Math.min(RETRY_MS * 2 ** item.attempts, MAX_RETRY_MS)
  item.attempts += 1
  const isCurrent = () => latest.start === start && tickTimer !== null
  item.find(start).then(
    (found) => {
      if (!isCurrent()) return
      item.found = found
      for (const row of item.rows) {
        const target = found.targets[row]
        update(row, {
          isMissing: found.channel === null || target === undefined,
          ...(target ? { target } : {}),
        })
      }
      follow(item, found)
    },
    () => {
      if (!isCurrent()) return
      for (const row of item.rows) update(row, { isMissing: latest.rows[row].quote === null })
    },
  )
}

function askPolymarketVolume(start: number) {
  polymarketVolumeAt = Date.now() + POLYMARKET_VOLUME_MS
  fetchPolymarketVolume(start).then(
    (volume) => {
      if (volume === null || latest.start !== start || !tickTimer) return
      update('polymarket', { volume })
    },
    // The last volume stays until the next answer.
    () => undefined,
  )
}

function addTrendPoints() {
  for (const { id } of WATCHLIST_ROWS) {
    const { quote, live, trend } = latest.rows[id]
    const price = live ? upPrice(quote) : null
    if (price === null) continue
    const next = addRoundTrendPoint(trend, price, Date.now() / 1000)
    if (next !== trend) update(id, { trend: next })
  }
}

function tick() {
  const start = roundStart(Date.now() / 1000)
  if (latest.start !== start) {
    latest = emptySnapshot(start)
    for (const item of venues) {
      leave(item)
      Object.assign(item, { found: null, attempts: 0, askAt: 0 })
    }
    polymarketVolumeAt = 0
    publish()
  }
  addTrendPoints()
  if (Date.now() >= polymarketVolumeAt) askPolymarketVolume(start)
  for (const item of venues) {
    if (item.found && !item.leave) follow(item, item.found)
    if (!item.found?.isComplete && Date.now() >= item.askAt) ask(item, start)
  }
}

export function readWatchlist(): WatchlistSnapshot {
  return snapshot
}

export function subscribeWatchlist(listener: () => void): () => void {
  listeners.add(listener)
  if (!tickTimer) {
    tickTimer = setInterval(tick, TICK_MS)
    tick()
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    if (tickTimer) clearInterval(tickTimer)
    tickTimer = null
    venues.forEach(leave)
  }
}
