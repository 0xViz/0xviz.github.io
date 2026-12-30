import assert from 'node:assert/strict'
import test from 'node:test'
import type { LivelineLayout } from 'liveline'
import { crosshairAt, valueAt } from './binaryStripFrame.ts'

const NOW = 1_800_000_000
/** One pixel per second, the live price at 500. */
const layout = {
  w: 1000,
  h: 300,
  pad: { top: 0, right: 60, bottom: 20, left: 10 },
  toX: (time: number) => 500 + time - NOW,
  toY: (value: number) => value,
} as LivelineLayout

test('the pointer has a time on the chart before the live price only', () => {
  assert.deepEqual(crosshairAt(200, layout, NOW), { x: 200, time: NOW - 300, opacity: 1 })
  for (const x of [null, 5, 498, 600, 990]) assert.equal(crosshairAt(x, layout, NOW), null)
  const near = crosshairAt(460, layout, NOW)
  assert.ok(near && near.opacity > 0 && near.opacity < 1)
})

test('a line has a value between its points and after the last, not before the first', () => {
  const points = [{ time: 10, value: 1 }, { time: 20, value: 3 }]
  assert.equal(valueAt(points, 9), null)
  assert.equal(valueAt(points, 10), 1)
  assert.equal(valueAt(points, 15), 2)
  assert.equal(valueAt(points, 25), 3)
  assert.equal(valueAt([], 25), null)
})
