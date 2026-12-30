/**
 * Live Binance USD-M BTCUSDT trades, read by the browser from the exchange.
 *
 * The ticker feed updates every two seconds; this one follows every trade.
 */
import {
  DirectStreamClient,
  type DirectStreamHandlers,
} from './directStreamClient.ts'

export const BINANCE_TRADES_CHANNEL = 'binance.btc.trades'

export type PerpTrade = { price: number; /** Trade time at the exchange, epoch seconds. */ time: number }

/** `null` for every message that is not a BTC trade. */
export function parseBinanceTrade(data: unknown): PerpTrade | null {
  let message: Record<string, unknown> | null
  try {
    message = JSON.parse(String(data))
  } catch {
    return null
  }
  if (message?.e !== 'aggTrade' || message.s !== 'BTCUSDT') return null
  const price = Number(message.p)
  const time = Number(message.T) / 1000
  return price > 0 && time > 0 && Number.isFinite(price + time) ? { price, time } : null
}

export function createBinanceTradesStream(
  options: DirectStreamHandlers & {
    channel: string
    createSocket?: (url: string) => WebSocket
  },
): DirectStreamClient<PerpTrade> {
  return new DirectStreamClient({
    ...options,
    source: {
      url: 'wss://fstream.binance.com/market/ws/btcusdt@aggTrade',
      parse: parseBinanceTrade,
    },
  })
}
