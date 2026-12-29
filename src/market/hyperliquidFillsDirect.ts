/**
 * Public Hyperliquid account fills read straight from the browser.
 *
 * Read-only: an address is enough, nothing is signed. `parseHyperliquidFill`
 * already understands Hyperliquid's own field names, so fills pass through as
 * they arrive.
 */
import { requestMarketRows, type DirectMarketDeps } from './directMarketRequest.ts'
import { DirectStreamClient, type DirectStreamHandlers } from './directStreamClient.ts'
import type { HyperliquidAccountFillsResponse } from './hyperliquidAccount.ts'
import {
  dedupeHyperliquidFills,
  parseHyperliquidFill,
  type HyperliquidFill,
} from './hyperliquidFills.ts'
import { HYPERLIQUID_INFO_URL, HYPERLIQUID_WS_URL } from './hyperliquidKlinesDirect.ts'

/** Hyperliquid returns at most this many fills per response, oldest first. */
export const HYPERLIQUID_FILLS_RESPONSE_CAP = 2000
/**
 * Full pages are expensive, and the visitor's request budget is shared with the
 * candles, so a very active wallet stops here and is reported as truncated. Pages start at the
 * oldest fill, so the newer ones are missing, except the recent ones the live stream sends.
 */
export const HYPERLIQUID_FILLS_MAX_PAGES = 5

function readFillTime(row: unknown): number {
  const time = (row as { time?: unknown } | null)?.time
  return typeof time === 'number' && Number.isFinite(time) ? time : 0
}

export async function fetchHyperliquidFillsByTimeDirect(
  address: string,
  startTime: number,
  endTime: number,
  deps: DirectMarketDeps = {},
): Promise<HyperliquidAccountFillsResponse> {
  const user = address.toLowerCase()
  const collected: HyperliquidFill[] = []
  let cursor = startTime
  let pages = 0
  let truncated = true

  while (pages < HYPERLIQUID_FILLS_MAX_PAGES) {
    pages += 1
    const rows = await requestMarketRows(
      'Hyperliquid',
      HYPERLIQUID_INFO_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'userFillsByTime', user, startTime: cursor, endTime }),
      },
      deps,
    )
    for (const row of rows) {
      const fill = parseHyperliquidFill(row)
      if (fill) collected.push(fill)
    }
    if (rows.length < HYPERLIQUID_FILLS_RESPONSE_CAP) {
      truncated = false
      break
    }
    // The cursor is inclusive so fills sharing its millisecond are not skipped;
    // a full page inside one millisecond cannot be paged past.
    const newest = rows.reduce<number>((max, row) => Math.max(max, readFillTime(row)), 0)
    if (newest <= cursor) break
    cursor = newest
  }

  const fills = dedupeHyperliquidFills(collected)
  return {
    address: user,
    fills,
    count: fills.length,
    truncated,
    complete: !truncated,
    loaded_until: truncated ? cursor : null,
    response_cap: HYPERLIQUID_FILLS_RESPONSE_CAP,
    pages,
    requested_start_time: startTime,
    requested_end_time: endTime,
  }
}

export type HyperliquidUserFillsPayload = {
  user: string
  is_snapshot: boolean
  fills: unknown[]
}

export function parseHyperliquidUserFillsMessage(
  data: unknown,
  address: string,
): HyperliquidUserFillsPayload | null {
  try {
    const message = JSON.parse(String(data)) as {
      channel?: unknown
      data?: { user?: unknown; isSnapshot?: unknown; fills?: unknown }
    } | null
    if (message?.channel !== 'userFills') return null
    const { user, isSnapshot, fills } = message.data ?? {}
    if (typeof user !== 'string' || user.toLowerCase() !== address.toLowerCase()) return null
    if (!Array.isArray(fills)) return null
    return { user: user.toLowerCase(), is_snapshot: isSnapshot === true, fills }
  } catch {
    return null
  }
}

/**
 * Live fills of one account. No missed-fill fetch is needed: Hyperliquid sends a
 * snapshot of recent fills on every subscription and the panel merges by id.
 */
export function createDirectUserFillsStream({
  channel,
  address,
  createSocket,
  ...handlers
}: DirectStreamHandlers & {
  channel: string
  address: string
  createSocket?: (url: string) => WebSocket
}): DirectStreamClient<HyperliquidUserFillsPayload> {
  return new DirectStreamClient({
    channel,
    createSocket,
    ...handlers,
    source: {
      url: HYPERLIQUID_WS_URL,
      subscribeMessage: JSON.stringify({
        method: 'subscribe',
        subscription: { type: 'userFills', user: address.toLowerCase() },
      }),
      // An idle account sends nothing and Hyperliquid closes quiet sockets.
      heartbeatMessage: JSON.stringify({ method: 'ping' }),
      parse: (data) => parseHyperliquidUserFillsMessage(data, address),
    },
  })
}
