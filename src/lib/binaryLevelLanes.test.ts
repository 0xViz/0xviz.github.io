import assert from 'node:assert/strict'
import test from 'node:test'
import { laneRows, laneStep, laneStrength } from './binaryLevelLanes.ts'

test('rows are ten dollars, and more where that would be too thin', () => {
  assert.equal(laneStep(1.3), 10)
  assert.equal(laneStep(0.2), 20)
  assert.equal(laneStep(0.07), 50)
  assert.equal(laneStep(0.02), 200)
})

test('orders are added up by price step, above and below the price', () => {
  const rows = laneRows(
    // The sign of an order does not count.
    [{ price: 101, size: 2 }, { price: 109, size: -1 }, { price: 104, size: 1 }, { price: 125, size: 1 }],
    105,
    10,
  )
  assert.deepEqual(rows, [
    { low: 100, high: 110, above: 109, below: 306 },
    { low: 120, high: 130, above: 125, below: 0 },
  ])
})

test('only large rows are bright', () => {
  const rows = [20_000, 50_000, 50_000, 60_000, 5_000_000].map((above, index) => ({
    low: index, high: index + 1, above, below: 0,
  }))
  const strength = laneStrength(rows)
  assert.equal(strength(9_000), 0)
  assert.ok(strength(20_000) > 0 && strength(50_000) < 0.15)
  assert.ok(Math.abs(strength(5_000_000) - 0.88) < 1e-9)
  assert.equal(laneStrength([])(1e6), 0)
})
