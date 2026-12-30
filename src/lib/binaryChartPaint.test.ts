import assert from 'node:assert/strict'
import test from 'node:test'
import { candleXAt, liveCandleBadgePlace } from './binaryChartPaint.ts'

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

test('the badge at the live dot never covers the live candle or leaves the chart', () => {
  const badge = { width: 50, height: 16, hang: 14 }
  const chart = { right: 263, top: 10, bottom: 150 }
  const at = (dot: { x: number; y: number; isBelow: boolean }) => liveCandleBadgePlace(dot, badge, chart)
  assert.deepEqual(at({ x: 190, y: 80, isBelow: true }), { x: 207, y: 72, side: 'right' })
  // Left of the dot, away from the opening price.
  assert.deepEqual(at({ x: 216, y: 80, isBelow: true }), { x: 149, y: 89, side: 'none' })
  assert.deepEqual(at({ x: 216, y: 80, isBelow: false }), { x: 149, y: 41, side: 'none' })
  assert.deepEqual(at({ x: 190, y: 145, isBelow: true }), { x: 207, y: 120, side: 'none' })
  assert.equal(at({ x: 216, y: 12, isBelow: false }).y, 10)
})
