/**
 * Live Binance and Hyperliquid BTC candles over the browser's own WebSocket.
 *
 * After a reconnect the candles missed meanwhile are fetched before live ticks
 * resume, so an outage cannot leave a hole in the chart.
 */
import { fetchBinanceKlinesRange } from './binanceKlinesDirect.ts'
import { candleIntervalDurationSeconds } from './candleIntervalDuration.ts'
import {
  DirectStreamClient,
  type DirectStreamHandlers,
  type DirectStreamSource,
} from './directStreamClient.ts'
import {
  fetchHyperliquidKlinesRange,
  HYPERLIQUID_WS_URL,
  parseHyperliquidKline,
} from './hyperliquidKlinesDirect.ts'
import { parseMarketCandlePayload } from './parseMarketCandle.ts'
import type { CandleInterval, MarketCandle, MarketExchange } from './types.ts'

export function parseBinanceStreamKline(
  data: unknown,
  interval: CandleInterval,
): MarketCandle | null {
  let event: { e?: unknown; k?: Record<string, unknown> } | null
  try {
    event = JSON.parse(String(data))
  } catch {
    return null
  }
  const kline = event?.e === 'kline' ? event.k : null
  if (!kline || typeof kline !== 'object') return null
  return parseMarketCandlePayload(
    {
      symbol: kline.s,
      interval: kline.i,
      time: Number(kline.t) / 1000,
      open: Number(kline.o),
      high: Number(kline.h),
      low: Number(kline.l),
      close: Number(kline.c),
      volume: Number(kline.v),
      closed: kline.x,
    },
    { exchange: 'binance', interval },
  )
}

export function parseHyperliquidStreamKline(
  data: unknown,
  interval: CandleInterval,
): MarketCandle | null {
  try {
    const message = JSON.parse(String(data)) as { channel?: unknown; data?: unknown } | null
    if (message?.channel !== 'candle') return null
    return parseHyperliquidKline(message.data, interval, Date.now())
  } catch {
    return null
  }
}

type KlineRangeReader = (
  interval: CandleInterval,
  startMs: number,
  endMs: number,
  deps: { signal?: AbortSignal },
) => Promise<MarketCandle[]>

export type DirectKlineStreamOptions = DirectStreamHandlers & {
  channel: string
  exchange: MarketExchange
  interval: CandleInterval
  createSocket?: (url: string) => WebSocket
  fetchRange?: KlineRangeReader
}

export function createDirectKlineStream({
  channel,
  exchange,
  interval,
  createSocket,
  fetchRange = exchange === 'hyperliquid' ? fetchHyperliquidKlinesRange : fetchBinanceKlinesRange,
  ...handlers
}: DirectKlineStreamOptions): DirectStreamClient<MarketCandle> {
  const connection: Pick<DirectStreamSource<MarketCandle>, 'url' | 'subscribeMessage' | 'parse'> =
    exchange === 'hyperliquid'
      ? {
          url: HYPERLIQUID_WS_URL,
          subscribeMessage: JSON.stringify({
            method: 'subscribe',
            subscription: { type: 'candle', coin: 'BTC', interval },
          }),
          parse: (data) => parseHyperliquidStreamKline(data, interval),
        }
      : {
          url: `wss://fstream.binance.com/market/ws/btcusdt@kline_${interval}`,
          parse: (data) => parseBinanceStreamKline(data, interval),
        }

  return new DirectStreamClient({
    channel,
    createSocket,
    ...handlers,
    source: {
      ...connection,
      resume: {
        // One interval back always covers the bar that is forming right now.
        initialMs: () => Date.now() - candleIntervalDurationSeconds(interval) * 1000,
        positionMs: (candle) => candle.time * 1000,
        fetchMissed: (fromMs, signal) => fetchRange(interval, fromMs, Date.now(), { signal }),
      },
    },
  })
}
