import type { IChartApi } from 'lightweight-charts'
import { createPanelSettingStore } from '../lib/panelSettingStore.ts'
import { resolveChartPaneRolePane, type ChartPaneRole } from './chartPaneRoles.ts'
import { candlePaneStretchFactor } from './chartPaneSizing.ts'

export const CHART_PANE_HEIGHTS_STORAGE_KEY = '0xdeck-widget-market-pane-heights'

const ROLES: readonly ChartPaneRole[] = [
  'rsi',
  'rolling-vwap-distance',
  'aggregated-liquidations',
]

/**
 * Height of each indicator pane relative to the candle pane. Empty until the user drags a
 * pane border. A ratio keeps the arrangement whatever the chart's size is and whichever
 * other panes are open.
 */
export type ChartPaneHeights = Partial<Record<ChartPaneRole, number>>

export function sanitizeChartPaneHeights(value: unknown): ChartPaneHeights {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const heights: ChartPaneHeights = {}
  for (const role of ROLES) {
    const height = record[role]
    if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0) continue
    heights[role] = Math.min(20, Math.max(0.01, height))
  }
  return heights
}

export const chartPaneHeightsStore = createPanelSettingStore<ChartPaneHeights>({
  storageKey: CHART_PANE_HEIGHTS_STORAGE_KEY,
  sanitize: sanitizeChartPaneHeights,
})

export function savedChartPaneHeight(panelId: string, role: ChartPaneRole): number | null {
  return chartPaneHeightsStore.get(panelId)[role] ?? null
}

/** Current heights of the open indicator panes. */
export function readChartPaneHeights(chart: IChartApi): ChartPaneHeights {
  const candle = candlePaneStretchFactor(chart)
  const heights: ChartPaneHeights = {}
  for (const role of ROLES) {
    const pane = resolveChartPaneRolePane(chart, role)
    if (pane) heights[role] = pane.getStretchFactor() / candle
  }
  return heights
}

/**
 * Save the heights when a press in the chart ends with other heights than it began with,
 * i.e. after a pane border was dragged. The library has no event for that. A closed pane
 * keeps the height it had.
 */
export function bindChartPaneHeightPersistence(
  container: HTMLElement,
  getChart: () => IChartApi | null,
  panelId: string,
): () => void {
  let before: string | null = null
  const onStart = () => {
    const chart = getChart()
    before = chart && JSON.stringify(readChartPaneHeights(chart))
  }
  const onEnd = () => {
    const chart = getChart()
    if (!chart || before === null) return
    const heights = readChartPaneHeights(chart)
    if (JSON.stringify(heights) !== before) {
      chartPaneHeightsStore.set(panelId, { ...chartPaneHeightsStore.get(panelId), ...heights })
    }
    before = null
  }
  // The release can happen anywhere, so it is heard on the window.
  const options = { capture: true, passive: true }
  container.addEventListener('mousedown', onStart, options)
  container.addEventListener('touchstart', onStart, options)
  window.addEventListener('mouseup', onEnd, options)
  window.addEventListener('touchend', onEnd, options)
  return () => {
    container.removeEventListener('mousedown', onStart, options)
    container.removeEventListener('touchstart', onStart, options)
    window.removeEventListener('mouseup', onEnd, options)
    window.removeEventListener('touchend', onEnd, options)
  }
}
