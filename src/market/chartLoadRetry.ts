import { MarketRefusedError } from './directMarketRequest.ts'

/** Fast at first, so a short outage ends within seconds. */
const FAST_RETRY_MS = 5_000
const FAST_RETRIES = 12
const SLOW_RETRY_MS = 30_000
/** Asking a refusing exchange again soon can turn a rate limit into a longer block. */
const REFUSED_RETRY_MS = 60_000

/** A little after the time the exchange named. */
const AFTER_REFUSAL_MS = 1_000

/**
 * How long a chart without candles waits before it asks again. `retryAt` is when a refusing
 * exchange answers again, if that is known.
 */
export function chartLoadRetryDelayMs(
  failedRetries: number,
  refused: boolean,
  retryAt?: number,
  now = Date.now(),
): number {
  if (refused && retryAt) return Math.max(0, retryAt - now) + AFTER_REFUSAL_MS
  if (refused) return REFUSED_RETRY_MS
  return failedRetries < FAST_RETRIES ? FAST_RETRY_MS : SLOW_RETRY_MS
}

export function marketRetryAt(error: unknown): number | undefined {
  return error instanceof MarketRefusedError ? error.retryAt : undefined
}

export function isMarketRefusal(error: unknown): boolean {
  return error instanceof MarketRefusedError
}
