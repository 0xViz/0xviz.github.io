/**
 * Live liquidation-level profile settings (per chart panel).
 *
 * The profile is a bar / fill object: each direction owns one shared
 * Color + Opacity pair (never a stroke width or a Line/Dot style), plus one bar
 * extent control — how far a bar may reach left from the pane's right edge,
 * exactly like the FRVP histogram's max width.
 *
 * The liquidation profile is gray: only a bar worth at least `minHighlightUsd`
 * gets its side color (the shared semantic pair, long = green, short = red). Its
 * cumulative line has a color of its own and never follows the filter. The
 * trigger-order profiles have neither, and always show the side colors.
 */
import {
  MARKET_SEMANTIC_NEGATIVE_COLOR,
  MARKET_SEMANTIC_POSITIVE_COLOR,
} from './marketSemanticColors.ts'
import {
  clampMarketStyleOpacityPercent,
  isMarketStyleHexColor,
  MARKET_STYLE_PALETTE,
} from './marketStylePalette.ts'
import { withThemeDefaults } from './themeDefaultColors.ts'

/** Default bar opacity: readable over candles without hiding them. */
export const LIQUIDATION_LEVELS_DEFAULT_OPACITY_PERCENT = 60

/** Default bar extent as a share of the CANDLE pane plot width. */
export const LIQUIDATION_LEVELS_DEFAULT_MAX_WIDTH_PERCENT = 10

/** A bar is one pixel row of the pane, so its USD value grows when the chart is zoomed out. */
export const LIQUIDATION_LEVELS_DEFAULT_MIN_HIGHLIGHT_USD = 1_000_000

export const LIQUIDATION_LEVELS_MIN_WIDTH_PERCENT = 5
export const LIQUIDATION_LEVELS_MAX_WIDTH_PERCENT = 100
export const LIQUIDATION_LEVELS_WIDTH_STEP_PERCENT = 5

export interface LiquidationLevelsSettings {
  /** Long positions (positive size) are green by default. */
  longColor: string
  longOpacityPercent: number
  /** Short positions (negative size) are red by default. */
  shortColor: string
  shortOpacityPercent: number
  /** Bars below the filter (liquidation kind only). */
  neutralColor: string
  neutralOpacityPercent: number
  /** Smallest USD value of a bar that gets its side color; 0 colors all (liquidation kind only). */
  minHighlightUsd: number
  /** Cumulative line, both sides (liquidation kind only). */
  cumulativeColor: string
  cumulativeOpacityPercent: number
  /** Bar extent, in percent of the candle pane's plot width (5–100). */
  maxWidthPercent: number
  /**
   * Cumulative liquidation-notional line (liquidation kind only; the trigger-
   * order profiles ignore the field). Defaults on.
   */
  showCumulativeLine: boolean
  /**
   * Symmetric percentage read-out and its paired-level marker (liquidation
   * kind only). Defaults on.
   */
  showSymmetricReadout: boolean
}

/** On a dark theme; `sanitizeLiquidationLevelsSettings` gives the ones of the active theme. */
export const DEFAULT_LIQUIDATION_LEVELS_SETTINGS: LiquidationLevelsSettings = {
  longColor: MARKET_SEMANTIC_POSITIVE_COLOR,
  longOpacityPercent: LIQUIDATION_LEVELS_DEFAULT_OPACITY_PERCENT,
  shortColor: MARKET_SEMANTIC_NEGATIVE_COLOR,
  shortOpacityPercent: LIQUIDATION_LEVELS_DEFAULT_OPACITY_PERCENT,
  neutralColor: MARKET_STYLE_PALETTE.medium,
  neutralOpacityPercent: 40,
  minHighlightUsd: LIQUIDATION_LEVELS_DEFAULT_MIN_HIGHLIGHT_USD,
  cumulativeColor: MARKET_STYLE_PALETTE.medium,
  cumulativeOpacityPercent: 40,
  maxWidthPercent: LIQUIDATION_LEVELS_DEFAULT_MAX_WIDTH_PERCENT,
  showCumulativeLine: true,
  showSymmetricReadout: true,
}

