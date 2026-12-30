import assert from 'node:assert/strict'
import test from 'node:test'
import { candleXAt } from './binaryChartPaint.ts'

/** One pixel per second, 0 at the left edge. */
const layout = {
  w: 400,
  pad: { top: 0, right: 60, bottom: 20, left: 0 },
  toX: (time: number) => time,
}

test('the candle stands on the end line, and is gone while that is out of view', () => {
  assert.equal(candleXAt(layout, { roundEnd: 300, isCandlePinned: false }), 300)
  assert.equal(candleXAt(layout, { roundEnd: 341, isCandlePinned: false }), null)
})

test('a pinned candle keeps its place before the price axis', () => {
  const places = [900, 341, 300].map((roundEnd) =>
    candleXAt(layout, { roundEnd, isCandlePinned: true }),
  )
  assert.equal(new Set(places).size, 1)
  // A tenth of the 340 pixels is free right of it.
  assert.equal(places[0], 340 - 34 - 17)
})
