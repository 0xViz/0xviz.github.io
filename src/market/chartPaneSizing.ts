import type { AutoscaleInfoProvider, IChartApi, IPaneApi, Time } from 'lightweight-charts'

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

/**
 * Factor of a new RSI or Rolling VWAP distance pane: about a tenth of the plot
 * with all indicator panes open. A small chart gives it more, so it stays readable.
 */
export function oscillatorPaneStretchFactor(chart: IChartApi): number {
  return CANDLE_PANE_BASELINE_STRETCH_FACTOR * Math.max(0.13, 35 / plotHeight(chart))
}

/** Factor of a new Aggregated Liquidations pane: about 58px, less on a small chart. */
export function liquidationsPaneStretchFactor(chart: IChartApi): number {
  return CANDLE_PANE_BASELINE_STRETCH_FACTOR * Math.min(0.25, 77 / plotHeight(chart))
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

/** Keeps a remembered (dragged) share inside a sane, non-degenerate range. */
export const CHART_PANE_MIN_HEIGHT_SHARE = 0.05

export const CHART_PANE_MAX_HEIGHT_SHARE = 0.8

const FALLBACK_HEIGHT_SHARE = 0.1

function sanitizeChartPaneHeightShare(share: number): number {
  if (!Number.isFinite(share)) return FALLBACK_HEIGHT_SHARE
  return Math.min(CHART_PANE_MAX_HEIGHT_SHARE, Math.max(CHART_PANE_MIN_HEIGHT_SHARE, share))
}

/** Sum of the stretch factors of every pane currently on the chart. */
export function sumPaneStretchFactors(chart: IChartApi): number {
  return chart.panes().reduce((total, pane) => total + pane.getStretchFactor(), 0)
}

/** Stretch factor that gives one pane a remembered `share` of the plot height. */
export function computePaneStretchFactor(
  otherPaneStretchTotal: number,
  share: number,
): number {
  const safeShare = sanitizeChartPaneHeightShare(share)
  const otherTotal =
    Number.isFinite(otherPaneStretchTotal) && otherPaneStretchTotal > 0
      ? otherPaneStretchTotal
      : CANDLE_PANE_BASELINE_STRETCH_FACTOR
  return (otherTotal * safeShare) / (1 - safeShare)
}

/**
 * Share of the plot height a pane occupies right now, used to remember a user
 * drag across a remove/re-add cycle. `null` when the chart cannot report a
 * usable total (e.g. a single-pane chart before layout).
 */
export function paneHeightShare(
  chart: IChartApi,
  pane: IPaneApi<Time>,
): number | null {
  const total = sumPaneStretchFactors(chart)
  if (!(total > 0)) return null
  return pane.getStretchFactor() / total
}
