import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { IChartApi, ISeriesApi, SeriesType, Time } from 'lightweight-charts'
import { registerCandleChartSeries } from './candlePane.ts'
import { readChartPaneHeights, sanitizeChartPaneHeights } from './chartPaneHeights.ts'
import { registerChartPaneRoleSeries } from './chartPaneRoles.ts'

function seriesInPane(stretchFactor: number) {
  return {
    getPane: () => ({ getStretchFactor: () => stretchFactor }),
  } as unknown as ISeriesApi<SeriesType, Time>
}

describe('chart pane heights', () => {
  it('reads the open panes relative to the candle pane', () => {
    const chart = {} as IChartApi
    registerCandleChartSeries(chart, seriesInPane(1.6))
    registerChartPaneRoleSeries(chart, 'rsi', seriesInPane(0.4))
    registerChartPaneRoleSeries(chart, 'aggregated-liquidations', seriesInPane(0.8))
    assert.deepEqual(readChartPaneHeights(chart), { rsi: 0.25, 'aggregated-liquidations': 0.5 })
  })

  it('drops unusable values one by one', () => {
    assert.deepEqual(sanitizeChartPaneHeights(null), {})
    assert.deepEqual(
      sanitizeChartPaneHeights({
        rsi: 0.3,
        'rolling-vwap-distance': 0,
        'aggregated-liquidations': 'tall',
        other: 1,
      }),
      { rsi: 0.3 },
    )
  })
})
