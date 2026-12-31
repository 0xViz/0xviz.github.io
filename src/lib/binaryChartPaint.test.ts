import assert from 'node:assert/strict'
import test from 'node:test'
import { candleXAt, liveCandleBadgePlace, takenByChart } from './binaryChartPaint.ts'

/** One pixel per second, 0 at the left edge. */
const layout = {
  w: 400,
  pad: { top: 0, right: 60, bottom: 20, left: 0 },
  toX: (time: number) => time,
}

test('the candle stands on the end line, and is gone while that is out of view', () => {
  assert.equal(candleXAt(layout, { roundEnd: 300, isCandleLive: false }), 300)
  assert.equal(candleXAt(layout, { roundEnd: 341, isCandleLive: false }), null)
})

test('a live candle stands at the present, wherever the round ends', () => {
  for (const roundEnd of [900, 341, 300]) {
    assert.equal(candleXAt(layout, { roundEnd, isCandleLive: true }, 210), 210)
  }
})

test('the badge always stands above the live candle, clear of the curve and the past candles', () => {
  type Spans = { top: number; bottom: number }[]
  const at = (x: number, right: number, taken: Spans = []) =>
    liveCandleBadgePlace(
      x, { top: 100, bottom: 140 }, { width: 50, height: 16, hang: 14 }, { right, top: 10 }, () => taken,
    )
  // In the middle of the candle, also with much room right of it.
  assert.deepEqual(at(230, 263), { x: 205, y: 42 })
  assert.deepEqual(at(230, 900), { x: 205, y: 42 })
  // The lanes are never covered.
  assert.deepEqual(at(246, 263), { x: 213, y: 42 })
  // Higher where something is in the way, one after the other.
  assert.equal(at(230, 263, [{ top: 50, bottom: 60 }, { top: 80, bottom: 200 }]).y, 14)
  // What is lower than the candle's top does not matter, and it never leaves the chart.
  assert.equal(at(230, 263, [{ top: 110, bottom: 200 }]).y, 42)
  assert.equal(at(230, 263, [{ top: 20, bottom: 200 }]).y, 10)
})

test('the curve and the past candles are in the way only where they are', () => {
  const layout = { toX: (time: number) => time, toY: (value: number) => 100 - value }
  const past = [
    { open: 10, high: 30, low: 5, close: 20 },
    { open: 10, high: 90, low: 0, close: 20 },
  ]
  const points = [{ time: 100, value: 80 }, { time: 185, value: 40 }, { time: 200, value: 50 }]
  assert.deepEqual(takenByChart(layout, 200, past, points, 180, 230), [
    { top: 70, bottom: 95 },
    { top: 20, bottom: 60 },
  ])
  assert.deepEqual(takenByChart(layout, 200, past, [], 190, 230), [])
})
