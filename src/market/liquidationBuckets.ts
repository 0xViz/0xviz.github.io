/**
 * The one entry point for Binance liquidations, for either data source: `direct` has what this
 * page received itself, `relay` reads the stored history of your own backend.
 */
import { MARKET_DATA_SOURCE } from '@/api/marketDataSource'
import {
  AGGREGATED_LIQUIDATIONS_CHANNEL,
  bucketAggregatedLiquidationEvents,
  parseAggregatedLiquidationEvent,
  type AggregatedLiquidationBucket,
} from '@/market/aggregatedLiquidations'
import { fetchAggregatedLiquidationsBuckets } from '@/market/aggregatedLiquidationsBuckets'
import { lastLiquidationMessageMs } from '@/market/liquidationsDirect'
import { createLiveLiquidations } from '@/market/liveLiquidations'
import type { CandleInterval } from '@/market/types'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

/** What this page received, or `null` where the backend has the history. */
export const liveLiquidations =
  MARKET_DATA_SOURCE === 'direct'
    ? createLiveLiquidations({
        lastHeardMs: lastLiquidationMessageMs,
        connect: ({ onOpenChange, onEvent }) => {
          subscribeWidgetStream(AGGREGATED_LIQUIDATIONS_CHANNEL, {
            onStateChange: (state) => onOpenChange(state === 'open'),
            onMessage: (message) => {
              if (message.type !== 'event') return
              const event = parseAggregatedLiquidationEvent(message.payload)
              if (event) onEvent(event)
            },
          })
        },
      })
    : null

/** Call while the pane is shown. The relay path polls and needs no stream. */
export function retainLiquidationBuckets(): () => void {
  return liveLiquidations?.subscribe(() => {}) ?? (() => {})
}

export type LiquidationBucketsRead = {
  buckets: AggregatedLiquidationBucket[]
  truncated: boolean
  /** False while the stream is down: the bars stay, but they are not up to date. */
  isCurrent: boolean
}

export async function readLiquidationBuckets(
  window: {
    interval: CandleInterval
    /** Epoch milliseconds, inclusive. */
    from: number
    /** Epoch milliseconds, exclusive. */
    to: number
  },
  signal: AbortSignal,
): Promise<LiquidationBucketsRead> {
  if (!liveLiquidations) {
    return { ...(await fetchAggregatedLiquidationsBuckets({ ...window, signal })), isCurrent: true }
  }
  const events = liveLiquidations
    .events()
    .filter(({ tradeTime }) => tradeTime >= window.from && tradeTime < window.to)
  return {
    buckets: bucketAggregatedLiquidationEvents(events, window.interval),
    truncated: false,
    isCurrent: liveLiquidations.isOpen(),
  }
}
