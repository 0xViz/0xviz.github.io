import type { ISeriesApi, LineSeriesPartialOptions } from 'lightweight-charts'
import type { ChartSeriesBundle } from './applyChartLiveCandle.ts'
import {
  MARKET_INDICATOR_IDS,
  marketIndicatorSupportsBandFill,
  type MarketIndicatorId,
} from './indicators.ts'
import { readMarketIndicatorSeriesColors } from './marketIndicatorSeriesColors.ts'
import { lineChartStrokeStyleToChartLineStyle } from './lineChartStroke.ts'
import type { MarketIndicatorPresentation } from '../marketIndicatorPresentationStorage.ts'
import { loadWidgetMarketIndicatorPresentation } from '../marketIndicatorPresentationStorage.ts'
import { marketStyleColorWithOpacity } from './marketStylePalette.ts'
import { oscillatorLineWidth } from './oscillatorLineLook.ts'
import { applyRsiThresholdLook } from './rsiChartPane.ts'
import { rsiNeutralBandLineColor } from './rsiLineColors.ts'
import { resolveSessionVwapBandFillStyle } from './sessionVwapBandFillStyle.ts'
import { VWAP_CHART_SERIES_KEYS } from './vwapChartLineStyles.ts'
import type { SessionVwapLineSeriesBundle } from './sessionVwapChartSeries.ts'
import type { VwapChartSeriesKey } from './vwapChartLineStyles.ts'
import { withThemeDefaults } from './themeDefaultColors.ts'

export function marketIndicatorPresentationLineOptions(
  presentation: MarketIndicatorPresentation,
): LineSeriesPartialOptions {
  const options: LineSeriesPartialOptions = {}
  if (presentation.color) {
    options.color = marketStyleColorWithOpacity(
      presentation.color,
      presentation.opacity ?? 100,
    )
  }
  if (presentation.lineWidth !== undefined) {
    options.lineWidth = presentation.lineWidth
  }
  if (presentation.lineStyle !== undefined) {
    options.lineStyle = lineChartStrokeStyleToChartLineStyle(presentation.lineStyle)
  }
  return options
}

export function resolveMarketIndicatorSeriesColor(
  bundle: ChartSeriesBundle,
  indicatorId: MarketIndicatorId,
): string | undefined {
  const colors = readMarketIndicatorSeriesColors(bundle, indicatorId)
  return colors[0]
}

function hasLinePresentationOverrides(presentation: MarketIndicatorPresentation): boolean {
  return (
    presentation.color !== undefined ||
    presentation.opacity !== undefined ||
    presentation.lineWidth !== undefined ||
    presentation.lineStyle !== undefined
  )
}

/**
 * Background fill for the time-based VWAP band primitive. Fill fields are
 * independent from line fields, so this also restores the palette default when
 * a stored presentation carries no fill overrides.
 */
function applySessionVwapBandFillPresentation(
  bundle: ChartSeriesBundle,
  indicatorId: MarketIndicatorId,
  presentation: MarketIndicatorPresentation,
): void {
  if (!marketIndicatorSupportsBandFill(indicatorId)) return
  const fillStyle = resolveSessionVwapBandFillStyle(presentation)
  switch (indicatorId) {
    case 'daily-vwap':
      bundle.dailyVwap.band.setFillStyle(fillStyle)
      return
    case 'weekly-vwap':
      bundle.weeklyVwap.band.setFillStyle(fillStyle)
      return
    case 'monthly-vwap':
      bundle.monthlyVwap.band.setFillStyle(fillStyle)
      return
    case 'quarterly-vwap':
      bundle.quarterlyVwap.band.setFillStyle(fillStyle)
      return
    case 'yearly-vwap':
      bundle.yearlyVwap.band.setFillStyle(fillStyle)
      return
    default:
      return
  }
}

/** Minimal line-series surface used to apply presentation options. */
type PresentationLineSeries = {
  applyOptions: (options: LineSeriesPartialOptions) => void
  options?: () => LineSeriesPartialOptions
}

function readSeriesColor(series: PresentationLineSeries): string | undefined {
  const options = typeof series.options === 'function' ? series.options() : undefined
  const color = options?.color
  return typeof color === 'string' ? color : undefined
}

/** Looks from before the first presentation, for a theme that has none of its own. */
const defaultLineLooks = new WeakMap<object, LineSeriesPartialOptions>()
const defaultRsiLines = new WeakMap<object, { color: string; opacityPercent: number }>()

function rememberDefaultLook(series: PresentationLineSeries): void {
  if (defaultLineLooks.has(series) || typeof series.options !== 'function') return
  const { color, lineWidth, lineStyle } = series.options()
  if (color) defaultLineLooks.set(series, { color, lineWidth, lineStyle })
}

/**
 * Presentation options for one series. Without an explicit presentation color,
 * an opacity-only change keeps each series' own color and folds the opacity in.
 */
