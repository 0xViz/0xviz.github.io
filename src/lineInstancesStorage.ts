import { sanitizeLineInstances, type LineInstance } from './market/lineInstances.ts'
import { rememberInstances, withStoredInstances } from './lib/instanceMerge.ts'
import { readThemedRecord, writeThemedRecord } from './lib/themeColors.ts'

export const WIDGET_LINE_INSTANCES_STORAGE_KEY = '0xdeck-widget-line-instances'

export function loadWidgetLineInstances(panelId: string): LineInstance[] {
  const record = readThemedRecord(WIDGET_LINE_INSTANCES_STORAGE_KEY, panelId)
  if (record === undefined) return rememberInstances(WIDGET_LINE_INSTANCES_STORAGE_KEY, panelId, [])
  return rememberInstances(WIDGET_LINE_INSTANCES_STORAGE_KEY, panelId, sanitizeLineInstances(record))
}

export function saveWidgetLineInstances(panelId: string, instances: LineInstance[]): void {
  writeThemedRecord(WIDGET_LINE_INSTANCES_STORAGE_KEY, panelId, withStoredInstances(WIDGET_LINE_INSTANCES_STORAGE_KEY, panelId, sanitizeLineInstances(instances), sanitizeLineInstances))
}
