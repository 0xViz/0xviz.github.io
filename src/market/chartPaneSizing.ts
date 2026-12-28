import type { AutoscaleInfoProvider, IChartApi } from 'lightweight-charts'
import { resolveCandlePane } from './candlePane.ts'

/**
 * Shared pane-height sizing for non-candle panes (RSI, Rolling VWAP distance,
 * Aggregated Liquidations).
 *
 * Lightweight Charts sizes panes by stretch factor
 * (`paneHeight = stretchFactor / totalStretch * plotHeight`) and seeds the
 * candle pane with 2. A new pane opens with a factor relative to that baseline, so
 * its height does not depend on which pane was created first.
 *
 * Never size a pane with `pane.setHeight()`: it redistributes the *painted*
 * heights, which are still 0 for panes created in the same frame, and so squeezed
 * them to the library's 30px minimum whenever a chart was rebuilt.
 */

/** Candle-pane stretch factor seeded by `createChart({ addDefaultPane })`. */
export const CANDLE_PANE_BASELINE_STRETCH_FACTOR = 2

/** Height the time axis takes from the chart. */
const TIME_AXIS_HEIGHT_PX = 28

function plotHeight(chart: IChartApi): number {
  return Math.max(1, chart.options().height - TIME_AXIS_HEIGHT_PX)
}

/** Stretch factor of the candle pane; every indicator pane is measured against it. */
export function candlePaneStretchFactor(chart: IChartApi): number {
  const factor = resolveCandlePane(chart)?.getStretchFactor()
  return factor && factor > 0 ? factor : CANDLE_PANE_BASELINE_STRETCH_FACTOR
}

/**
 * Factor of a new indicator pane. `savedHeight` is the height the user gave it, relative to
 * the candle pane. Without one all panes open alike: about a tenth of the plot with every
 * pane open. A small chart gives it more, so it stays readable.
 */
export function indicatorPaneStretchFactor(
  chart: IChartApi,
  savedHeight: number | null = null,
): number {
  return candlePaneStretchFactor(chart) * (savedHeight ?? Math.max(0.13, 35 / plotHeight(chart)))
}

/** Price-scale margins shared by the panes with two level lines. */
export const LEVEL_PANE_SCALE_MARGINS = { top: 0.02, bottom: 0.02 }

/**
 * Autoscale that puts two level lines a quarter in from the top and the bottom.
 * Values beyond that widen the range equally on both sides, so nothing is cut off
 * and the lines stay symmetric.
 */
export function createLevelAutoscaleInfoProvider(
  lower: number,
  upper: number,
): AutoscaleInfoProvider {
  const center = (lower + upper) / 2
  return (baseImplementation) => {
    const base = baseImplementation()
    if (base === null || base.priceRange === null) return base
    const half =
      Math.max(
        upper - lower,
        center - base.priceRange.minValue,
        base.priceRange.maxValue - center,
      ) || 1
    return { ...base, priceRange: { minValue: center - half, maxValue: center + half } }
  }
}
