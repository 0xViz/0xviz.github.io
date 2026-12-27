/**
 * Live Binance and Hyperliquid BTC candles over the browser's own WebSocket.
 *
 * Emits the same `event` messages as the backend relay. Unlike the relay it is
 * the only link to the exchange, so it also:
 *
 * - keeps retrying (capped backoff) instead of giving up;
 * - replaces a connection that went silent (sleep, network change), because a
 *   half-open socket never fires `close`;
 * - fetches the candles missed while disconnected before resuming live ticks,
 *   so a reconnect cannot leave a hole in the chart.
 */
import type { SharedStreamClient, SharedStreamHandlers } from '../lib/streamSubscriptionRegistry.ts'
import type { WidgetStreamConnectionState } from '../widgets/stream/client.ts'
import type { ServerMessage } from '../widgets/stream/messages.ts'
import { fetchBinanceKlinesRange } from './binanceKlinesDirect.ts'
import { candleIntervalDurationSeconds } from './candleIntervalDuration.ts'
import { fetchHyperliquidKlinesRange, parseHyperliquidKline } from './hyperliquidKlinesDirect.ts'
import { parseMarketCandlePayload } from './parseMarketCandle.ts'
import type { CandleInterval, MarketCandle, MarketExchange } from './types.ts'

const BASE_RECONNECT_DELAY_MS = 1_000
const MAX_RECONNECT_DELAY_MS = 30_000
/** BTC candles tick about every second; this long a gap means a dead link. */
export const STREAM_SILENCE_MS = 30_000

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

type DirectKlineSource = {
  url: (interval: CandleInterval) => string
  /** Sent once per connection, for exchanges that subscribe by message. */
  subscribeMessage?: (interval: CandleInterval) => string
  parse: (data: unknown, interval: CandleInterval) => MarketCandle | null
  fetchRange: typeof fetchBinanceKlinesRange
}

const SOURCES: Record<MarketExchange, DirectKlineSource> = {
  binance: {
    url: (interval) => `wss://fstream.binance.com/market/ws/btcusdt@kline_${interval}`,
    parse: parseBinanceStreamKline,
    fetchRange: fetchBinanceKlinesRange,
  },
  hyperliquid: {
    url: () => 'wss://api.hyperliquid.xyz/ws',
    subscribeMessage: (interval) =>
      JSON.stringify({
        method: 'subscribe',
        subscription: { type: 'candle', coin: 'BTC', interval },
      }),
    parse: parseHyperliquidStreamKline,
    fetchRange: fetchHyperliquidKlinesRange,
  },
}

export type DirectKlineStreamOptions = SharedStreamHandlers<
  ServerMessage,
  WidgetStreamConnectionState
> & {
  channel: string
  exchange: MarketExchange
  interval: CandleInterval
  createSocket?: (url: string) => WebSocket
  fetchRange?: typeof fetchBinanceKlinesRange
}

export class DirectKlineStreamClient implements SharedStreamClient<WidgetStreamConnectionState> {
  private readonly options: DirectKlineStreamOptions
  private state: WidgetStreamConnectionState = 'idle'
  private socket: WebSocket | null = null
  private backfillAbort: AbortController | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private silenceTimer: ReturnType<typeof setTimeout> | null = null
  private failedAttempts = 0
  /** Open time (ms) of the newest candle delivered; a reconnect resumes here. */
  private resumeFromMs = 0

  constructor(options: DirectKlineStreamOptions) {
    this.options = options
  }

  getConnectionState(): WidgetStreamConnectionState {
    return this.state
  }

  connect(): void {
    if (this.socket || this.reconnectTimer) return
    // One interval back always covers the bar that is forming right now.
    this.resumeFromMs = Date.now() - candleIntervalDurationSeconds(this.options.interval) * 1000
    this.failedAttempts = 0
    this.openSocket(false)
  }

  disconnect(): void {
    this.dropSocket()
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.reconnectTimer = null
    this.setState('closed')
  }

  private openSocket(isReconnect: boolean): void {
    this.setState(isReconnect ? 'reconnecting' : 'connecting')
    const { interval, createSocket = (url: string) => new WebSocket(url) } = this.options
    const source = SOURCES[this.options.exchange]
    const socket = createSocket(source.url(interval))
    this.socket = socket
    /** Live ticks wait here until the missed candles have been delivered. */
    let held: MarketCandle[] | null = isReconnect ? [] : null
    this.armSilenceTimer(socket)

    socket.addEventListener('open', () => {
      if (this.socket !== socket) return
      const subscribe = source.subscribeMessage?.(interval)
      if (subscribe) socket.send(subscribe)
      if (!held) {
        this.markOpen()
        return
      }
      const abort = new AbortController()
      this.backfillAbort = abort
      const fetchRange = this.options.fetchRange ?? source.fetchRange
      fetchRange(interval, this.resumeFromMs, Date.now(), { signal: abort.signal }).then(
        (missed) => {
          if (this.socket !== socket) return
          const ticks = held ?? []
          held = null
          for (const candle of [...missed, ...ticks]) this.emit(candle)
          this.markOpen()
        },
        (error: unknown) => {
          if (this.socket !== socket) return
          this.options.onError?.(error instanceof Error ? error : new Error(String(error)))
          this.scheduleReconnect()
        },
      )
    })

    socket.addEventListener('message', (event) => {
      if (this.socket !== socket) return
      const candle = source.parse(event.data, interval)
      if (!candle) return
      this.armSilenceTimer(socket)
      if (held) held.push(candle)
      else this.emit(candle)
    })

    // A failed socket always fires `close` after `error`, so only `close` retries.
    socket.addEventListener('close', () => {
      if (this.socket === socket) this.scheduleReconnect()
    })
  }

  private emit(candle: MarketCandle): void {
    this.resumeFromMs = Math.max(this.resumeFromMs, candle.time * 1000)
    this.options.onMessage({
      type: 'event',
      channel: this.options.channel,
      timestamp: new Date().toISOString(),
      payload: candle,
    })
  }

  private markOpen(): void {
    this.failedAttempts = 0
    this.setState('open')
  }

  private armSilenceTimer(socket: WebSocket): void {
    if (this.silenceTimer) clearTimeout(this.silenceTimer)
    this.silenceTimer = setTimeout(() => {
      if (this.socket === socket) this.scheduleReconnect()
    }, STREAM_SILENCE_MS)
  }

  private scheduleReconnect(): void {
    this.dropSocket()
    this.setState('reconnecting')
    const delay = Math.min(
      BASE_RECONNECT_DELAY_MS * 2 ** this.failedAttempts,
      MAX_RECONNECT_DELAY_MS,
    )
    this.failedAttempts += 1
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.openSocket(true)
    }, delay)
  }

  private dropSocket(): void {
    const socket = this.socket
    this.socket = null
    if (this.silenceTimer) clearTimeout(this.silenceTimer)
    this.silenceTimer = null
    this.backfillAbort?.abort()
    this.backfillAbort = null
    socket?.close()
  }

  private setState(state: WidgetStreamConnectionState): void {
    this.state = state
    this.options.onStateChange?.(state)
  }
}
