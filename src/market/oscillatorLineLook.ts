import {
  LineStyle,
  type BaselineData,
  type ISeriesApi,
  type LineWidth,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { LineChartStrokeWidth } from './lineChartStroke.ts'
import { MARKET_STYLE_DEFAULTS } from './marketStylePalette.ts'
import { withThemeDefaults } from './themeDefaultColors.ts'

/**
 * Shared look of the RSI and Rolling VWAP distance panes. In the default color the line is a
 * hairline between the two levels and a full-strength 1px line beyond them, so only the
 * excursions stand out. A color, a larger width or a dotted style chosen by the user is drawn
 * as chosen.
 */

/** One device pixel on a 2x screen; see `BTC_PERPETUAL_CURRENT_PRICE_LINE_WIDTH`. */
export const OSCILLATOR_HAIRLINE_WIDTH = 0.5 as LineWidth

export const OSCILLATOR_EXCURSION_LINE_WIDTH: LineWidth = 1

/** Fade of the default-colored line between the levels; it multiplies the line's own opacity. */
export const OSCILLATOR_DEFAULT_LINE_OPACITY_PERCENT = 45

/**
 * Opacity of the level lines relative to the default line. A sloped hairline is antialiased over
 * two pixels, so a horizontal one needs half the strength to look the same gray.
 */
export const OSCILLATOR_LEVEL_LINE_OPACITY_PERCENT = 50

export function isDefaultOscillatorColor(color: string): boolean {
  return color.toUpperCase() === withThemeDefaults(MARKET_STYLE_DEFAULTS.primaryLine.color)
}

export function oscillatorLineWidth(color: string, width: LineChartStrokeWidth): LineWidth {
  return width === 1 && isDefaultOscillatorColor(color) ? OSCILLATOR_HAIRLINE_WIDTH : width
}

/** The library cannot vary the width along a line, so a hairline gets its excursions drawn over it. */
export function needsExcursionLines(line: { lineWidth: number; lineStyle: LineStyle }): boolean {
  return line.lineWidth === OSCILLATOR_HAIRLINE_WIDTH && line.lineStyle === LineStyle.Solid
}

type FillPoint = { time: number; value: number }

const NO_FILL = { topFillColor2: 'rgba(0, 0, 0, 0)', bottomFillColor1: 'rgba(0, 0, 0, 0)' }

/**
 * The library fills the pixel row of the base level along the whole line, which tints the gray
 * level line. So a point is only filled when it, or the one after it, is beyond the level.
 */
function toThresholdFillPoint(point: FillPoint, filled: boolean): BaselineData<UTCTimestamp> {
  const data = { time: point.time as UTCTimestamp, value: point.value }
  return filled ? data : { ...data, ...NO_FILL }
}

const fillTails = new WeakMap<ISeriesApi<'Baseline'>, FillPoint[]>()

export function setThresholdFillData(
  series: ISeriesApi<'Baseline'>,
  points: readonly FillPoint[],
  isBeyond: (value: number) => boolean,
): void {
  series.setData(
    points.map((point, index) => {
      const next = points[index + 1]
      return toThresholdFillPoint(
        point,
        isBeyond(point.value) || (next !== undefined && isBeyond(next.value)),
      )
    }),
  )
  fillTails.set(series, points.slice(-2))
}

export function updateThresholdFillPoint(
  series: ISeriesApi<'Baseline'>,
  point: FillPoint,
  isBeyond: (value: number) => boolean,
): void {
  const tail = fillTails.get(series) ?? []
  const last = tail.at(-1)
  const previous = last?.time === point.time ? tail.at(-2) : last
  const wasBeyond = last?.time === point.time && isBeyond(last.value)
  series.update(toThresholdFillPoint(point, isBeyond(point.value)))
  // The segment that just crossed the level starts at the previous point.
  if (previous && isBeyond(point.value) && !wasBeyond && !isBeyond(previous.value)) {
    series.update(toThresholdFillPoint(previous, true), true)
  }
  fillTails.set(series, previous ? [previous, point] : [point])
}
