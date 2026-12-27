/**
 * Fixed-range volume profile source candles read straight from the exchange.
 *
 * Mirrors the backend `/klines/volume-profile` route: the finest source interval
 * that keeps the range at or below 5000 candles, plus Hyperliquid's availability
 * metadata so a range older than its horizon is reported instead of drawn empty.
 */
import {
  FIXED_RANGE_VP_SOURCE_INTERVALS,
  type FixedRangeVolumeProfileKlinesResponse,
  type FixedRangeVolumeProfileSourceInterval,
} from '../api/fixedRangeVolumeProfileClient.ts'
import { fetchBinanceKlinesRange } from './binanceKlinesDirect.ts'
import type { DirectMarketDeps } from './directMarketRequest.ts'
import {
  fetchHyperliquidKlinesRange,
  hyperliquidAvailableFromSeconds,
} from './hyperliquidKlinesDirect.ts'
import { HYPERLIQUID_HISTORY_LIMIT_CANDLES, marketSymbolForExchange } from './marketExchange.ts'
import { SOURCE_INTERVAL_DURATION_SECONDS } from './sourceInterval.ts'
import type { MarketExchange } from './types.ts'

export const VOLUME_PROFILE_MAX_SOURCE_CANDLES = 5000

export function selectVolumeProfileSourceInterval(
  startTime: number,
  endTime: number,
): FixedRangeVolumeProfileSourceInterval {
  // Ordered finest first.
  const interval = FIXED_RANGE_VP_SOURCE_INTERVALS.find(
    (candidate) =>
      Math.ceil((endTime - startTime) / SOURCE_INTERVAL_DURATION_SECONDS[candidate]) <=
      VOLUME_PROFILE_MAX_SOURCE_CANDLES,
  )
  if (!interval) throw new Error('Time range is too large for a volume profile')
  return interval
}

export async function fetchVolumeProfileKlinesDirect(
  exchange: MarketExchange,
  startTime: number,
  endTime: number,
  deps: DirectMarketDeps = {},
): Promise<FixedRangeVolumeProfileKlinesResponse> {
  const interval = selectVolumeProfileSourceInterval(startTime, endTime)
  const isHyperliquid = exchange === 'hyperliquid'
  const fetchRange = isHyperliquid ? fetchHyperliquidKlinesRange : fetchBinanceKlinesRange
  const candles = await fetchRange(interval, startTime * 1000, endTime * 1000 - 1, deps)
  const availableFrom = isHyperliquid
    ? hyperliquidAvailableFromSeconds(interval, (deps.now ?? Date.now)())
    : null
  return {
    exchange,
    symbol: marketSymbolForExchange(exchange),
    start_time: startTime,
    end_time: endTime,
    source_interval: interval,
    candles,
    history_limit: isHyperliquid ? HYPERLIQUID_HISTORY_LIMIT_CANDLES : null,
    available_from: availableFrom,
    history_unavailable: availableFrom !== null && startTime < availableFrom,
  }
}
