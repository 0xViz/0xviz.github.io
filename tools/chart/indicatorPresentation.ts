/**
 * Pure presentation defaults and sanitizers for the seven installed indicators.
 *
 * Neutral grayscale roles, line widths, stroke styles and per-indicator values
 * mirror the recorded 0xDeck references. No chart, UI or storage imports:
 * rendering and persistence stay with their own owners.
 */

/** Installed indicator module IDs in registry order. */
export const INDICATOR_PRESENTATION_IDS = [
  'cvd',
  'ema',
  'order-book-imbalance',
  'rolling-vwap',
  'rolling-vwap-distance',
  'rsi',
  'time-based-vwap',
] as const
export type IndicatorPresentationId = (typeof INDICATOR_PRESENTATION_IDS)[number]

/** Neutral grayscale palette shared by every indicator role. */
export const INDICATOR_PRESENTATION_PALETTE = {
  light: '#D4D4D4',
  medium: '#A3A3A3',
  dark: '#737373',
  subtle: '#525252',
} as const

/** Default color and opacity percentages per style role. */
export const INDICATOR_PRESENTATION_ROLE_DEFAULTS = {
  primaryLine: { color: INDICATOR_PRESENTATION_PALETTE.light, opacity: 100 },
  secondaryLine: { color: INDICATOR_PRESENTATION_PALETTE.medium, opacity: 70 },
  fill: { color: INDICATOR_PRESENTATION_PALETTE.medium, opacity: 25 },
} as const

export type IndicatorPresentationRole = keyof typeof INDICATOR_PRESENTATION_ROLE_DEFAULTS

/** Selectable line widths (px) and stroke styles. */
export const INDICATOR_LINE_WIDTHS = [1, 2, 3, 4] as const
export type IndicatorLineWidth = (typeof INDICATOR_LINE_WIDTHS)[number]
export const INDICATOR_LINE_STYLES = ['solid', 'dotted'] as const
export type IndicatorLineStyle = (typeof INDICATOR_LINE_STYLES)[number]
export const DEFAULT_INDICATOR_LINE_WIDTH: IndicatorLineWidth = 1
export const DEFAULT_INDICATOR_LINE_STYLE: IndicatorLineStyle = 'solid'

export type IndicatorSeriesStyle = {
  readonly color: string
  readonly opacity: number
  readonly lineWidth: IndicatorLineWidth
  readonly lineStyle: IndicatorLineStyle
}
export type IndicatorFillStyle = {
  readonly color: string
  readonly opacity: number
}
export type IndicatorPlacement = 'overlay' | 'pane'
export type TimeBasedVwapSeriesKey = 'vwap' | 'upper' | 'lower'
export const TIME_BASED_VWAP_SERIES_KEYS = ['vwap', 'upper', 'lower'] as const

export type GenericIndicatorPresentation = {
  readonly kind: 'generic'
  readonly id: 'ema' | 'cvd' | 'order-book-imbalance'
  readonly placement: IndicatorPlacement
  readonly line: IndicatorSeriesStyle
}
export type RsiIndicatorPresentation = {
  readonly kind: 'rsi'
  readonly id: 'rsi'
  readonly placement: 'pane'
  readonly line: IndicatorSeriesStyle
  readonly thresholdGlow: boolean
}
export type TimeBasedVwapIndicatorPresentation = {
  readonly kind: 'time-based-vwap'
  readonly id: 'time-based-vwap'
  readonly placement: 'overlay'
  readonly series: Record<TimeBasedVwapSeriesKey, IndicatorSeriesStyle>
  readonly bandFill: IndicatorFillStyle
}
export type RollingVwapIndicatorPresentation = {
  readonly kind: 'rolling-vwap'
  readonly id: 'rolling-vwap'
  readonly placement: 'overlay'
  readonly center: IndicatorSeriesStyle
}
export type RollingVwapDistanceIndicatorPresentation = {
  readonly kind: 'rolling-vwap-distance'
  readonly id: 'rolling-vwap-distance'
  readonly placement: 'pane'
  readonly line: IndicatorSeriesStyle
  readonly upperLevelPercent: number
  readonly lowerLevelPercent: number
  readonly thresholdGlow: boolean
}
export type IndicatorPresentation =
  | GenericIndicatorPresentation
  | RsiIndicatorPresentation
  | TimeBasedVwapIndicatorPresentation
  | RollingVwapIndicatorPresentation
  | RollingVwapDistanceIndicatorPresentation

function roleSeriesStyle(role: IndicatorPresentationRole = 'primaryLine'): IndicatorSeriesStyle {
  const roleDefault = INDICATOR_PRESENTATION_ROLE_DEFAULTS[role]
  return {
    color: roleDefault.color,
    opacity: roleDefault.opacity,
    lineWidth: DEFAULT_INDICATOR_LINE_WIDTH,
    lineStyle: DEFAULT_INDICATOR_LINE_STYLE,
  }
}

