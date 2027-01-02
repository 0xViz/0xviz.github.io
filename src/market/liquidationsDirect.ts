/** Live Binance BTCUSDT liquidations over the browser's own WebSocket. */
import {
  AGGREGATED_LIQUIDATIONS_EXCHANGE,
  AGGREGATED_LIQUIDATIONS_SYMBOL,
  parseAggregatedLiquidationEvent,
  type AggregatedLiquidationEvent,
} from './aggregatedLiquidations.ts'
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'

const SIDE_BY_ORDER_SIDE: Record<string, 'long' | 'short'> = { SELL: 'long', BUY: 'short' }

/**
 * Mirrors `normalize_force_order_event` in
 * `backend/app/market/binance_usdm_liquidations.py`. The id is built from the
 * same raw fields, so the same event has one id on both paths.
 */
export function parseBinanceForceOrder(data: unknown): AggregatedLiquidationEvent | null {
  let event: { e?: unknown; E?: unknown; o?: Record<string, unknown> } | null
  try {
    event = JSON.parse(String(data))
  } catch {
    return null
  }
  const order = event?.e === 'forceOrder' ? event.o : null
  if (!event || !order || typeof order !== 'object') return null
  const tradeTime = order.T ?? event.E
  return parseAggregatedLiquidationEvent({
    exchange: AGGREGATED_LIQUIDATIONS_EXCHANGE,
    symbol: order.s,
    side: SIDE_BY_ORDER_SIDE[String(order.S)],
    price: order.ap,
    quantity: order.z,
    time: event.E,
    trade_time: tradeTime,
    id: [
      AGGREGATED_LIQUIDATIONS_EXCHANGE,
      AGGREGATED_LIQUIDATIONS_SYMBOL,
      order.S,
      event.E,
      tradeTime,
      order.z,
      order.ap,
    ].join('|'),
  })
}

let lastMessageMs = 0

/** When Binance last sent anything here, a liquidation or the reply to a heartbeat. */
export function lastLiquidationMessageMs(): number {
  return lastMessageMs
}

/** What happens during a disconnect is lost: Binance offers no past liquidations. */
export function createDirectLiquidationsStream({
  channel,
  createSocket,
  ...handlers
}: DirectStreamHandlers & {
  channel: string
  createSocket?: (url: string) => WebSocket
}): DirectStreamClient<AggregatedLiquidationEvent> {
  return new DirectStreamClient({
    channel,
    createSocket,
    ...handlers,
    source: {
      url: `wss://fstream.binance.com/market/ws/${AGGREGATED_LIQUIDATIONS_SYMBOL.toLowerCase()}@forceOrder`,
      // Minutes can pass without a liquidation; the reply proves the link is alive.
      heartbeatMessage: JSON.stringify({ method: 'LIST_SUBSCRIPTIONS', id: 1 }),
      parse: (data) => {
        lastMessageMs = Date.now()
        return parseBinanceForceOrder(data)
      },
    },
  })
}
