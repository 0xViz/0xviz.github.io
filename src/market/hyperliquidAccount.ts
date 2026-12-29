/**
 * Example wallet of a chart without its own one: a large public Hyperliquid
 * account that mostly trades BTC, so Position Markers have something to show.
 *
 * Picked from the public leaderboard; it has no relation to 0xViz. Read-only: no
 * wallet connection, signing, API key, or trading permission is involved.
 */
export const DEFAULT_HYPERLIQUID_ACCOUNT_ADDRESS =
  '0x2fcb6898d5a0623de19c3691904927685014c4d8'

export const HYPERLIQUID_ACCOUNT_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/

export type HyperliquidAccountFillSide = 'B' | 'A'

/** Backend-normalized BTC position (`btc_position` in the position response). */
export type HyperliquidBtcPosition = {
  coin: string
  signed_size: number
  size: number
  side: 'long' | 'short'
  entry_price: number | null
  position_value: number | null
  unrealized_pnl: number | null
  liquidation_price: number | null
  leverage: number | null
}

export type HyperliquidAccountPositionResponse = {
  address: string
  positions: HyperliquidBtcPosition[]
  btc_position: HyperliquidBtcPosition | null
}

export type HyperliquidAccountFillsResponse = {
  address: string
  fills: HyperliquidAccountFillPayload[]
  count: number
  /** True when the provider response cap prevented a complete window. */
  truncated: boolean
  complete: boolean
  /** Time (ms) of the last fill read, of any coin, when `truncated`; newer ones were not read. */
  loaded_until?: number | null
  response_cap?: number
  pages?: number
  requested_start_time?: number | null
  requested_end_time?: number | null
}

/** Fill shape shared by the backend and the direct reader; `parseHyperliquidFill` accepts both. */
export type HyperliquidAccountFillPayload = {
  coin: string
  price: number | string
  size: number | string
  side: HyperliquidAccountFillSide | string
  time: number
  start_position?: number | string | null
  direction?: string | null
  closed_pnl?: number | string | null
  fee?: number | string | null
  hash?: string | null
  oid?: number | null
  tid?: number | null
}

export function isValidHyperliquidAccountAddress(value: unknown): value is string {
  return typeof value === 'string' && HYPERLIQUID_ACCOUNT_ADDRESS_PATTERN.test(value.trim())
}

/** Lower-case a valid address; `null` when the input is not a valid address. */
export function normalizeHyperliquidAccountAddress(value: unknown): string | null {
  if (!isValidHyperliquidAccountAddress(value)) return null
  return value.trim().toLowerCase()
}

/**
 * Use a supplied address when valid, otherwise the built-in default. The BTC
 * Perp widget calls this with no argument, so the fixed account is always used.
 */
export function resolveHyperliquidAccountAddress(value?: unknown): string {
  const supplied = normalizeHyperliquidAccountAddress(value)
  if (supplied !== null) return supplied
  // The constant is validated by `hyperliquidAccount.test.ts`.
  return normalizeHyperliquidAccountAddress(
    DEFAULT_HYPERLIQUID_ACCOUNT_ADDRESS,
  ) as string
}

export const HYPERLIQUID_ACCOUNT_API_PATH = '/market/hyperliquid/account'

export function hyperliquidAccountPositionPath(address: string): string {
  return `${HYPERLIQUID_ACCOUNT_API_PATH}/${encodeURIComponent(address)}/position`
}

export function hyperliquidAccountFillsPath(address: string): string {
  return `${HYPERLIQUID_ACCOUNT_API_PATH}/${encodeURIComponent(address)}/fills`
}

export function hyperliquidAccountFillsByTimePath(address: string): string {
  return `${HYPERLIQUID_ACCOUNT_API_PATH}/${encodeURIComponent(address)}/fills/by-time`
}

export function hyperliquidUserFillsChannel(address: string): string {
  return `hyperliquid.account.${address.toLowerCase()}.userfills`
}

/** Account address of a `userfills` channel, or null for any other channel. */
export function parseHyperliquidUserFillsChannel(channel: string): string | null {
  return /^hyperliquid\.account\.(0x[0-9a-f]{40})\.userfills$/.exec(channel)?.[1] ?? null
}
