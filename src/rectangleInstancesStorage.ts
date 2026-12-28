import {
  sanitizeRectangleInstances,
  type RectangleInstance,
} from './market/rectangleInstances.ts'
import { rememberInstances, withStoredInstances } from './lib/instanceMerge.ts'
import { readThemedRecord, writeThemedRecord } from './lib/themeColors.ts'

export const WIDGET_RECTANGLE_INSTANCES_STORAGE_KEY = '0xdeck-widget-rectangle-instances'

export function loadWidgetRectangleInstances(panelId: string): RectangleInstance[] {
  const record = readThemedRecord(WIDGET_RECTANGLE_INSTANCES_STORAGE_KEY, panelId)
  if (record === undefined) return rememberInstances(WIDGET_RECTANGLE_INSTANCES_STORAGE_KEY, panelId, [])
  return rememberInstances(WIDGET_RECTANGLE_INSTANCES_STORAGE_KEY, panelId, sanitizeRectangleInstances(record))
}

export function saveWidgetRectangleInstances(
  panelId: string,
  instances: RectangleInstance[],
): void {
  writeThemedRecord(
    WIDGET_RECTANGLE_INSTANCES_STORAGE_KEY,
    panelId,
    withStoredInstances(WIDGET_RECTANGLE_INSTANCES_STORAGE_KEY, panelId, sanitizeRectangleInstances(instances), sanitizeRectangleInstances),
  )
}
