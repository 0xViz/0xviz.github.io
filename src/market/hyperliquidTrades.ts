/** Live Hyperliquid BTC perpetual trades, read by the browser from the exchange. */
import type { PerpTrade } from './binanceTrades.ts'
import {
  DirectStreamClient,
  type DirectStreamHandlers,
} from './directStreamClient.ts'
import { HYPERLIQUID_WS_URL } from './hyperliquidKlinesDirect.ts'

export const HYPERLIQUID_TRADES_CHANNEL = 'hyperliquid.btc.trades'

/**
 * The BTC trades of one message, oldest first; `null` for every other message.
 * The first message after subscribing holds the trades of the last seconds.
 */
export function parseHyperliquidTrades(data: unknown): PerpTrade[] | null {
  let message: { channel?: unknown; data?: unknown } | null
  try {
    message = JSON.parse(String(data))
  } catch {
    return null
  }
  if (message?.channel !== 'trades' || !Array.isArray(message.data)) return null
  const trades = message.data.flatMap((row: Record<string, unknown> | null) => {
    const price = Number(row?.px)
    const time = Number(row?.time) / 1000
    const isTrade = row?.coin === 'BTC' && price > 0 && time > 0 && Number.isFinite(price + time)
    return isTrade ? [{ price, time }] : []
  })
  return trades.length > 0 ? trades.sort((a, b) => a.time - b.time) : null
}

export function createHyperliquidTradesStream(
  options: DirectStreamHandlers & {
    channel: string
    createSocket?: (url: string) => WebSocket
  },
): DirectStreamClient<PerpTrade[]> {
  return new DirectStreamClient({
    ...options,
    source: {
      url: HYPERLIQUID_WS_URL,
      subscribeMessage: JSON.stringify({
        method: 'subscribe',
        subscription: { type: 'trades', coin: 'BTC' },
      }),
      // It trades less often than Binance, so a quiet moment is no lost connection.
      heartbeatMessage: JSON.stringify({ method: 'ping' }),
      parse: parseHyperliquidTrades,
    },
  })
}