function roleFillStyle(): IndicatorFillStyle {
  const roleDefault = INDICATOR_PRESENTATION_ROLE_DEFAULTS.fill
  return { color: roleDefault.color, opacity: roleDefault.opacity }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value)
}
function isOpacity(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}
function isLineWidth(value: unknown): value is IndicatorLineWidth {
  return typeof value === 'number' && Number.isInteger(value) && (INDICATOR_LINE_WIDTHS as readonly number[]).includes(value)
}
function isLineStyle(value: unknown): value is IndicatorLineStyle {
  return typeof value === 'string' && (INDICATOR_LINE_STYLES as readonly string[]).includes(value)
}
function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function sanitizeSeriesStyle(value: unknown, fallback: IndicatorSeriesStyle): IndicatorSeriesStyle {
  const record = isRecord(value) ? value : {}
  return {
    color: isHexColor(record.color) ? record.color : fallback.color,
    opacity: isOpacity(record.opacity) ? record.opacity : fallback.opacity,
    lineWidth: isLineWidth(record.lineWidth) ? record.lineWidth : fallback.lineWidth,
    lineStyle: isLineStyle(record.lineStyle) ? record.lineStyle : fallback.lineStyle,
  }
}

function sanitizeFillStyle(value: unknown, fallback: IndicatorFillStyle): IndicatorFillStyle {
  const record = isRecord(value) ? value : {}
  return {
    color: isHexColor(record.color) ? record.color : fallback.color,
    opacity: isOpacity(record.opacity) ? record.opacity : fallback.opacity,
  }
}

/** True only for the seven installed indicator presentation IDs. */
export function isIndicatorPresentationId(value: unknown): value is IndicatorPresentationId {
  return typeof value === 'string' && (INDICATOR_PRESENTATION_IDS as readonly string[]).includes(value)
}

/** Fresh default presentation for one installed indicator, or undefined for an unknown ID. */
export function getIndicatorPresentationDefaults(indicatorId: string): IndicatorPresentation | undefined {
  switch (indicatorId) {
    case 'ema':
      return { kind: 'generic', id: 'ema', placement: 'overlay', line: roleSeriesStyle() }
    case 'cvd':
      return { kind: 'generic', id: 'cvd', placement: 'pane', line: roleSeriesStyle() }
    case 'order-book-imbalance':
      return { kind: 'generic', id: 'order-book-imbalance', placement: 'pane', line: roleSeriesStyle() }
    case 'rsi':
      return { kind: 'rsi', id: 'rsi', placement: 'pane', line: roleSeriesStyle(), thresholdGlow: true }
    case 'rolling-vwap':
      return { kind: 'rolling-vwap', id: 'rolling-vwap', placement: 'overlay', center: roleSeriesStyle() }
    case 'time-based-vwap':
      return {
        kind: 'time-based-vwap',
        id: 'time-based-vwap',
        placement: 'overlay',
        series: { vwap: roleSeriesStyle(), upper: roleSeriesStyle('secondaryLine'), lower: roleSeriesStyle('secondaryLine') },
        bandFill: roleFillStyle(),
      }
    case 'rolling-vwap-distance':
      return {
        kind: 'rolling-vwap-distance',
        id: 'rolling-vwap-distance',
        placement: 'pane',
        line: roleSeriesStyle(),
        upperLevelPercent: 1,
        lowerLevelPercent: -1,
        thresholdGlow: true,
      }
    default:
      return undefined
  }
}

/** Same as `getIndicatorPresentationDefaults`, but throws for an unknown indicator ID. */
export function requireIndicatorPresentationDefaults(indicatorId: string): IndicatorPresentation {
  const defaults = getIndicatorPresentationDefaults(indicatorId)
  if (!defaults) throw new Error(`Unknown indicator presentation id "${indicatorId}".`)
  return defaults
}

/**
 * Field-by-field sanitizer for one installed indicator. Unknown IDs return
 * undefined; malformed or invalid fields fall back to the indicator default,
 * unknown keys are dropped and valid overrides are kept.
 */
export function sanitizeIndicatorPresentation(indicatorId: string, value: unknown): IndicatorPresentation | undefined {
  const defaults = getIndicatorPresentationDefaults(indicatorId)
  if (!defaults) return undefined
  const record = isRecord(value) ? value : {}
  switch (defaults.kind) {
    case 'generic':
      return { ...defaults, line: sanitizeSeriesStyle(record.line, defaults.line) }
    case 'rsi':
      return {
        ...defaults,
        line: sanitizeSeriesStyle(record.line, defaults.line),
        thresholdGlow: typeof record.thresholdGlow === 'boolean' ? record.thresholdGlow : defaults.thresholdGlow,
      }
    case 'rolling-vwap':
      return { ...defaults, center: sanitizeSeriesStyle(record.center, defaults.center) }
    case 'time-based-vwap': {
      const series = isRecord(record.series) ? record.series : {}
      return {
        ...defaults,
        series: {
          vwap: sanitizeSeriesStyle(series.vwap, defaults.series.vwap),
          upper: sanitizeSeriesStyle(series.upper, defaults.series.upper),
          lower: sanitizeSeriesStyle(series.lower, defaults.series.lower),
        },
        bandFill: sanitizeFillStyle(record.bandFill, defaults.bandFill),
      }
    }
    case 'rolling-vwap-distance': {
      const upper = isFiniteNumber(record.upperLevelPercent) ? record.upperLevelPercent : defaults.upperLevelPercent
      const lower = isFiniteNumber(record.lowerLevelPercent) ? record.lowerLevelPercent : defaults.lowerLevelPercent
      const anchored = upper >= 0 && lower <= 0
      return {
        ...defaults,
        line: sanitizeSeriesStyle(record.line, defaults.line),
        upperLevelPercent: anchored ? upper : defaults.upperLevelPercent,
        lowerLevelPercent: anchored ? lower : defaults.lowerLevelPercent,
        thresholdGlow: typeof record.thresholdGlow === 'boolean' ? record.thresholdGlow : defaults.thresholdGlow,
      }
    }
  }
}
