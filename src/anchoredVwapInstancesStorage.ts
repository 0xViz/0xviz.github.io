import {
  sanitizeAnchoredVwapInstances,
  type AnchoredVwapInstance,
} from './market/anchoredVwapInstances.ts'
import { readThemedRecord, writeThemedRecord } from './lib/themeColors.ts'

export const WIDGET_ANCHORED_VWAP_INSTANCES_STORAGE_KEY = '0xdeck-widget-anchored-vwap-instances'

export function loadWidgetAnchoredVwapInstances(panelId: string): AnchoredVwapInstance[] {
  const record = readThemedRecord(WIDGET_ANCHORED_VWAP_INSTANCES_STORAGE_KEY, panelId)
  if (record === undefined) return []
  return sanitizeAnchoredVwapInstances(record)
}

export function saveWidgetAnchoredVwapInstances(
  panelId: string,
  instances: AnchoredVwapInstance[],
): void {
  writeThemedRecord(
    WIDGET_ANCHORED_VWAP_INSTANCES_STORAGE_KEY,
    panelId,
    sanitizeAnchoredVwapInstances(instances),
  )
}
