/**
 * Indicators of the 15min Binary Wide widget. They are the ones of the Perp Chart: same ids,
 * same settings and same storage keys (every record belongs to one panel). Only the values a
 * panel starts with are chosen for 15-minute rounds: low enough that most rounds show some color.
 */
import { createPanelSettingStore } from './lib/panelSettingStore.ts'
import { WIDGET_LIQUIDATION_EVENT_MARKS_SETTINGS_STORAGE_KEY } from './liquidationEventMarksSettingsStorage.ts'
import { WIDGET_LIQUIDATION_LEVELS_SETTINGS_STORAGE_KEY } from './liquidationLevelsSettingsStorage.ts'
import { WIDGET_LIQUIDATIONS_SETTINGS_STORAGE_KEY } from './liquidationsSettingsStorage.ts'
import {
  DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS,
  sanitizeAggregatedLiquidationsSettings,
  type AggregatedLiquidationsSettings,
} from './market/aggregatedLiquidationsSettings.ts'
import type { MarketIndicatorId } from './market/indicators.ts'
import {
  DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS,
  sanitizeLiquidationEventMarksSettings,
  type LiquidationEventMarksSettings,
} from './market/liquidationEventMarksSettings.ts'
import {
  sanitizeLiquidationLevelsSettings,
  type LiquidationLevelsSettings,
} from './market/liquidationLevelsSettings.ts'
import {
  createDefaultRollingVwapDistanceSettings,
  sanitizeRollingVwapDistanceSettings,
  type RollingVwapDistanceSettings,
} from './market/rollingVwapDistance.ts'
import { createDefaultRsiSettings, sanitizeRsiSettings, type RsiSettings } from './market/rsi.ts'
import {
  sanitizeMarketIndicatorPresentation,
  WIDGET_MARKET_INDICATOR_PRESENTATION_STORAGE_KEY,
  type MarketIndicatorPresentation,
} from './marketIndicatorPresentationStorage.ts'
import { WIDGET_MARKET_INDICATORS_STORAGE_KEY } from './marketIndicatorStorage.ts'
import { WIDGET_MARKET_RSI_SETTINGS_STORAGE_KEY } from './marketRsiSettingsStorage.ts'
import { WIDGET_ROLLING_VWAP_DISTANCE_SETTINGS_STORAGE_KEY } from './rollingVwapDistanceSettingsStorage.ts'

export const BINARY_WIDE_INDICATOR_IDS = [
  'rolling-vwap-distance',
  'rsi',
  'aggregated-liquidations',
  'liquidation-levels',
  'liquidation-event-marks',
] as const satisfies readonly MarketIndicatorId[]

export type BinaryWideIndicatorId = (typeof BINARY_WIDE_INDICATOR_IDS)[number]

export function isBinaryWideIndicatorId(value: unknown): value is BinaryWideIndicatorId {
  return (BINARY_WIDE_INDICATOR_IDS as readonly unknown[]).includes(value)
}

/** The indicators that are switched on; all of them until the user changes that. */
export const wideIndicatorsStore = createPanelSettingStore<BinaryWideIndicatorId[]>({
  storageKey: WIDGET_MARKET_INDICATORS_STORAGE_KEY,
  sanitize: (value) =>
    Array.isArray(value)
      ? BINARY_WIDE_INDICATOR_IDS.filter((id) => value.includes(id))
      : [...BINARY_WIDE_INDICATOR_IDS],
})

/** 7 is half a round, so a turn shows in time. */
export const wideRsiStore = createPanelSettingStore<RsiSettings>({
  storageKey: WIDGET_MARKET_RSI_SETTINGS_STORAGE_KEY,
  sanitize: (value) =>
    sanitizeRsiSettings(
      value ?? { ...createDefaultRsiSettings(), period: 7 },
    ),
})

/** Color, opacity, width and style of the RSI line. */
export const wideRsiLookStore = createPanelSettingStore<{ rsi: MarketIndicatorPresentation }>({
  storageKey: WIDGET_MARKET_INDICATOR_PRESENTATION_STORAGE_KEY,
  themed: true,
  sanitize: (value) => ({
    rsi: sanitizeMarketIndicatorPresentation((value as { rsi?: unknown } | null)?.rsi) ?? {},
  }),
})

/** The Auto window is 60 minutes on one-minute candles. */
export const wideVwapDistanceStore = createPanelSettingStore<RollingVwapDistanceSettings>({
  storageKey: WIDGET_ROLLING_VWAP_DISTANCE_SETTINGS_STORAGE_KEY,
  themed: true,
  sanitize: (value) =>
    sanitizeRollingVwapDistanceSettings(
      value ?? {
        ...createDefaultRollingVwapDistanceSettings(),
        upperLevelPercent: 0.15,
        lowerLevelPercent: -0.15,
      },
    ),
})

export const wideLiquidationsStore = createPanelSettingStore<AggregatedLiquidationsSettings>({
  storageKey: WIDGET_LIQUIDATIONS_SETTINGS_STORAGE_KEY,
  sanitize: (value) =>
    sanitizeAggregatedLiquidationsSettings(
      value ?? {
        ...DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS,
        thresholdMode: 'manual',
        thresholdUsd: 10_000,
      },
    ),
})

export const wideLevelsStore = createPanelSettingStore<LiquidationLevelsSettings>({
  storageKey: WIDGET_LIQUIDATION_LEVELS_SETTINGS_STORAGE_KEY,
  themed: true,
  sanitize: (value) =>
    sanitizeLiquidationLevelsSettings(value ?? { showCumulativeLine: false, minHighlightUsd: 0 }),
})

export const wideMarksStore = createPanelSettingStore<LiquidationEventMarksSettings>({
  storageKey: WIDGET_LIQUIDATION_EVENT_MARKS_SETTINGS_STORAGE_KEY,
  sanitize: (value) =>
    sanitizeLiquidationEventMarksSettings(
      value ?? { ...DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS, minNotionalUsd: 10_000 },
    ),
})
