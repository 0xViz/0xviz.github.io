/**
 * Live BTC candles through the optional backend (`relay` mode).
 *
 * Uses the reconnect rules of the direct feeds, so candles missed while the connection was down are
 * read before live ones resume. The backend has a second connection, to the exchange, and does not
 * say when that one was interrupted. It shows in the candles: none arrives for 30 seconds, one is
 * left out or one never closes. The browser then connects again, which reads what is missing.
 */
import { candleIntervalDurationSeconds } from './candleIntervalDuration.ts'
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'
import { parseMarketCandlePayload } from './parseMarketCandle.ts'
import type {
  CandleInterval,
  MarketCandle,
  MarketExchange,
  MarketKlinesResponse,
} from './types.ts'
import { parseServerMessage } from '../widgets/stream/messages.ts'

/** The most candles the backend returns at once. */
const MAX_LATEST_CANDLES = 1_000
/** Just longer than the backend reuses an answer (`klines_cache.py`). */
export const STALE_ANSWER_WAIT_MS = 5_500

export type RelayKlineReader = {
  latest: (
    exchange: MarketExchange,
    interval: CandleInterval,
    limit: number,
    signal?: AbortSignal,
  ) => Promise<MarketKlinesResponse>
  history: (
    exchange: MarketExchange,
    interval: CandleInterval,
    beforeSeconds: number,
    signal?: AbortSignal,
  ) => Promise<MarketKlinesResponse>
}

/** The candles from `fromMs` until now, oldest first, each once. */
export async function readMissedRelayCandles(
  exchange: MarketExchange,
  interval: CandleInterval,
  fromMs: number,
  reader: RelayKlineReader,
  signal?: AbortSignal,
): Promise<MarketCandle[]> {
  let from = fromMs / 1000
  const duration = candleIntervalDurationSeconds(interval)
  const nowSeconds = () => Date.now() / 1000
  const readLatest = async () => {
    const limit = Math.ceil((nowSeconds() - from) / duration) + 2
    const { candles } = await reader.latest(
      exchange,
      interval,
      Math.max(2, Math.min(limit, MAX_LATEST_CANDLES)),
      signal,
    )
    return candles
  }

  let latest = await readLatest()
  const newest = latest.at(-1)
  if (!newest || newest.time + duration <= nowSeconds()) {
    // An answer from before the newest candle opened may hold unfinished values of the one before.
    await wait(STALE_ANSWER_WAIT_MS, signal)
    latest = await readLatest()
  }

  // A computer clock that is ahead must not hide the candles that were read.
  const end = latest.at(-1)?.time
  if (end !== undefined && from > end) from = end - duration

  const byTime = new Map(latest.map((candle) => [candle.time, candle]))
  let oldest = latest[0]?.time
  while (oldest !== undefined && oldest > from) {
    const { candles } = await reader.history(exchange, interval, oldest, signal)
    signal?.throwIfAborted()
    const first = candles[0]?.time
    // The exchange has nothing older.
    if (first === undefined || first >= oldest) break
    for (const candle of candles) if (!byTime.has(candle.time)) byTime.set(candle.time, candle)
    oldest = first
  }

  return [...byTime.values()]
    .filter((candle) => candle.time >= from)
    .sort((a, b) => a.time - b.time)
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', abort, { once: true })
  })
}

export type RelayKlineStreamOptions = DirectStreamHandlers & {
  channel: string
  url: string
  exchange: MarketExchange
  interval: CandleInterval
  reader: RelayKlineReader
  createSocket?: (url: string) => WebSocket
}

export function createRelayKlineStream({
  channel,
  url,
  exchange,
  interval,
  reader,
  createSocket = (socketUrl) => new WebSocket(socketUrl),
  ...handlers
}: RelayKlineStreamOptions): DirectStreamClient<MarketCandle> {
  const duration = candleIntervalDurationSeconds(interval)
  let socket: WebSocket | null = null
  /** The first live candle of this connection. */
  let first: MarketCandle | null = null
  /** The newest candle of this connection, live or read. */
  let last: MarketCandle | null = null
  let newestDelivered: number | null = null
  /** When the first connection was opened; null once there was a second one. */
  let startedMs: number | null = null

  /** True when `next` shows that the end of `previous`, or a candle between them, was missed. */
  const misses = (previous: MarketCandle, next: MarketCandle) =>
    next.time > previous.time && (!previous.closed || next.time > previous.time + duration)

  function parse(data: unknown): MarketCandle | null {
    let message
    try {
      message = parseServerMessage(JSON.parse(String(data)))
    } catch {
      return null
    }
    if (message?.type !== 'event' || message.channel !== channel) return null
    const candle = parseMarketCandlePayload(message.payload, { exchange, interval })
    if (!candle) return null
    // The history was loaded while the first candle was still open, so its end was missed.
    const opensLater = !last && startedMs !== null && candle.time * 1000 > startedMs
    if (opensLater || (last && misses(last, candle))) {
      // Not delivered: the new connection reads everything from the last delivered candle on.
      socket?.close()
      return null
    }
    first ??= candle
    if (!last || candle.time >= last.time) last = candle
    return candle
  }

  async function fetchMissed(fromMs: number, signal: AbortSignal): Promise<MarketCandle[]> {
    const from = newestDelivered === null ? fromMs : newestDelivered * 1000
    const missed = await readMissedRelayCandles(exchange, interval, from, reader, signal)
    signal.throwIfAborted()
    const newest = missed.at(-1)
    if (newest) {
      // Rejecting makes the client connect and read again; the waiting candles are not delivered.
      if (first && misses(newest, first)) throw new Error('The missed candles are not complete yet')
      if (!last || newest.time > last.time) last = newest
    }
    return missed
  }

  let connections = 0
  return new DirectStreamClient({
    channel,
    ...handlers,
    onMessage: (message) => {
      if (message.type === 'event') {
        const { time } = message.payload as MarketCandle
        newestDelivered = Math.max(newestDelivered ?? time, time)
      }
      handlers.onMessage(message)
    },
    createSocket: (socketUrl) => {
      first = null
      last = null
      connections += 1
      startedMs = connections === 1 ? Date.now() : null
      socket = createSocket(socketUrl)
      return socket
    },
    source: {
      url,
      parse,
      resume: {
        // One interval back always covers the candle that is forming right now.
        initialMs: () => Date.now() - duration * 1000,
        positionMs: (candle) => candle.time * 1000,
        fetchMissed,
      },
    },
  })
}
