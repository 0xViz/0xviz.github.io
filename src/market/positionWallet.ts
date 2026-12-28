/**
 * Position Markers wallet of one BTC Perp panel.
 *
 * Each panel owns one wallet (exchange + address), chosen in its chart settings
 * menu. It is deliberately independent of the candle exchange: a Lighter wallet renders on Hyperliquid or Binance
 * candles, because this feature only adds marker data — never Lighter candles.
 *
 * A panel without its own wallet shows the built-in example wallet.
 */
import { createPanelSettingStore } from '../lib/panelSettingStore.ts'
import {
  DEFAULT_HYPERLIQUID_ACCOUNT_ADDRESS,
  normalizeHyperliquidAccountAddress,
} from './hyperliquidAccount.ts'

export const POSITION_WALLET_STORAGE_KEY = '0xdeck-widget-position-wallets'
/** Former global wallet; still the starting value of a panel without its own. */
export const SHARED_POSITION_WALLET_STORAGE_KEY = '0xdeck-position-wallet'

export type PositionWalletExchange = 'hyperliquid' | 'lighter'

export type PositionWalletSelection = {
  exchange: PositionWalletExchange
  /** Lower-cased account/L1 address. Hyperliquid and Lighter share EVM addresses. */
  address: string
  /**
   * Explicit Lighter account index. `null` means "resolve automatically"; it is
   * required when one wallet owns several accounts, because markers from two
   * accounts must never be mixed silently.
   */
  lighterAccountIndex: number | null
}

export const POSITION_WALLET_EXCHANGES: readonly PositionWalletExchange[] = [
  'hyperliquid',
  'lighter',
]

export const POSITION_WALLET_EXCHANGE_LABELS: Record<PositionWalletExchange, string> = {
  hyperliquid: 'Hyperliquid',
  lighter: 'Lighter',
}

const POSITION_WALLET_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/

export const POSITION_WALLET_ADDRESS_MISSING_ERROR = 'Enter a wallet address'
export const POSITION_WALLET_ADDRESS_FORMAT_ERROR =
  'Wallet address must be 0x followed by 40 hexadecimal characters'

/** Understandable validation message for a wallet address, or `null` when valid. */
export function positionWalletAddressError(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') {
    return POSITION_WALLET_ADDRESS_MISSING_ERROR
  }
  if (!POSITION_WALLET_ADDRESS_PATTERN.test(value.trim())) {
    return POSITION_WALLET_ADDRESS_FORMAT_ERROR
  }
  return null
}

export function isPositionWalletExchange(value: unknown): value is PositionWalletExchange {
  return value === 'hyperliquid' || value === 'lighter'
}

const DEFAULT_POSITION_WALLET_ADDRESS = normalizeHyperliquidAccountAddress(
  DEFAULT_HYPERLIQUID_ACCOUNT_ADDRESS,
) as string

export const DEFAULT_POSITION_WALLET: PositionWalletSelection = {
  exchange: 'hyperliquid',
  address: DEFAULT_POSITION_WALLET_ADDRESS,
  lighterAccountIndex: null,
}

function sanitizeLighterAccountIndex(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) return null
  return value
}

/**
 * Defensive read of the persisted record. An unreadable record, a bad address
 * or an unknown exchange falls back to the built-in Hyperliquid wallet instead
 * of failing the whole selection.
 */
export function sanitizePositionWalletSelection(value: unknown): PositionWalletSelection {
  if (!value || typeof value !== 'object') return { ...DEFAULT_POSITION_WALLET }
  const record = value as Record<string, unknown>
  // An invalid address cannot identify a wallet, so the whole record falls back
  // to the documented default: never "Lighter" paired with the built-in
  // Hyperliquid address, and never a Lighter account index for it.
  if (positionWalletAddressError(record.address) !== null) {
    return { ...DEFAULT_POSITION_WALLET }
  }
  const exchange = isPositionWalletExchange(record.exchange)
    ? record.exchange
    : DEFAULT_POSITION_WALLET.exchange
  const address = String(record.address).trim().toLowerCase()
  return {
    exchange,
    address,
    lighterAccountIndex:
      exchange === 'lighter' ? sanitizeLighterAccountIndex(record.lighterAccountIndex) : null,
  }
}

/** Stable identity for "the selected wallet changed" (data reset + abort). */
export function positionWalletSelectionKey(selection: PositionWalletSelection): string {
  return `${selection.exchange}:${selection.address}:${selection.lighterAccountIndex ?? ''}`
}

/** Whether the chart still shows the built-in example instead of a wallet the user chose. */
export function isExamplePositionWallet(
  selection: Pick<PositionWalletSelection, 'exchange' | 'address'>,
): boolean {
  return (
    selection.exchange === DEFAULT_POSITION_WALLET.exchange &&
    selection.address.trim().toLowerCase() === DEFAULT_POSITION_WALLET.address
  )
}

/** Human label, e.g. `Lighter · 0x1234…abcd`, used by the chart settings menu. */
export function positionWalletShortLabel(selection: PositionWalletSelection): string {
  const { address } = selection
  const short = `${address.slice(0, 6)}…${address.slice(-4)}`
  const index =
    selection.lighterAccountIndex === null ? '' : ` · #${selection.lighterAccountIndex}`
  return `${POSITION_WALLET_EXCHANGE_LABELS[selection.exchange]} · ${short}${index}`
}

/** Each panel's wallet; see `createPanelSettingStore` for the fallback. */
export const positionWalletStore = createPanelSettingStore<PositionWalletSelection>({
  storageKey: POSITION_WALLET_STORAGE_KEY,
  sharedKey: SHARED_POSITION_WALLET_STORAGE_KEY,
  sanitize: sanitizePositionWalletSelection,
})
