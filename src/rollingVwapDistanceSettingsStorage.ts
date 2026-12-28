import {
  createDefaultRollingVwapDistanceSettings,
  sanitizeRollingVwapDistanceSettings,
  type RollingVwapDistanceSettings,
} from './market/rollingVwapDistance.ts'
import { readThemedRecord, writeThemedRecord } from './lib/themeColors.ts'

/**
 * Per-panel Rolling VWAP distance settings (BTC Perp): the pane's own Rolling
 * VWAP window (period + minimum bars), signed upper/lower levels, the threshold
 * glow and the distance line's color/opacity/width/style.
 *
 * Same per-widget map pattern as `marketRsiSettingsStorage.ts`: every panel
 * instance reads and writes only its own entry, and reading sanitizes on load so
 * hand-edited or older storage falls back per field.
 */
export const WIDGET_ROLLING_VWAP_DISTANCE_SETTINGS_STORAGE_KEY =
  '0xdeck-widget-rolling-vwap-distance-settings'

export function loadWidgetRollingVwapDistanceSettings(
  panelId: string,
): RollingVwapDistanceSettings {
  const record = readThemedRecord(WIDGET_ROLLING_VWAP_DISTANCE_SETTINGS_STORAGE_KEY, panelId)
  if (record === undefined) return createDefaultRollingVwapDistanceSettings()
  return sanitizeRollingVwapDistanceSettings(record)
}

export function saveWidgetRollingVwapDistanceSettings(
  panelId: string,
  settings: RollingVwapDistanceSettings,
): void {
  writeThemedRecord(
    WIDGET_ROLLING_VWAP_DISTANCE_SETTINGS_STORAGE_KEY,
    panelId,
    sanitizeRollingVwapDistanceSettings(settings),
  )
}
