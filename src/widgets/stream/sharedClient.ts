/**
 * One WebSocket per relay channel, shared by every widget that needs it.
 *
 * The client of a channel owns socket behaviour (URL, reconnect backoff, message
 * validation): `createRelayKlineStream` for relay candles, `WidgetStreamClient` for
 * the other relay channels. This module adds the sharing rule on top: the channel name is
 * the subscription identity, so two BTC Perp panels on the same symbol and
 * interval share one `kline` socket instead of opening one each, and the
 * `liquidations` channel is dialed once for the whole page (Issue #238).
 *
 * Candle, ticker, trade, Polymarket, Lighter and Hyperliquid binary market, order book, account-fill and liquidation channels connect to the exchange directly; every other
 * channel still goes through the backend relay.
 */
import { fetchMarketKlines, fetchMarketKlinesHistory } from '@/api/client'
import { MARKET_DATA_SOURCE } from '@/api/marketDataSource'
import {
  createSharedStreamHub,
  type SharedStreamClient,
  type SharedStreamHandlers,
} from '@/lib/streamSubscriptionRegistry'
import { AGGREGATED_LIQUIDATIONS_CHANNEL } from '@/market/aggregatedLiquidations'
import { BINANCE_SPOT_BOOK_CHANNEL, createSpotBookStream } from '@/market/binanceSpotBook'
import { BINANCE_TRADES_CHANNEL, createBinanceTradesStream } from '@/market/binanceTrades'
import { createBinaryQuotesStream, parseBinaryQuotesChannel } from '@/market/binaryMarkets'
import { createDirectKlineStream } from '@/market/directKlineStream'
import { parseHyperliquidUserFillsChannel } from '@/market/hyperliquidAccount'
import { createDirectUserFillsStream } from '@/market/hyperliquidFillsDirect'
import { createHyperliquidTradesStream, HYPERLIQUID_TRADES_CHANNEL } from '@/market/hyperliquidTrades'
import { createDirectLiquidationsStream } from '@/market/liquidationsDirect'
import { createOrderBookStream, parseOrderBookChannel } from '@/market/orderbookStreams'
import { createPerpTickerStream, parsePerpTickerChannel } from '@/market/perpTicker'
import { createPolymarketQuotesStream, parsePolymarketQuotesChannel } from '@/market/polymarketQuotes'
import { createRelayKlineStream } from '@/market/relayKlineStream'
import { parseMarketKlineChannel } from '@/market/types'
import {
  buildWidgetStreamWebSocketUrl,
  WidgetStreamClient,
  type WidgetStreamConnectionState,
} from '@/widgets/stream/client'
import type { ServerMessage } from '@/widgets/stream/messages'

export type WidgetStreamSubscription = SharedStreamHandlers<
  ServerMessage,
  WidgetStreamConnectionState
>

const hub = createSharedStreamHub<ServerMessage, WidgetStreamConnectionState>({
  createClient: (channel, handlers): SharedStreamClient<WidgetStreamConnectionState> => {
    // The backend relays no trades, tickers or Polymarket quotes, so these are direct in both modes.
    if (channel === BINANCE_TRADES_CHANNEL) return createBinanceTradesStream({ channel, ...handlers })
    if (channel === BINANCE_SPOT_BOOK_CHANNEL) return createSpotBookStream({ channel, ...handlers })
    if (channel === HYPERLIQUID_TRADES_CHANNEL) {
      return createHyperliquidTradesStream({ channel, ...handlers })
    }
    const tokenId = parsePolymarketQuotesChannel(channel)
    if (tokenId) return createPolymarketQuotesStream({ channel, tokenId, ...handlers })
    const binary = parseBinaryQuotesChannel(channel)
    if (binary) return createBinaryQuotesStream({ channel, ...binary, ...handlers })
    const orderBook = parseOrderBookChannel(channel)
    if (orderBook) return createOrderBookStream({ channel, ...orderBook, ...handlers })
    const tickerExchange = parsePerpTickerChannel(channel)
    if (tickerExchange) {
      return createPerpTickerStream({ channel, exchange: tickerExchange, ...handlers })
    }
    if (MARKET_DATA_SOURCE === 'direct') {
      const kline = parseMarketKlineChannel(channel)
      if (kline) return createDirectKlineStream({ channel, ...kline, ...handlers })
      const address = parseHyperliquidUserFillsChannel(channel)
      if (address) return createDirectUserFillsStream({ channel, address, ...handlers })
      if (channel === AGGREGATED_LIQUIDATIONS_CHANNEL) {
        return createDirectLiquidationsStream({ channel, ...handlers })
      }
    }
    const relayKline = parseMarketKlineChannel(channel)
    if (relayKline) {
      return createRelayKlineStream({
        channel,
        url: buildWidgetStreamWebSocketUrl(channel),
        ...relayKline,
        reader: { latest: fetchMarketKlines, history: fetchMarketKlinesHistory },
        ...handlers,
      })
    }
    return new WidgetStreamClient({
      channel,
      onMessage: handlers.onMessage,
      onStateChange: handlers.onStateChange,
      onError: handlers.onError,
    })
  },
})

/**
 * Joins `channel`, opening it when this is the first subscriber, and returns
 * the unsubscribe for that widget. The socket stays open while any other
 * widget is still subscribed, so a panel unmount never interrupts a live feed
 * another panel is drawing.
 */
export function subscribeWidgetStream(
  channel: string,
  handlers: WidgetStreamSubscription,
): () => void {
  return hub.subscribe(channel, handlers)
}

/** Live subscribers on a channel (diagnostics and tests). */
export function widgetStreamSubscriberCount(channel: string): number {
  return hub.subscriberCount(channel)
}

/** Open relay connections; at most one per channel (diagnostics and tests). */
export function widgetStreamConnectionCount(): number {
  return hub.openConnectionCount()
}
