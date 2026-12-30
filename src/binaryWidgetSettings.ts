import { createPanelSettingStore } from './lib/panelSettingStore.ts'

export const BINARY_WINDOWS = [
  { label: '1m', secs: 60 },
  { label: '5m', secs: 300 },
  { label: '15m', secs: 900 },
] as const

export type BinaryWidgetSettings = { /** Visible time window. */ windowSecs: number }

export const binaryWideSettingsStore = createPanelSettingStore<BinaryWidgetSettings>({
  storageKey: '0xdeck-widget-binary-wide-settings',
  sanitize: (value) => {
    const saved = (value as Partial<BinaryWidgetSettings> | null)?.windowSecs
    return { windowSecs: BINARY_WINDOWS.find(({ secs }) => secs === saved)?.secs ?? 900 }
  },
})
