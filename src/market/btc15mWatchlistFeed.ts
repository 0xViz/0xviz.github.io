/**
 * Prices of the 15-minute BTC markets that are open right now, one row per market, shared by all
 * BTC 15m Watchlist and BTC 15m Odds widgets on the page. Only the exchanges somebody looks at are
 * read. Moves on to the next markets when a round ends.
 */
import { roundStart } from '@/lib/polymarketRound'
import { addRoundTrendPoint, hasRoundTrendGap } from '@/lib/roundTrend'
import { mergeTrendHistory, type TrendPoint } from '@/lib/statTrend'
import {
  binaryQuotesChannel,
  fetchHyperliquidMarkets,
  fetchLighterMarket,
  fetchLighterTarget,
  HYPERLIQUID_SERIES,
  type BinaryQuote,
  type BinaryVolume,
} from '@/market/binaryMarkets'
import { BTC_15M_MARKETS, middlePrice, type Btc15mMarketId } from '@/market/btc15mMarkets'
import { fetchOddsHistory } from '@/market/oddsHistory'
import {
  fetchPolymarketTarget,
  fetchPolymarketVolume,
  fetchUpMarket,
  parsePolymarketQuotesChannel,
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

export type WatchlistReading = {
  /** Best prices of Up in cents; `null` until the first one arrives. */
  quote: { bid: number; ask: number } | null
  /** The market's id on Lighter or Hyperliquid; known with the first quote. */
  market: number | null
  /** BTC price Up has to reach. */
  target: number | null
  /** Contracts traded on this market so far; each one pays $1 if it wins. */
  volume: number | null
  /** Price of Up in this round, one point every 10 seconds; what a watchlist missed is read from the exchange. */
  trend: TrendPoint[]
  live: boolean
  /** The exchange could not be asked for the market, or has none for this round. */
  isMissing: boolean
}

export type WatchlistSnapshot = {
  /** Start of the round, epoch seconds. */
  start: number
  rows: Record<Btc15mMarketId, WatchlistReading>
}

/** What a venue has for a round so far; it is asked again until `isComplete`. */
type Found = {
  channel: string | null
  /** Row of each market in the channel; one entry without a key for a single market. */
  rowOf: (market: number | null) => Btc15mMarketId | undefined
  targets: Partial<Record<Btc15mMarketId, number | null>>
  isComplete: boolean
}

type Venue = {
  rows: readonly Btc15mMarketId[]
  find: (start: number) => Promise<Found>
  found: Found | null
  channel: string | null
  leave: (() => void) | null
  attempts: number
  askAt: number
}

async function findSingle(
  row: Btc15mMarketId,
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
    BTC_15M_MARKETS.map(({ id }): [Btc15mMarketId, WatchlistReading] => [
      id,
      {
        quote: null,
        market: null,
        target: null,
        volume: null,
        trend: [],
        live: false,
        isMissing: false,
      },
    ]),
  ) as WatchlistSnapshot['rows'],
})

let snapshot = emptySnapshot(0)
let latest = snapshot
let publishTimer: ReturnType<typeof setTimeout> | null = null
let tickTimer: ReturnType<typeof setInterval> | null = null
let polymarketVolumeAt = 0
/** Rows whose past prices were asked for since the round started or their connection was lost. */
const historyAsked = new Set<Btc15mMarketId>()
const ALL_MARKETS: readonly Btc15mMarketId[] = BTC_15M_MARKETS.map(({ id }) => id)
/** The markets each listener looks at. */
const listeners = new Map<() => void, readonly Btc15mMarketId[]>()

function publish() {
  if (publishTimer) clearTimeout(publishTimer)
  publishTimer = null
  snapshot = latest
  for (const listener of [...listeners.keys()]) listener()
}

function update(row: Btc15mMarketId, change: Partial<WatchlistReading>) {
  latest = { ...latest, rows: { ...latest.rows, [row]: { ...latest.rows[row], ...change } } }
  publishTimer ??= setTimeout(publish, PUBLISH_MS)
}

const isWanted = (item: Venue) =>
  [...listeners.values()].some((markets) => markets.some((id) => item.rows.includes(id)))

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
      for (const row of item.rows) {
        update(row, { live: state === 'open' })
        if (state === 'reconnecting') historyAsked.delete(row)
      }
    },
    onMessage: (message) => {
      if (message.type !== 'event') return
      const payload = message.payload as PolymarketQuote | BinaryQuote | BinaryVolume
      const row = rowOf('market' in payload ? payload.market : null)
      if (!row) return
      if ('bid' in payload) {
        update(row, {
          quote: { bid: payload.bid, ask: payload.ask },
          market: 'market' in payload ? payload.market : null,
        })
      }
      if ('volume' in payload && payload.volume !== latest.rows[row].volume) {
        update(row, { volume: payload.volume })
      }
    },
  })
}

function ask(item: Venue, start: number) {
  item.askAt = Date.now() + Math.min(RETRY_MS * 2 ** item.attempts, MAX_RETRY_MS)
  item.attempts += 1
  const isCurrent = () => latest.start === start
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
      if (isWanted(item)) follow(item, found)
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
  for (const { id } of BTC_15M_MARKETS) {
    const { quote, live, trend } = latest.rows[id]
    const price = live && quote ? middlePrice(quote) : null
    if (price === null) continue
    const next = addRoundTrendPoint(trend, price, Date.now() / 1000)
    if (next !== trend) update(id, { trend: next })
  }
}

/** Past prices for the lines of the watchlist; a BTC 15m Odds card reads its own. */
function askTrendHistory(start: number) {
  if (![...listeners.values()].includes(ALL_MARKETS)) return
  for (const item of venues) {
    for (const row of item.rows) {
      const { market, live, trend } = latest.rows[row]
      const source = market ?? parsePolymarketQuotesChannel(item.channel ?? '')
      if (!live || source === null || historyAsked.has(row) || !hasRoundTrendGap(trend, start)) {
        continue
      }
      historyAsked.add(row)
      fetchOddsHistory(row, String(source), start).then(
        (history) => {
          if (latest.start !== start) return
          update(row, { trend: mergeTrendHistory(history, latest.rows[row].trend) })
        },
        // The line then starts with the live prices.
        () => undefined,
      )
    }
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
    historyAsked.clear()
    publish()
  }
  addTrendPoints()
  askTrendHistory(start)
  for (const item of venues) {
    if (!isWanted(item)) continue
    if (item.rows.includes('polymarket') && Date.now() >= polymarketVolumeAt) {
      askPolymarketVolume(start)
    }
    if (item.found && !item.leave) follow(item, item.found)
    if (!item.found?.isComplete && Date.now() >= item.askAt) ask(item, start)
  }
}

export function readWatchlist(): WatchlistSnapshot {
  return snapshot
}

/** `listener` must be a function of its own for every subscription. */
export function subscribeWatchlist(
  listener: () => void,
  markets: readonly Btc15mMarketId[] = ALL_MARKETS,
): () => void {
  listeners.set(listener, markets)
  tickTimer ??= setInterval(tick, TICK_MS)
  tick()
  return () => {
    listeners.delete(listener)
    for (const item of venues) {
      if (!item.leave || isWanted(item)) continue
      leave(item)
      // Who comes back later must not see an old price as a live one.
      for (const row of item.rows) update(row, { quote: null, live: false })
    }
    if (listeners.size > 0) return
    if (tickTimer) clearInterval(tickTimer)
    tickTimer = null
  }
}
