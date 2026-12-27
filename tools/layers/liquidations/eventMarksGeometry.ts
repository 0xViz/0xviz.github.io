/**
 * Pure geometry, scale and amount-label model for Liquidation Event Marks (LL-4B).
 *
 * Every event stays one horizontal mark at its raw execution price in the column
 * of the candle that contains it. Marks are never aggregated, merged or stacked,
 * and the execution price is never clamped, scaled or rebased.
 *
 * Length, thickness and opacity encode the event notional on the fixed 0xDeck
 * two-decade log scale anchored at the persisted `minNotionalUsd`:
 *  - length: 0.25× → 1.5× candle width (`0.25 + 1.25 × min(1, decades / 2)`)
 *  - thickness: `2 + 2 × min(2, decades)` px (2 → 6 px)
 *  - opacity: `0.55 + 0.22 × decades` clamped to 1 (55 % → 99 % → 100 %)
 *
 * Pure functions only: no chart, React, DOM, storage, state or runtime access, so
 * the model is deterministic and the LL-4C primitive only paints it.
 */
import type { LiquidationSide } from '../../../contracts/index.ts'
import {
  LIQUIDATION_EVENT_MARK_LOG_DECADES, liquidationEventMarkLogDecades, liquidationMarkerColor,
  type LiquidationEventMark, type LiquidationEventMarksSettings,
} from './eventMarks.ts'

export { LIQUIDATION_EVENT_MARK_LONG_COLOR, LIQUIDATION_EVENT_MARK_SHORT_COLOR } from './eventMarks.ts'

/** Length as a candle-width multiple: ×0.25 at the anchor, gaining ×1.25 to ×1.5 at ≥100×. */
export const LIQUIDATION_EVENT_MARK_MIN_LENGTH_FACTOR = 0.25
export const LIQUIDATION_EVENT_MARK_LENGTH_GAIN = 1.25
/** Thickness in CSS px: 2 px at the anchor, gaining 2 px per decade, capped at 6 px at ≥100×. */
export const LIQUIDATION_EVENT_MARK_MIN_THICKNESS_PX = 2
export const LIQUIDATION_EVENT_MARK_THICKNESS_GAIN_PX = 2
/** Opacity: 0.55 at the anchor, gaining 0.22 per decade, clamped to 1 above the 100× scale. */
export const LIQUIDATION_EVENT_MARK_BASE_OPACITY = 0.55
export const LIQUIDATION_EVENT_MARK_OPACITY_GAIN = 0.22

/** Pure visual scale channels for one event relative to the persisted filter anchor. */
export interface LiquidationEventMarkScale {
  readonly logDecades: number
  readonly lengthFactor: number
  readonly thicknessPx: number
  readonly opacity: number
}

/** One drawable mark: raw price in its candle column plus 0xDeck channels and optional amount label. */
export interface LiquidationEventMarkGeometry {
  /** Open time of the candle that contains the event (UTC ms); the mark stays in this column. */
  readonly time: number
  /** Raw execution price, preserved as-is: never clamped, scaled or rebased. */
  readonly price: number
  readonly side: LiquidationSide
  readonly notional: number
  readonly color: string
  readonly lengthFactor: number
  readonly thicknessPx: number
  readonly opacity: number
  /** Compact USD text at/above `labelThresholdUsd`; `null` below it or for invalid input. */
  readonly label: string | null
}

/** Mark length as a multiple of the containing candle width: 0.25× at the anchor to 1.5× at ≥100×. */
export function liquidationEventMarkLengthFactor(notionalUsd: number, thresholdUsd: number): number {
  const decades = liquidationEventMarkLogDecades(notionalUsd, thresholdUsd)
  return LIQUIDATION_EVENT_MARK_MIN_LENGTH_FACTOR + LIQUIDATION_EVENT_MARK_LENGTH_GAIN * Math.min(1, decades / LIQUIDATION_EVENT_MARK_LOG_DECADES)
}

