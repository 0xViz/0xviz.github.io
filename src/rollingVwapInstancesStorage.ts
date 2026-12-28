import {
  sanitizeRollingVwapInstances,
  type RollingVwapInstance,
} from './market/rollingVwapInstances.ts'
import { rememberInstances, withStoredInstances } from './lib/instanceMerge.ts'
import { readThemedRecord, writeThemedRecord } from './lib/themeColors.ts'

export const WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY = '0xdeck-widget-rolling-vwap-instances'

export function hasWidgetRollingVwapInstancesEntry(panelId: string): boolean {
  return readThemedRecord(WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY, panelId) !== undefined
}

export function loadWidgetRollingVwapInstances(panelId: string): RollingVwapInstance[] {
  const record = readThemedRecord(WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY, panelId)
  if (record === undefined) return rememberInstances(WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY, panelId, [])
  return rememberInstances(WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY, panelId, sanitizeRollingVwapInstances(record))
}

export function saveWidgetRollingVwapInstances(
  panelId: string,
  instances: RollingVwapInstance[],
  /** What the panel showed before its first own record; every theme starts from it. */
  startingInstances?: RollingVwapInstance[],
): void {
  writeThemedRecord(
    WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY,
    panelId,
    withStoredInstances(WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY, panelId, sanitizeRollingVwapInstances(instances), sanitizeRollingVwapInstances),
    startingInstances,
  )
}
