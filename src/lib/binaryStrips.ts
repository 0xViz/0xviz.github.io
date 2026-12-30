/** The indicators under the chart of the 15min Binary Wide widget, from their settings. */
import { withThemeDefaults } from '../market/themeDefaultColors.ts'
import type { LineChartStrokeStyle, LineChartStrokeWidth } from '../market/lineChartStroke.ts'
import { DEFAULT_LINE_CHART_STROKE_STYLE, DEFAULT_LINE_CHART_STROKE_WIDTH } from '../market/lineChartStroke.ts'
import { MARKET_STYLE_DEFAULTS } from '../market/marketStylePalette.ts'
import type { RollingVwapDistanceSettings } from '../market/rollingVwapDistance.ts'
import { formatRollingVwapTimePeriodLabel } from '../market/rollingVwap.ts'
import { rollingVwapSettingsTimeframeCompatibility } from '../market/rollingVwapMinimumTimeframe.ts'
import type { RsiSettings } from '../market/rsi.ts'
import type { MarketIndicatorPresentation } from '../marketIndicatorPresentationStorage.ts'
import { MINUTES_KEPT, WIDE_PAST_SECONDS, type FeedPoint, type RoundMinute } from './binaryRound.ts'
import { liveRsi } from './binaryRsi.ts'
import { liveVwapDistance } from './binaryVwap.ts'

export type StripLine = {
  color: string
  /** 0 to 100. */
  opacity: number
  width: LineChartStrokeWidth
  style: LineChartStrokeStyle
}

export type StripIndicator = {
  label: string
  title: string
  compute: (minutes: readonly RoundMinute[], prices: readonly FeedPoint[]) => FeedPoint[]
  format: (value: number) => string
  /** Both levels are drawn; the line is green above `upper` and red below `lower`. */
  upper: number
  lower: number
  formatLevel: (value: number) => string
  /** Values at the edge of the strip, unless the line goes beyond them. */
  min: number
  max: number
  line: StripLine
  /** Soft fill between the line and a level it is beyond. */
  glow: boolean
  /** One-minute candles the shown part needs. */
  minutesNeeded: number
}

const PAST_MINUTES = Math.ceil(WIDE_PAST_SECONDS / 60) + 2
/** Wilder's averages forget their start after about this many periods. */
const RSI_SETTLE_PERIODS = 10

export const DEFAULT_STRIP_COLOR = MARKET_STYLE_DEFAULTS.primaryLine.color

export function rsiStrip(
  { period, overbought, oversold, thresholdGlow }: RsiSettings,
  look: MarketIndicatorPresentation,
): StripIndicator {
  return {
    label: `RSI ${period}`,
    title: 'Relative strength of one-minute closes',
    compute: (minutes, prices) => liveRsi(minutes, prices, period),
    format: (value) => value.toFixed(1),
    upper: overbought,
    lower: oversold,
    formatLevel: String,
    // Room beyond both levels.
    min: Math.max(0, Math.min(10, oversold - 10)),
    max: Math.min(100, Math.max(90, overbought + 10)),
    line: {
      color: look.color ?? withThemeDefaults(DEFAULT_STRIP_COLOR),
      opacity: look.opacity ?? 100,
      width: look.lineWidth ?? DEFAULT_LINE_CHART_STROKE_WIDTH,
      style: look.lineStyle ?? DEFAULT_LINE_CHART_STROKE_STYLE,
    },
    glow: thresholdGlow,
    minutesNeeded: Math.max(MINUTES_KEPT, period * RSI_SETTLE_PERIODS + PAST_MINUTES),
  }
}

/** With a sign in front, also for zero. */
export const signed = (value: number, digits: number) =>
  `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(digits)}`

/** Part of the half height the farther level is at. */
const LEVEL_PART = 0.7
const EMPTY_SCALE = 0.5

export function vwapDistanceStrip(settings: RollingVwapDistanceSettings): StripIndicator {
  const { windowSettings, upperLevelPercent: upper, lowerLevelPercent: lower } = settings
  const { supported, windowMs } = rollingVwapSettingsTimeframeCompatibility(
    windowSettings.fixedTimePeriod,
    '1m',
  )
  // Like on the Perp Chart, the window holds at least `minBars` candles.
  const windowSeconds = Math.max(windowMs / 1000, windowSettings.minBars * 60)
  const minutes = windowSeconds / 60
  const period =
    minutes < 120
      ? `${Math.round(minutes)}m`
      : formatRollingVwapTimePeriodLabel(windowSeconds * 1000).trim()
  const reach = Math.max(upper, -lower) / LEVEL_PART || EMPTY_SCALE
  const isShown = supported && windowSeconds <= 86_400
  return {
    label: isShown ? `VWAP ${period}` : 'VWAP · window longer than 1D',
    title: `Distance of the price from its ${period} Rolling VWAP`,
    compute: (candles, prices) =>
      isShown ? liveVwapDistance(candles, prices, windowSeconds) : [],
    format: (value) => `${signed(value, 2)}%`,
    upper,
    lower,
    formatLevel: (value) => signed(value, 2),
    min: -reach,
    max: reach,
    line: {
      color: settings.lineColor,
      opacity: settings.lineOpacity,
      width: settings.lineWidth,
      style: settings.lineStyle,
    },
    glow: settings.thresholdGlow,
    minutesNeeded: isShown ? Math.max(MINUTES_KEPT, minutes + PAST_MINUTES) : MINUTES_KEPT,
  }
}
