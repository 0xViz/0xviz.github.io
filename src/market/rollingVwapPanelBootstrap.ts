import type { MarketIndicatorId } from './indicators.ts'
import { migrateLegacyRollingVwapToInstances } from './rollingVwapInstancesMigration.ts'
import {
  sanitizeRollingVwapInstances,
  type RollingVwapInstance,
} from './rollingVwapInstances.ts'
import { loadWidgetRollingVwapSettings } from '../rollingVwapSettingsStorage.ts'
import {
  loadWidgetMarketIndicatorPresentation,
  saveWidgetMarketIndicatorPresentation,
} from '../marketIndicatorPresentationStorage.ts'
import {
  WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY,
  hasWidgetRollingVwapInstancesEntry,
  loadWidgetRollingVwapInstances,
  saveWidgetRollingVwapInstances,
} from '../rollingVwapInstancesStorage.ts'
import {
  WIDGET_MARKET_INDICATORS_STORAGE_KEY,
  loadWidgetMarketIndicators,
  saveWidgetMarketIndicators,
} from '../marketIndicatorStorage.ts'
import { failedStorageWrites } from '../lib/browserStorage.ts'

export type RollingVwapPanelBootstrapResult = {
  instances: RollingVwapInstance[]
  activeIndicators: MarketIndicatorId[]
  migrationApplied: boolean
}

export function bootstrapRollingVwapPanelState(panelId: string): RollingVwapPanelBootstrapResult {
  const hasEntry = hasWidgetRollingVwapInstancesEntry(panelId)
  const loadedInstances = hasEntry ? loadWidgetRollingVwapInstances(panelId) : []
  const activeIndicators = loadWidgetMarketIndicators(panelId)
  const legacySettings = loadWidgetRollingVwapSettings(panelId)
  const legacyPresentation = loadWidgetMarketIndicatorPresentation(panelId, 'rolling-vwap')

  const migration = migrateLegacyRollingVwapToInstances({
    hasInstancesEntry: hasEntry,
    loadedInstances,
    activeIndicators,
    legacySettings,
    legacyPresentation,
  })

  const instances = sanitizeRollingVwapInstances(
    migration.migrationNeeded ? migration.instances : loadedInstances,
  )
  const nextActiveIndicators = migration.migrationNeeded
    ? migration.activeIndicators
    : [...activeIndicators]

  if (migration.migrationNeeded) {
    // Persist the migrated instance (and the indicator list) before touching the
    // legacy presentation: if a write fails, the legacy entry still holds the four
    // center-line settings and the migration runs again on the next load.
    saveWidgetRollingVwapInstances(panelId, instances, instances)
    saveWidgetMarketIndicators(panelId, nextActiveIndicators)
  }

  // Instances own Rolling VWAP presentation. The legacy global entry was folded
  // into the migrated instance (or is inert when instances already exist), so it
  // is cleared only after persistence succeeded and never rendered again.
  const saved =
    !failedStorageWrites().has(WIDGET_ROLLING_VWAP_INSTANCES_STORAGE_KEY) &&
    !failedStorageWrites().has(WIDGET_MARKET_INDICATORS_STORAGE_KEY)
  if (saved && Object.keys(legacyPresentation).length > 0) {
    saveWidgetMarketIndicatorPresentation(panelId, 'rolling-vwap', {})
  }

  return {
    instances,
    activeIndicators: nextActiveIndicators,
    migrationApplied: migration.migrationNeeded,
  }
}
