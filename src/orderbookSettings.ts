import { createPanelSettingStore } from './lib/panelSettingStore.ts'
import { isBtc15mMarketId, type Btc15mMarketId } from './market/btc15mMarkets.ts'
import type { BookSide } from './market/orderbook.ts'

export type OrderbookSettings = {
  market: Btc15mMarketId
  side: BookSide
  /** Size of the order whose price is shown. */
  contracts: number
}

export const MAX_CONTRACTS = 1_000_000

export function isContracts(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_CONTRACTS
}

export const orderbookSettingsStore = createPanelSettingStore<OrderbookSettings>({
  storageKey: '0xdeck-widget-orderbooks',
  sanitize: (value) => {
    const { market, side, contracts } = (value ?? {}) as Partial<OrderbookSettings>
    return {
      market: isBtc15mMarketId(market) ? market : 'polymarket',
      side: side === 'down' ? 'down' : 'up',
      contracts: isContracts(contracts) ? contracts : 100,
    }
  },
})