/** Mark thickness in CSS px: 2 px at the anchor and 6 px at and above 100× the threshold. */
export function liquidationEventMarkThicknessPx(notionalUsd: number, thresholdUsd: number): number {
  const decades = liquidationEventMarkLogDecades(notionalUsd, thresholdUsd)
  return LIQUIDATION_EVENT_MARK_MIN_THICKNESS_PX + LIQUIDATION_EVENT_MARK_THICKNESS_GAIN_PX * Math.min(LIQUIDATION_EVENT_MARK_LOG_DECADES, decades)
}

/** Mark opacity in `[0.55, 1]`: 0.55 at the anchor, 0.99 at 100× and clamped to 1 above it. */
export function liquidationEventMarkOpacity(notionalUsd: number, thresholdUsd: number): number {
  return Math.min(1, LIQUIDATION_EVENT_MARK_BASE_OPACITY + LIQUIDATION_EVENT_MARK_OPACITY_GAIN * liquidationEventMarkLogDecades(notionalUsd, thresholdUsd))
}

/** All three scale channels from the same log anchor; malformed or sub-anchor inputs resolve to the anchor values. */
export function liquidationEventMarkScale(notionalUsd: number, thresholdUsd: number): LiquidationEventMarkScale {
  return {
    logDecades: liquidationEventMarkLogDecades(notionalUsd, thresholdUsd),
    lengthFactor: liquidationEventMarkLengthFactor(notionalUsd, thresholdUsd),
    thicknessPx: liquidationEventMarkThicknessPx(notionalUsd, thresholdUsd),
    opacity: liquidationEventMarkOpacity(notionalUsd, thresholdUsd),
  }
}

const COMPACT_USD_UNITS: ReadonlyArray<readonly [number, string]> = [[1_000_000_000, 'B'], [1_000_000, 'M'], [1_000, 'k']]

/** 0xDeck compact USD text (`$6.2M`, `$100k`, `$1B`); non-finite or negative input is safe and reads `$0`. */
export function formatLiquidationEventMarkNotional(notionalUsd: number): string {
  if (!Number.isFinite(notionalUsd) || notionalUsd < 0) return '$0'
  for (const [size, suffix] of COMPACT_USD_UNITS) {
    if (notionalUsd < size) continue
    const scaled = notionalUsd / size
    const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2
    let text = scaled.toFixed(digits)
    // Strip trailing decimals only, so a whole `100` never becomes `1`.
    if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '')
    return `$${text}${suffix}`
  }
  return `$${Math.round(notionalUsd)}`
}

/** True when the event is at or above the persisted label threshold (inclusive); invalid inputs never label. */
export function liquidationEventMarkHasLabel(notionalUsd: number, labelThresholdUsd: number): boolean {
  return Number.isFinite(notionalUsd) && notionalUsd > 0 && Number.isFinite(labelThresholdUsd) && labelThresholdUsd >= 0 && notionalUsd >= labelThresholdUsd
}

/** Compact label text when eligible, or `null` below the threshold or for malformed input. */
export function liquidationEventMarkLabel(notionalUsd: number, labelThresholdUsd: number): string | null {
  return liquidationEventMarkHasLabel(notionalUsd, labelThresholdUsd) ? formatLiquidationEventMarkNotional(notionalUsd) : null
}

/** Projects one already-mapped mark without filtering, merging or altering its candle time or raw price. */
export function liquidationEventMarkGeometry(mark: LiquidationEventMark, settings: LiquidationEventMarksSettings): LiquidationEventMarkGeometry {
  return {
    time: mark.time,
    price: mark.price,
    side: mark.side,
    notional: mark.notional,
    color: liquidationMarkerColor(mark.side),
    lengthFactor: liquidationEventMarkLengthFactor(mark.notional, settings.minNotionalUsd),
    thicknessPx: liquidationEventMarkThicknessPx(mark.notional, settings.minNotionalUsd),
    opacity: liquidationEventMarkOpacity(mark.notional, settings.minNotionalUsd),
    label: liquidationEventMarkLabel(mark.notional, settings.labelThresholdUsd),
  }
}

/** One geometry per input mark in input order: duplicate events in one candle stay separate marks. */
export function liquidationEventMarksGeometry(marks: readonly LiquidationEventMark[], settings: LiquidationEventMarksSettings): LiquidationEventMarkGeometry[] {
  return marks.map((mark) => liquidationEventMarkGeometry(mark, settings))
}