function presentationOptionsForSeries(
  series: PresentationLineSeries,
  presentation: MarketIndicatorPresentation,
): LineSeriesPartialOptions {
  rememberDefaultLook(series)
  const options = marketIndicatorPresentationLineOptions(presentation)
  if (presentation.opacity !== undefined && presentation.color === undefined) {
    const baseColor = readSeriesColor(series)
    if (baseColor) {
      options.color = marketStyleColorWithOpacity(baseColor, presentation.opacity)
    }
  }
  return options
}

function applyPresentationToOrderedLineSeries(
  ordered: readonly PresentationLineSeries[],
  presentation: MarketIndicatorPresentation,
): void {
  for (const series of ordered) {
    series.applyOptions(presentationOptionsForSeries(series, presentation))
  }
}

/**
 * Time-based VWAP only: applies one style per rendered line (center VWAP,
 * previous-session upper/lower band). A stored per-series field wins; otherwise
 * the flat record remains the fallback for that field, so pre-#192 settings
 * still style all three lines exactly as before.
 */
function applySessionVwapSeriesPresentation(
  lineBundle: SessionVwapLineSeriesBundle<VwapChartSeriesKey>,
  presentation: MarketIndicatorPresentation,
): void {
  const hasSeriesOverrides =
    presentation.series !== undefined && Object.keys(presentation.series).length > 0
  if (!hasLinePresentationOverrides(presentation) && !hasSeriesOverrides) return
  for (const key of VWAP_CHART_SERIES_KEYS) {
    const series = lineBundle.byKey[key]
    if (!series) continue
    const seriesStyle = presentation.series?.[key]
    const resolved: MarketIndicatorPresentation = {
      color: seriesStyle?.color ?? presentation.color,
      opacity: seriesStyle?.opacity ?? presentation.opacity,
      lineWidth: seriesStyle?.lineWidth ?? presentation.lineWidth,
      lineStyle: seriesStyle?.lineStyle ?? presentation.lineStyle,
    }
    if (
      resolved.color === undefined &&
      resolved.opacity === undefined &&
      resolved.lineWidth === undefined &&
      resolved.lineStyle === undefined
    ) {
      continue
    }
    series.applyOptions(presentationOptionsForSeries(series, resolved))
  }
}

export function applyMarketIndicatorPresentationToBundle(
  bundle: ChartSeriesBundle,
  indicatorId: MarketIndicatorId,
  presentation: MarketIndicatorPresentation,
): void {
  applySessionVwapBandFillPresentation(bundle, indicatorId, presentation)

  switch (indicatorId) {
    case 'daily-vwap':
      applySessionVwapSeriesPresentation(bundle.dailyVwap, presentation)
      return
    case 'weekly-vwap':
      applySessionVwapSeriesPresentation(bundle.weeklyVwap, presentation)
      return
    case 'monthly-vwap':
      applySessionVwapSeriesPresentation(bundle.monthlyVwap, presentation)
      return
    case 'quarterly-vwap':
      applySessionVwapSeriesPresentation(bundle.quarterlyVwap, presentation)
      return
    case 'yearly-vwap':
      applySessionVwapSeriesPresentation(bundle.yearlyVwap, presentation)
      return
    default:
      break
  }

  if (!hasLinePresentationOverrides(presentation)) return

  switch (indicatorId) {
    case 'triple-ema':
      applyPresentationToOrderedLineSeries(bundle.emas, presentation)
      return
    case 'dual-ema':
      applyPresentationToOrderedLineSeries([bundle.ema100, bundle.ema200], presentation)
      return
    case 'rolling-vwap':
      // Rolling VWAP presentation is owned by per-instance settings
      // (`0xdeck-widget-rolling-vwap-instances`). The legacy global entry is
      // migrated into those settings and must never influence rendering.
      return
    case 'rolling-vwap-distance':
      // The pane's own Rolling VWAP window, both levels, the threshold glow and
      // the distance-line style live in their own record
      // (`0xdeck-widget-rolling-vwap-distance-settings`), never in the shared
      // indicator presentation map.
      return
    case 'rsi': {
      if (bundle.rsi) {
        // The presentation Color/Opacity controls the RSI line inside the
        // neutral band only; out-of-band points carry their fixed semantic
        // colors. The series base color is the effective presentation color
        // folded with the fixed band fade, so in-band points (which omit a
        // per-point color) follow a presentation change without re-sending
        // their history.
        rememberDefaultLook(bundle.rsi.series)
        if (!defaultRsiLines.has(bundle.rsi)) {
          defaultRsiLines.set(bundle.rsi, {
            color: bundle.rsi.lineColor,
            opacityPercent: bundle.rsi.lineOpacityPercent,
          })
        }
        if (presentation.color !== undefined) bundle.rsi.lineColor = presentation.color
        if (presentation.opacity !== undefined) {
          bundle.rsi.lineOpacityPercent = presentation.opacity
        }
        const options: LineSeriesPartialOptions = {
          color: rsiNeutralBandLineColor(
            bundle.rsi.lineColor,
            bundle.rsi.lineOpacityPercent,
            bundle.rsi.renderContext,
          ),
        }
        if (presentation.color !== undefined || presentation.lineWidth !== undefined) {
          options.lineWidth = oscillatorLineWidth(
            bundle.rsi.lineColor,
            presentation.lineWidth ?? 1,
          )
        }
        if (presentation.lineStyle !== undefined) {
          options.lineStyle = lineChartStrokeStyleToChartLineStyle(presentation.lineStyle)
        }
        bundle.rsi.series.applyOptions(options)
        applyRsiThresholdLook(bundle.rsi)
      }
      return
    }
    case 'aggregated-liquidations':
      // The liquidation pane owns fixed long/short colors, not line styles.
      return
    case 'liquidation-event-marks':
      // Fixed semantic side colours and notional-encoded geometry: never styled.
      return
    case 'liquidation-levels':
    case 'stop-loss-levels':
    case 'take-profit-levels':
      // The profiles' bar colors live in their own settings records; a stored
      // line presentation entry must never restyle them.
      return
    default: {
      const unreachable: never = indicatorId
      return unreachable
    }
  }
}

