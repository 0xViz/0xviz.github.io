import assert from 'node:assert/strict'
import { it } from 'node:test'
import type { SeriesAttachedParameter, Time } from 'lightweight-charts'
import { RsiPaneLabelsPrimitive } from './rsiPaneLabelsSeriesPrimitive.ts'

it('names the pane and its thresholds from the current settings, without asking for a redraw', () => {
  let settings = { period: 14, overbought: 70, oversold: 30, thresholdGlow: true }
  let redraws = 0
  const primitive = new RsiPaneLabelsPrimitive(
    () => settings,
    () => '#000',
  )
  const paint = (height = 100) => {
    const painted: [string, number, number][] = []
    const context = {
      strokeText: () => {},
      fillText: (text: string, x: number, y: number) => painted.push([text, x, y]),
    }
    const target = {
      useMediaCoordinateSpace: (draw: (scope: unknown) => void) =>
        draw({ context, mediaSize: { width: 200, height } }),
    }
    for (const view of primitive.paneViews()) view.renderer()?.draw(target as never)
    return painted
  }

  assert.deepEqual(paint(), [], 'nothing before it is attached')
  primitive.attached({
    chart: { options: () => ({ layout: { textColor: '#999', fontFamily: 'Inter' } }) },
    series: { priceToCoordinate: (price: number) => 100 - price },
    requestUpdate: () => (redraws += 1),
  } as unknown as SeriesAttachedParameter<Time>)
  assert.deepEqual(paint(), [
    ['RSI 14', 4, 4],
    ['70', 196, 18],
    ['30', 196, 72],
  ])

  assert.deepEqual(paint(80), [['RSI 14 · 30–70', 4, 0]], 'a low pane keeps the numbers')

  settings = { ...settings, period: 21, overbought: 80 }
  assert.deepEqual(
    paint().map(([text]) => text),
    ['RSI 21', '80', '30'],
  )
  assert.equal(redraws, 0)
  primitive.detached()
  assert.deepEqual(paint(), [])
})
