/**
 * Recent Binance liquidations for the 15min Binary Wide widgets on the page: new ones from the
 * exchange, earlier ones from the stored history.
 */
import { FEED_SECONDS } from '@/lib/binaryRound'
import {
  AGGREGATED_LIQUIDATIONS_CHANNEL,
  parseAggregatedLiquidationEvent,
  type AggregatedLiquidationEvent,
} from '@/market/aggregatedLiquidations'
import {
  fetchAggregatedLiquidationsHistory,
  mergeAggregatedLiquidationEvents,
} from '@/market/aggregatedLiquidationsHistory'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

let events: AggregatedLiquidationEvent[] = []
let unsubscribe: (() => void) | null = null
const listeners = new Set<() => void>()

const oldestShown = () => Date.now() - FEED_SECONDS * 1000

function add(incoming: AggregatedLiquidationEvent[]) {
  const oldest = oldestShown()
  events = mergeAggregatedLiquidationEvents(events, incoming).filter(
    ({ tradeTime }) => tradeTime >= oldest,
  )
  for (const listener of [...listeners]) listener()
}

function connect() {
  unsubscribe = subscribeWidgetStream(AGGREGATED_LIQUIDATIONS_CHANNEL, {
    onStateChange: (connection) => {
      if (connection !== 'open') return
      fetchAggregatedLiquidationsHistory({ oldestTimeMs: oldestShown() }).then(
        (history) => add(history.events),
        () => {
          // Only new liquidations are shown then.
        },
      )
    },
    onMessage: (message) => {
      if (message.type !== 'event') return
      const event = parseAggregatedLiquidationEvent(message.payload)
      if (event) add([event])
    },
  })
}

export function readBinaryLiquidations(): AggregatedLiquidationEvent[] {
  return events
}

export function subscribeBinaryLiquidations(listener: () => void): () => void {
  listeners.add(listener)
  if (!unsubscribe) connect()
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    unsubscribe?.()
    unsubscribe = null
  }
}
