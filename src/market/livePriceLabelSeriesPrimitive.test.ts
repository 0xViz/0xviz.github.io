import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { btcPerpetualCandleSeriesCreateOptions } from './btcPerpetualCandleSeriesOptions.ts'
import { DEFAULT_CANDLE_COLORS } from './candleColors.ts'
import { LivePriceLabelPrimitive } from './livePriceLabelSeriesPrimitive.ts'

function setup({ y = 120 as number | null, color = 'rgba(250, 250, 250, 0.25)' } = {}) {
  const state = { live: 48_000.4 as number | null, y, color }
  const series = {
    // The library answers `false` with the last visible candle: that must not be asked.
    lastValueData: (globalLast: boolean) => {
      assert.equal(globalLast, true)
      return state.live === null ? { noData: true } : { noData: false, price: state.live }
    },
    priceToCoordinate: () => state.y,
    priceFormatter: () => ({ format: (price: number) => String(Math.round(price)) }),
    options: () => ({ priceLineColor: state.color }),
    getPane: () => ({ getHeight: () => 400 }),
  }
  const primitive = new LivePriceLabelPrimitive(series as never)
  return { state, primitive, view: primitive.priceAxisViews()[0] }
}

describe('live price label', () => {
  it('replaces the label of the library', () => {
    const options = btcPerpetualCandleSeriesCreateOptions(DEFAULT_CANDLE_COLORS, '#E6E6E6')
    assert.equal(options.lastValueVisible, false)
  })

  it('shows the newest close and follows it', () => {
    const { state, view } = setup()
    assert.equal(view.text(), '48000')
    assert.equal(view.coordinate(), 120)
    state.live = 48_100
    assert.equal(view.text(), '48100')
  })

  it('waits at the edge of the axis when the price is outside the visible range', () => {
    const { state, view } = setup({ y: -900 })
    assert.equal(view.coordinate(), 11)
    state.y = 2_000
    assert.equal(view.coordinate(), 389)
    assert.equal(view.visible?.(), true)
  })

  it('is hidden without candles or without a price scale', () => {
    const { state, view } = setup()
    state.live = null
    assert.equal(view.visible?.(), false)
    assert.equal(view.text(), '')
    assert.equal(setup({ y: null }).view.visible?.(), false)
  })

  it('takes the opaque price line color with readable text, also after a theme change', () => {
    const { state, view } = setup()
    assert.equal(view.backColor(), 'rgba(250, 250, 250, 1)')
    assert.equal(view.textColor(), '#000000')
    state.color = 'rgba(47, 36, 28, 0.25)'
    assert.equal(view.backColor(), 'rgba(47, 36, 28, 1)')
    assert.equal(view.textColor(), '#ffffff')
  })

  it('keeps one view list, which the library caches', () => {
    const { primitive } = setup()
    assert.equal(primitive.priceAxisViews(), primitive.priceAxisViews())
  })
})
