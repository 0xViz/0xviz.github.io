/**
 * The price of Up in the 15-minute BTC market that is open on Polymarket right now, shared by all
 * BTC 15m Odds widgets on the page that show Polymarket. Moves on to the next market when a round ends.
 */
import { ROUND_SECONDS, roundStart } from '@/lib/polymarketRound'
import {
  fetchUpMarket,
  polymarketQuotesChannel,
  type PolymarketQuote,
  type UpMarket,
} from '@/market/polymarketQuotes'
import type { WidgetStreamConnectionState } from '@/widgets/stream/client'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const TICK_MS = 1_000
const RETRY_MS = 5_000
/** The next market exists long before it starts, so its token is known in time. */
const LOOK_AHEAD_SECONDS = 60
const PUBLISH_MS = 200

export type PolymarketOddsReading = {
  /** Start of the round, epoch seconds. */
  start: number
  /** Polymarket's name of the market. */
  name: string | null
  /** Token of Up. */
  token: string | null
  /** Price of Up in cents. */
  up: number | null
  connection: WidgetStreamConnectionState
  /** Polymarket could not be asked for the market, or has none for this round. */
  isMissing: boolean
}

const emptyReading = (start: number): PolymarketOddsReading => ({
  start,
  name: null,
  token: null,
  up: null,
  connection: 'connecting',
  isMissing: false,
})

let reading = emptyReading(0)
let latest = reading
let isWide = false
let publishTimer: ReturnType<typeof setTimeout> | null = null
let tickTimer: ReturnType<typeof setInterval> | null = null
let unsubscribeQuotes: (() => void) | null = null
const markets = new Map<number, UpMarket>()
const askedAt = new Map<number, number>()
const listeners = new Set<() => void>()

function publish() {
  if (publishTimer) clearTimeout(publishTimer)
  publishTimer = null
  reading = latest
  for (const listener of [...listeners]) listener()
}

function update(change: Partial<PolymarketOddsReading>) {
  latest = { ...latest, ...change }
  publishTimer ??= setTimeout(publish, PUBLISH_MS)
}

function applyQuote({ kind, value }: PolymarketQuote) {
  if (kind !== 'trade') isWide = kind === 'wide'
  if (kind === 'trade' ? !isWide : isWide && latest.up !== null) return
  update({ up: value })
}

function leave() {
  unsubscribeQuotes?.()
  unsubscribeQuotes = null
}

function follow({ token, name }: UpMarket) {
  update({ name, token })
  unsubscribeQuotes = subscribeWidgetStream(polymarketQuotesChannel(token), {
    onStateChange: (connection) => update({ connection }),
    onMessage: (message) => {
      if (message.type === 'event') applyQuote(message.payload as PolymarketQuote)
    },
  })
}

function findMarket(start: number) {
  if (markets.has(start) || Date.now() - (askedAt.get(start) ?? 0) < RETRY_MS) return
  askedAt.set(start, Date.now())
  const miss = () => {
    if (latest.start === start) update({ isMissing: true })
  }
  fetchUpMarket(start).then((market) => {
    if (!market) return miss()
    markets.set(start, market)
    if (latest.start === start) update({ isMissing: false })
    if (tickTimer) tick()
  }, miss)
}

function tick() {
  const now = Date.now() / 1000
  const start = roundStart(now)
  if (latest.start !== start) {
    leave()
    isWide = false
    for (const known of [markets, askedAt]) {
      for (const round of known.keys()) if (round < start) known.delete(round)
    }
    latest = emptyReading(start)
    publish()
  }
  const market = markets.get(start)
  if (!market) findMarket(start)
  else if (!unsubscribeQuotes) follow(market)
  if (start + ROUND_SECONDS - now <= LOOK_AHEAD_SECONDS) findMarket(start + ROUND_SECONDS)
}

export function readPolymarketOdds(): PolymarketOddsReading {
  return reading
}

export function subscribePolymarketOdds(listener: () => void): () => void {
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
    leave()
  }
}
