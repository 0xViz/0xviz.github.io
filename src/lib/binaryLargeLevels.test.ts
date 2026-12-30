import assert from 'node:assert/strict'
import test from 'node:test'
import { bandPart, nearestDistances, nearestLargeLevels } from './binaryLargeLevels.ts'

test('the nearest large level skips small ones, and adds up the positions at one price', () => {
  const positions = [
    { price: 99, size: 100 },
    { price: 98, size: 600 },
    { price: 98, size: 600 },
    { price: 97, size: 9000 },
    { price: 101, size: -200 },
    // A long is liquidated below the price only.
    { price: 101, size: 9000 },
  ]
  assert.deepEqual(nearestLargeLevels(positions, 100), [{ side: 'long', price: 98, usd: 117_600 }])
})

test('the same USD always has the same length and strength', () => {
  assert.equal(bandPart(10_000_000), 1)
  assert.equal(bandPart(5_000_000), 0.5)
  assert.equal(bandPart(500_000), 0.05)
  assert.equal(bandPart(50_000_000), 1)
})

test('the distance to the nearest large level ignores small ones and the sign of an order', () => {
  const book = [
    { price: 9_990, size: 1 },
    { price: 9_950, size: -20 },
    { price: 9_900, size: 50 },
    { price: 10_100, size: 20 },
  ]
  const { above, below } = nearestDistances(book, 10_000)
  assert.ok(Math.abs(above!.percent - 1) < 1e-9)
  assert.equal(above!.usd, 202_000)
  assert.ok(Math.abs(below!.percent + 0.5) < 1e-9)
  assert.equal(below!.usd, 199_000)
  assert.deepEqual(nearestDistances([], 10_000), { above: null, below: null })
})
