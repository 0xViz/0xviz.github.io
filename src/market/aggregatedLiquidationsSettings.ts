export const AGGREGATED_LIQUIDATIONS_SOURCES = ['binance', 'hyperliquid', 'both'] as const
export type AggregatedLiquidationsSource = (typeof AGGREGATED_LIQUIDATIONS_SOURCES)[number]

export const AGGREGATED_LIQUIDATIONS_POSITIONS = ['bottom', 'top'] as const
export type AggregatedLiquidationsPosition = (typeof AGGREGATED_LIQUIDATIONS_POSITIONS)[number]

/**
 * Which bars keep their long/short color; the others are drawn faded gray.
 * `off` colors every bar, `auto` the largest bars in view, `manual` the bars at
 * or above `thresholdUsd`.
 */
export const AGGREGATED_LIQUIDATIONS_THRESHOLD_MODES = ['off', 'auto', 'manual'] as const
export type AggregatedLiquidationsThresholdMode =
  (typeof AGGREGATED_LIQUIDATIONS_THRESHOLD_MODES)[number]

export type AggregatedLiquidationsThreshold = {
  thresholdMode: AggregatedLiquidationsThresholdMode
  /** USD notional of one side of one bar; used by `manual` only. */
  thresholdUsd: number
}

export type AggregatedLiquidationsSettings = AggregatedLiquidationsThreshold & {
  source: AggregatedLiquidationsSource
  position: AggregatedLiquidationsPosition
}

export const DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS: AggregatedLiquidationsSettings = {
  source: 'binance',
  position: 'bottom',
  thresholdMode: 'off',
  thresholdUsd: 1_000_000,
}

function isAggregatedLiquidationsSource(
  value: unknown,
): value is AggregatedLiquidationsSource {
  return (
    typeof value === 'string' &&
    (AGGREGATED_LIQUIDATIONS_SOURCES as readonly string[]).includes(value)
  )
}

export function isAggregatedLiquidationsPosition(
  value: unknown,
): value is AggregatedLiquidationsPosition {
  return (
    typeof value === 'string' &&
    (AGGREGATED_LIQUIDATIONS_POSITIONS as readonly string[]).includes(value)
  )
}

export function isAggregatedLiquidationsThresholdMode(
  value: unknown,
): value is AggregatedLiquidationsThresholdMode {
  return (
    typeof value === 'string' &&
    (AGGREGATED_LIQUIDATIONS_THRESHOLD_MODES as readonly string[]).includes(value)
  )
}

export function isAggregatedLiquidationsThresholdUsd(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

/**
 * Sanitize one saved settings object. Only Binance data exists in V1, so any
 * other source falls back to the default instead of silently showing nothing.
 */
export function sanitizeAggregatedLiquidationsSettings(
  value: unknown,
): AggregatedLiquidationsSettings {
  if (!value || typeof value !== 'object') {
    return { ...DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS }
  }
  const record = value as Record<string, unknown>
  return {
    source: isAggregatedLiquidationsSource(record.source) && record.source === 'binance'
      ? record.source
      : DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS.source,
    position: isAggregatedLiquidationsPosition(record.position)
      ? record.position
      : DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS.position,
    thresholdMode: isAggregatedLiquidationsThresholdMode(record.thresholdMode)
      ? record.thresholdMode
      : DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS.thresholdMode,
    thresholdUsd: isAggregatedLiquidationsThresholdUsd(record.thresholdUsd)
      ? record.thresholdUsd
      : DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS.thresholdUsd,
  }
}
