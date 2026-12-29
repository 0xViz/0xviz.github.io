import assert from 'node:assert/strict'
import { it } from 'node:test'
import type { SeriesAttachedParameter, Time } from 'lightweight-charts'
import { LevelPaneLabelsPrimitive, type LevelPaneLabels } from './levelPaneLabelsSeriesPrimitive.ts'

it('names the pane and its levels from the current labels, without asking for a redraw', () => {
  let labels: LevelPaneLabels = {
    name: 'RSI 14',
    upper: { value: 70, text: '70' },
    lower: { value: 30, text: '30' },
    range: '30–70',
  }
  let redraws = 0
  const primitive = new LevelPaneLabelsPrimitive(
    () => labels,
    () => '#000',
  )
  const paint = (height = 100) => {
    const painted: [string, number, number][] = []
    const context = {
      strokeText: () => {},
      measureText: (text: string) => ({ width: text.length * 6 }),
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
    chart: { options: () => ({ layout: { textColor: '#999', fontFamily: 'Inter', fontSize: 10 } }) },
    series: { priceToCoordinate: (price: number) => 100 - price },
    requestUpdate: () => (redraws += 1),
  } as unknown as SeriesAttachedParameter<Time>)
  assert.deepEqual(paint(), [
    ['RSI 14', 4, 4],
    ['70', 196, 18],
    ['30', 196, 72],
  ])

  assert.deepEqual(paint(80), [['RSI 14 · 30–70', 4, 0]], 'a low pane keeps the numbers')

  labels = { ...labels, name: 'RSI 21', upper: { value: 80, text: '80' } }
  assert.deepEqual(
    paint().map(([text]) => text),
    ['RSI 21', '80', '30'],
  )
  labels = { ...labels, plate: '4H' }
  assert.deepEqual(paint()[1], ['80', 172, 8], 'left of the last-value plate')
  assert.equal(redraws, 0)
  primitive.detached()
  assert.deepEqual(paint(), [])
})
