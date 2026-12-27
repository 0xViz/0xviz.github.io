/** The Aggregated Liquidations pane's one entry point, for either data source. */
import { MARKET_DATA_SOURCE } from '@/api/marketDataSource'
import {
  AGGREGATED_LIQUIDATIONS_CHANNEL,
  parseAggregatedLiquidationEvent,
} from '@/market/aggregatedLiquidations'
import { fetchAggregatedLiquidationsBuckets } from '@/market/aggregatedLiquidationsBuckets'
import { fetchAggregatedLiquidationsHistoryPage } from '@/market/aggregatedLiquidationsHistory'
import {
  createLiquidationBucketsFeed,
  type LiquidationBucketsRead,
  type LiquidationBucketsWindow,
} from '@/market/liquidationBucketsFeed'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const directFeed = createLiquidationBucketsFeed({
  subscribe: ({ onOpenChange, onEvent }) =>
    subscribeWidgetStream(AGGREGATED_LIQUIDATIONS_CHANNEL, {
      onStateChange: (state) => onOpenChange(state === 'open'),
      onMessage: (message) => {
        if (message.type !== 'event') return
        const event = parseAggregatedLiquidationEvent(message.payload)
        if (event) onEvent(event)
      },
    }),
  fetchBuckets: (window) => fetchAggregatedLiquidationsBuckets(window),
  fetchNewestPage: (limit) => fetchAggregatedLiquidationsHistoryPage({ limit }),
})

/** Call while the pane is shown. The relay path polls and needs no stream. */
export function retainLiquidationBuckets(): () => void {
  return MARKET_DATA_SOURCE === 'direct' ? directFeed.retain() : () => {}
}

export function readLiquidationBuckets(
  window: LiquidationBucketsWindow,
  signal: AbortSignal,
): Promise<LiquidationBucketsRead> {
  return MARKET_DATA_SOURCE === 'direct'
    ? directFeed.read(window)
    : fetchAggregatedLiquidationsBuckets({ ...window, signal })
}