function styledLineSeries(
  bundle: ChartSeriesBundle,
  indicatorId: MarketIndicatorId,
): readonly ISeriesApi<'Line'>[] {
  const sessionSeries = (lines: SessionVwapLineSeriesBundle<VwapChartSeriesKey>) =>
    VWAP_CHART_SERIES_KEYS.map((key) => lines.byKey[key])
  switch (indicatorId) {
    case 'triple-ema':
      return bundle.emas
    case 'dual-ema':
      return [bundle.ema100, bundle.ema200]
    case 'daily-vwap':
      return sessionSeries(bundle.dailyVwap)
    case 'weekly-vwap':
      return sessionSeries(bundle.weeklyVwap)
    case 'monthly-vwap':
      return sessionSeries(bundle.monthlyVwap)
    case 'quarterly-vwap':
      return sessionSeries(bundle.quarterlyVwap)
    case 'yearly-vwap':
      return sessionSeries(bundle.yearlyVwap)
    case 'rsi':
      return bundle.rsi ? [bundle.rsi.series] : []
    default:
      return []
  }
}

/**
 * Remember how an indicator looks now. A presentation without an override leaves
 * the series alone, so applying the old one again could not undo a preview.
 */
export function captureMarketIndicatorStyles(
  bundle: ChartSeriesBundle,
  indicatorId: MarketIndicatorId,
  savedPresentation: MarketIndicatorPresentation,
): () => void {
  const lines = styledLineSeries(bundle, indicatorId).map((series) => {
    const { color, lineWidth, lineStyle } = series.options()
    return { series, options: { color, lineWidth, lineStyle } }
  })
  const rsi = indicatorId === 'rsi' ? bundle.rsi : null
  const rsiLine = rsi && { color: rsi.lineColor, opacityPercent: rsi.lineOpacityPercent }
  return () => {
    for (const { series, options } of lines) series.applyOptions(options)
    if (rsi && rsiLine) {
      rsi.lineColor = rsiLine.color
      rsi.lineOpacityPercent = rsiLine.opacityPercent
      applyRsiThresholdLook(rsi)
    }
    applySessionVwapBandFillPresentation(bundle, indicatorId, savedPresentation)
  }
}

/**
 * Repaint every indicator in the look of a newly chosen theme. A presentation without an override
 * leaves the series alone, so the look of the previous theme is taken off first and the default
 * color of the new one is put on.
 */
export function applyThemeIndicatorColors(panelId: string, bundle: ChartSeriesBundle): void {
  for (const indicatorId of MARKET_INDICATOR_IDS) {
    for (const series of styledLineSeries(bundle, indicatorId)) {
      const { color, ...look } = defaultLineLooks.get(series) ?? { color: series.options().color }
      series.applyOptions({ ...look, color: withThemeDefaults(color) })
    }
  }
  if (bundle.rsi) {
    const rsiLine = defaultRsiLines.get(bundle.rsi)
    bundle.rsi.lineColor = withThemeDefaults(rsiLine?.color ?? bundle.rsi.lineColor)
    bundle.rsi.lineOpacityPercent = rsiLine?.opacityPercent ?? bundle.rsi.lineOpacityPercent
    bundle.rsi.series.applyOptions({
      color: rsiNeutralBandLineColor(
        bundle.rsi.lineColor,
        bundle.rsi.lineOpacityPercent,
        bundle.rsi.renderContext,
      ),
    })
    applyRsiThresholdLook(bundle.rsi)
  }
  syncWidgetMarketIndicatorPresentations(panelId, bundle)
}

export function syncWidgetMarketIndicatorPresentations(
  panelId: string,
  bundle: ChartSeriesBundle,
): void {
  for (const indicatorId of MARKET_INDICATOR_IDS) {
    // Skip Rolling VWAP: instances own its presentation, so a stale legacy entry
    // must not override the per-instance settings applied by the chart panel.
    if (indicatorId === 'rolling-vwap') continue
    const presentation = loadWidgetMarketIndicatorPresentation(panelId, indicatorId)
    applyMarketIndicatorPresentationToBundle(bundle, indicatorId, presentation)
  }
}