export function sanitizeLiquidationLevelsMaxWidthPercent(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return LIQUIDATION_LEVELS_DEFAULT_MAX_WIDTH_PERCENT
  }
  return Math.min(
    LIQUIDATION_LEVELS_MAX_WIDTH_PERCENT,
    Math.max(LIQUIDATION_LEVELS_MIN_WIDTH_PERCENT, Math.round(value)),
  )
}

/** Field-by-field sanitizer: one invalid field never discards the record. */
export function sanitizeLiquidationLevelsSettings(
  value: unknown,
): LiquidationLevelsSettings {
  const defaults = withThemeDefaults(DEFAULT_LIQUIDATION_LEVELS_SETTINGS)
  if (!value || typeof value !== 'object') return { ...defaults }
  const record = value as Record<string, unknown>
  const color = (key: 'longColor' | 'shortColor' | 'neutralColor' | 'cumulativeColor') => {
    const field = record[key]
    return isMarketStyleHexColor(field) ? field : defaults[key]
  }
  const opacity = (
    key:
      | 'longOpacityPercent'
      | 'shortOpacityPercent'
      | 'neutralOpacityPercent'
      | 'cumulativeOpacityPercent',
  ) => {
    const field = record[key]
    return typeof field === 'number'
      ? clampMarketStyleOpacityPercent(field)
      : DEFAULT_LIQUIDATION_LEVELS_SETTINGS[key]
  }
  return {
    longColor: color('longColor'),
    longOpacityPercent: opacity('longOpacityPercent'),
    shortColor: color('shortColor'),
    shortOpacityPercent: opacity('shortOpacityPercent'),
    neutralColor: color('neutralColor'),
    neutralOpacityPercent: opacity('neutralOpacityPercent'),
    minHighlightUsd:
      typeof record.minHighlightUsd === 'number' &&
      Number.isFinite(record.minHighlightUsd) &&
      record.minHighlightUsd >= 0
        ? record.minHighlightUsd
        : DEFAULT_LIQUIDATION_LEVELS_SETTINGS.minHighlightUsd,
    cumulativeColor: color('cumulativeColor'),
    cumulativeOpacityPercent: opacity('cumulativeOpacityPercent'),
    maxWidthPercent: sanitizeLiquidationLevelsMaxWidthPercent(record.maxWidthPercent),
    showCumulativeLine:
      typeof record.showCumulativeLine === 'boolean'
        ? record.showCumulativeLine
        : DEFAULT_LIQUIDATION_LEVELS_SETTINGS.showCumulativeLine,
    showSymmetricReadout:
      typeof record.showSymmetricReadout === 'boolean'
        ? record.showSymmetricReadout
        : DEFAULT_LIQUIDATION_LEVELS_SETTINGS.showSymmetricReadout,
  }
}

/**
 * Whether a hovered liquidation row can change any chart output.
 *
 * The paired-level marker is the only hover-dependent paint, and it needs both
 * the cumulative line (its draw pass) and the symmetric read-out (which
 * resolves the pair). With either toggle off a hover changes nothing on the
 * chart, so the panel must not request a primitive repaint for it.
 */
export function liquidationLevelsPaintsPairedMarker(
  settings: LiquidationLevelsSettings,
): boolean {
  return settings.showCumulativeLine && settings.showSymmetricReadout
}

export function liquidationLevelsSettingsEqual(
  a: LiquidationLevelsSettings,
  b: LiquidationLevelsSettings,
): boolean {
  return (
    a.longColor === b.longColor &&
    a.longOpacityPercent === b.longOpacityPercent &&
    a.shortColor === b.shortColor &&
    a.shortOpacityPercent === b.shortOpacityPercent &&
    a.neutralColor === b.neutralColor &&
    a.neutralOpacityPercent === b.neutralOpacityPercent &&
    a.minHighlightUsd === b.minHighlightUsd &&
    a.cumulativeColor === b.cumulativeColor &&
    a.cumulativeOpacityPercent === b.cumulativeOpacityPercent &&
    a.maxWidthPercent === b.maxWidthPercent &&
    a.showCumulativeLine === b.showCumulativeLine &&
    a.showSymmetricReadout === b.showSymmetricReadout
  )
}
