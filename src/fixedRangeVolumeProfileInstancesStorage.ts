import {
  sanitizeFixedRangeVolumeProfileInstances,
  type FixedRangeVolumeProfileInstance,
  type SanitizeFixedRangeVolumeProfileOptions,
} from './market/fixedRangeVolumeProfileInstances.ts'
import { readThemedRecord, writeThemedRecord } from './lib/themeColors.ts'

export const WIDGET_FIXED_RANGE_VP_INSTANCES_STORAGE_KEY =
  '0xdeck-widget-fixed-range-vp-instances'

export function loadWidgetFixedRangeVolumeProfileInstances(
  panelId: string,
  options: SanitizeFixedRangeVolumeProfileOptions = {},
): FixedRangeVolumeProfileInstance[] {
  const record = readThemedRecord(WIDGET_FIXED_RANGE_VP_INSTANCES_STORAGE_KEY, panelId)
  if (record === undefined) return []
  return sanitizeFixedRangeVolumeProfileInstances(record, options)
}

export function saveWidgetFixedRangeVolumeProfileInstances(
  panelId: string,
  instances: FixedRangeVolumeProfileInstance[],
): void {
  writeThemedRecord(
    WIDGET_FIXED_RANGE_VP_INSTANCES_STORAGE_KEY,
    panelId,
    sanitizeFixedRangeVolumeProfileInstances(instances),
  )
}
