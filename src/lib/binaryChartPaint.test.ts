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

const badge = { width: 50, height: 16, hang: 14 }
const chart = { right: 263, top: 10, bottom: 190 }
const candle = { top: 60, bottom: 90 }

test('the badge stands beside the live candle where there is room', () => {
  const at = (y: number) =>
    liveCandleBadgePlace({ x: 190, y, isBelow: true }, candle, badge, chart, () => [])
  assert.deepEqual(at(80), { x: 207, y: 72, side: 'right' })
  // It never leaves the chart.
  assert.equal(at(188).y, 160)
})

test('without room beside it the badge stands below or above the candle, where it is free', () => {
  type Spans = { top: number; bottom: number }[]
  const at = (y: number, taken: Spans, previous?: 'above' | 'below') =>
    liveCandleBadgePlace({ x: 230, y, isBelow: true }, candle, badge, chart, () => taken, previous)
  // Closer to the dot, in the middle of the candle.
  assert.deepEqual(at(85, []), { x: 205, y: 96, side: 'below' })
  assert.deepEqual(at(65, []), { x: 205, y: 24, side: 'above' })
  // A past candle is below: above it, or past it where that has no room.
  assert.equal(at(85, [{ top: 80, bottom: 140 }]).side, 'above')
  assert.deepEqual(at(85, [{ top: 40, bottom: 140 }]), { x: 205, y: 146, side: 'below' })
  // It does not jump for a few pixels.
  assert.equal(at(72, [], 'below').side, 'below')
  assert.equal(at(72, [], 'above').side, 'above')
  // The lanes are never covered.
  const { x } = liveCandleBadgePlace({ x: 246, y: 80, isBelow: true }, candle, badge, chart, () => [])
  assert.equal(x, 213)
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
