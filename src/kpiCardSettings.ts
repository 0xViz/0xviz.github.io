import { createPanelSettingStore } from './lib/panelSettingStore.ts'
import { isTickerExchange, type TickerExchange } from './market/perpTicker.ts'

export type KpiCardSettings = { exchange: TickerExchange }

export const kpiCardSettingsStore = createPanelSettingStore<KpiCardSettings>({
  storageKey: '0xdeck-widget-kpi-cards',
  sanitize: (value) => {
    const exchange = (value as Partial<KpiCardSettings> | null)?.exchange
    return { exchange: isTickerExchange(exchange) ? exchange : 'binance' }
  },
})
