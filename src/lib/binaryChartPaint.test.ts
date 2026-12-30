import assert from 'node:assert/strict'
import test from 'node:test'
import { candleXAt, pinnedDotBadgePlace } from './binaryChartPaint.ts'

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
  // Three bands of 27 pixels stand right of it, each with a gap of 3.
  assert.equal(places[0], 340 - 90 - 17)
})

test('the badge at the live dot never covers the pinned candle or leaves the chart', () => {
  const badge = { width: 50, height: 16, hang: 14 }
  const chart = { candleLeft: 263, top: 10, bottom: 150 }
  const at = (dot: { x: number; y: number; isBelow: boolean }) => pinnedDotBadgePlace(dot, badge, chart)
  assert.deepEqual(at({ x: 200, y: 80, isBelow: true }), { x: 209, y: 72, side: 'right' })
  // Left of the dot, away from the opening price.
  assert.deepEqual(at({ x: 216, y: 80, isBelow: true }), { x: 157, y: 89, side: 'none' })
  assert.deepEqual(at({ x: 216, y: 80, isBelow: false }), { x: 157, y: 41, side: 'none' })
  assert.deepEqual(at({ x: 200, y: 145, isBelow: true }), { x: 209, y: 120, side: 'none' })
  assert.equal(at({ x: 216, y: 12, isBelow: false }).y, 10)
})
