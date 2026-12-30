import assert from 'node:assert/strict'
import test from 'node:test'
import { bookLaneRows, largestWalls, laneRows, laneStep, laneStrength, wallStrength } from './binaryLevelLanes.ts'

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

test('the order book is moved to the price of the chart, and its largest walls are named', () => {
  const book = new Map([
    [100, { bid: 200_000, ask: 0 }],
    [101, { bid: 300_000, ask: 0 }],
    [102, { bid: 0, ask: 150_000 }],
    [104, { bid: 0, ask: 900_000 }],
    [200, { bid: 0, ask: 5_000_000 }],
  ])
  const rows = bookLaneRows(book, { low: 900, high: 1100, step: 20, offset: -5 })
  assert.deepEqual(rows, [
    { low: 995, high: 1015, above: 0, below: 500_000 },
    { low: 1015, high: 1035, above: 150_000, below: 0 },
    { low: 1035, high: 1055, above: 900_000, below: 0 },
  ])
  const walls = largestWalls(rows, 1000, { low: 900, high: 1100 })
  assert.equal(walls.above?.price, 1045)
  assert.equal(walls.above?.usd, 900_000)
  assert.equal(walls.below?.usd, 500_000)
  assert.equal(largestWalls(rows, 1000, { low: 900, high: 1040 }).above?.usd, 150_000)
})

test('in the order book half of the largest wall is still faint', () => {
  const strength = wallStrength([{ low: 0, high: 10, above: 2_000_000, below: 1_000_000 }])
  assert.ok(Math.abs(strength(2_000_000) - 0.88) < 1e-9)
  assert.ok(strength(1_000_000) < 0.3)
  assert.equal(strength(9_000), 0)
  assert.equal(wallStrength([])(9_000), 0)
})

test('one huge wall leaves the other walls of the order book bright', () => {
  const rows = Array.from({ length: 100 }, (_, index) => ({
    low: index, high: index + 1, above: index < 10 ? 1_000_000 : 100_000, below: 0,
  }))
  rows[99].above = 50_000_000
  const strength = wallStrength(rows)
  assert.ok(Math.abs(strength(50_000_000) - 0.88) < 1e-9)
  assert.ok(Math.abs(strength(1_000_000) - 0.88) < 1e-9)
  assert.ok(strength(100_000) < 0.06)
})
