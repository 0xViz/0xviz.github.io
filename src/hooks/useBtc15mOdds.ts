import { useCallback, useSyncExternalStore } from 'react'
import { middlePrice, type Btc15mMarketId } from '@/market/btc15mMarkets'
import { readWatchlist, subscribeWatchlist } from '@/market/btc15mWatchlistFeed'
import { readPolymarketOdds, subscribePolymarketOdds } from '@/market/polymarketOddsFeed'

export type Btc15mOdds = {
  /** Start of the round, epoch seconds. */
  start: number
  /** Price of Up in cents; `null` without one. */
  up: number | null
  /** The market has answered, even if its buyers and sellers are too far apart for a price. */
  isReady: boolean
  live: boolean
  /** The exchange's own name of the market, where it has one. */
  name: string | null
  /** The market's id on its exchange, as `fetchOddsHistory` needs it. */
  source: string | null
  problem: 'missing' | 'offline' | null
}

/** Odds of the round that is open now on Polymarket, with the last trade while the spread is wide. */
export function usePolymarketOdds(): Btc15mOdds {
  const { start, name, token, up, connection, isMissing } = useSyncExternalStore(
    subscribePolymarketOdds,
    readPolymarketOdds,
    readPolymarketOdds,
  )
  return {
    start,
    up,
    isReady: up !== null,
    live: connection === 'open',
    name,
    source: token,
    problem: isMissing ? 'missing' : connection === 'reconnecting' ? 'offline' : null,
  }
}

/** Odds of the round that is open now on one market of the watchlist. */
export function useWatchlistOdds(market: Btc15mMarketId): Btc15mOdds {
  const subscribe = useCallback(
    (listener: () => void) => subscribeWatchlist(listener, [market]),
    [market],
  )
  const { start, rows } = useSyncExternalStore(subscribe, readWatchlist, readWatchlist)
  const { quote, market: id, live, isMissing } = rows[market]
  return {
    start,
    up: quote && middlePrice(quote),
    isReady: quote !== null,
    live,
    name: null,
    source: id === null ? null : String(id),
    problem: isMissing ? 'missing' : null,
  }
}
