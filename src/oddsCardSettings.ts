import { createPanelSettingStore } from './lib/panelSettingStore.ts'
import { isBtc15mMarketId, type Btc15mMarketId } from './market/btc15mMarkets.ts'

export type OddsCardSettings = { market: Btc15mMarketId }

export const oddsCardSettingsStore = createPanelSettingStore<OddsCardSettings>({
  storageKey: '0xdeck-widget-odds-cards',
  sanitize: (value) => {
    const market = (value as Partial<OddsCardSettings> | null)?.market
    return { market: isBtc15mMarketId(market) ? market : 'polymarket' }
  },
})
