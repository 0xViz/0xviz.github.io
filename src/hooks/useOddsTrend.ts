import { useEffect, useRef, useState } from 'react'
import { createRequestCache } from '@/lib/requestCache'
import { mergeTrendHistory, type TrendPoint } from '@/lib/statTrend'
import type { Btc15mMarketId } from '@/market/btc15mMarkets'
import { fetchOddsHistory } from '@/market/oddsHistory'

const historyCache = createRequestCache()
const HISTORY_SHARE_MS = 10_000
/** Also without a new price: the line ends at the present. */
const POINT_MS = 5_000

/**
 * Price of Up since the start of the round. Mount one per round and `source`, the market's id
 * on its exchange (`key`): a line never mixes two of them.
 */
export function useOddsTrend({
  market,
  source,
  start,
  up,
  live,
}: {
  market: Btc15mMarketId
  source: string
  start: number
  up: number | null
  live: boolean
}): TrendPoint[] {
  const [points, setPoints] = useState<TrendPoint[]>([])
  const latest = useRef<number | null>(null)
  useEffect(() => {
    latest.current = live ? up : null
  }, [live, up])

  // Again after a lost connection, to fill the gap.
  useEffect(() => {
    if (!live) return
    let active = true
    historyCache
      .share(source, HISTORY_SHARE_MS, () => fetchOddsHistory(market, source, start))
      .then(
        (history) => {
          if (active) setPoints((current) => mergeTrendHistory(history, current))
        },
        // The price does not need it: the line then starts with the live values.
        () => undefined,
      )
    return () => {
      active = false
    }
  }, [live, market, source, start])

  useEffect(() => {
    const add = () => {
      const value = latest.current
      if (value !== null) setPoints((current) => [...current, { time: Date.now() / 1000, value }])
    }
    add()
    const timer = window.setInterval(add, POINT_MS)
    return () => window.clearInterval(timer)
  }, [])

  return points
}
