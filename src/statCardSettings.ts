import { createPanelSettingStore } from './lib/panelSettingStore.ts'
import { isTickerExchange, type TickerExchange } from './market/perpTicker.ts'

export type StatCardSettings = { exchange: TickerExchange }

export const statCardSettingsStore = createPanelSettingStore<StatCardSettings>({
  storageKey: '0xdeck-widget-stat-cards',
  sanitize: (value) => {
    const exchange = (value as Partial<StatCardSettings> | null)?.exchange
    return { exchange: isTickerExchange(exchange) ? exchange : 'binance' }
  },
})
