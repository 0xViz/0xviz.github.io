/** Browser → exchange REST reads, with failures worded for the chart panel. */

const REQUEST_TIMEOUT_MS = 10_000

export type DirectMarketDeps = {
  fetchImpl?: typeof fetch
  now?: () => number
  signal?: AbortSignal
}

export function invalidMarketResponse(exchange: string, cause?: unknown): Error {
  return new Error(`${exchange} market data response was invalid`, { cause })
}

/** Finite, non-negative number from an exchange's string or number field. */
export function readMarketNumber(exchange: string, value: unknown): number {
  const parsed = typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN
  if (value === '' || !Number.isFinite(parsed) || parsed < 0) throw invalidMarketResponse(exchange)
  return parsed
}

/** The exchange answered, and will keep refusing for a while. */
export class MarketRefusedError extends Error {
  /** When it answers again, in epoch milliseconds, if it said so. */
  readonly retryAt?: number
  readonly isRateLimit: boolean

  constructor(message: string, retryAt?: number, isRateLimit = true) {
    super(message)
    this.retryAt = retryAt
    this.isRateLimit = isRateLimit
  }
}

async function httpError(exchange: string, response: Response): Promise<Error> {
  const { status } = response
  if (status === 429 || status === 418) {
    // A page may not read the header that says how long, but Binance also says it in the text.
    const text = await response.text().catch(() => '')
    const until = Number(/banned until (\d{13})/.exec(text)?.[1])
    return new MarketRefusedError(
      `${exchange} rate limit reached. This can take a few minutes.`,
      until || undefined,
    )
  }
  if (status === 451 || status === 403) {
    return new MarketRefusedError(
      `${exchange} does not serve market data to your current location or network.`,
      undefined,
      false,
    )
  }
  return new Error(`${exchange} market data request failed (HTTP ${status})`)
}

/** Every candle endpoint used here answers with a JSON array. */
export async function requestMarketRows(
  exchange: string,
  url: string,
  init: RequestInit,
  { fetchImpl = fetch, signal }: DirectMarketDeps,
): Promise<unknown[]> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  let body: unknown
  try {
    const response = await fetchImpl(url, {
      ...init,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!response.ok) throw await httpError(exchange, response)
    body = await response.json()
  } catch (error) {
    signal?.throwIfAborted()
    if (timeout.aborted) {
      throw new Error(`${exchange} market data request timed out`, { cause: error })
    }
    // `fetch` reports every network-level failure as a TypeError, which the
    // panel would otherwise describe as a missing 0xViz backend.
    if (error instanceof TypeError) {
      throw new Error(`${exchange} could not be reached. Check your connection.`, {
        cause: error,
      })
    }
    if (error instanceof SyntaxError) throw invalidMarketResponse(exchange, error)
    throw error
  }
  if (!Array.isArray(body)) throw invalidMarketResponse(exchange)
  return body
}
