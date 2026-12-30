import assert from 'node:assert/strict'
import test from 'node:test'
import { cumulativeLevels, nearestDistances, nearestLargeLevels } from './binaryLargeLevels.ts'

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

test('the bands add up what the price meets on the way, all on one scale', () => {
  const [{ above, below }, other] = cumulativeLevels(
    [
      [
        { price: 9_999, size: 1 },
        { price: 9_905, size: 3 },
        { price: 10_095, size: -2 },
        // Beyond the band.
        { price: 9_000, size: 100 },
      ],
      [{ price: 10_001, size: 1 }],
    ],
    10_000,
  )
  assert.ok(Math.abs(below[0] - 0.25) < 0.01)
  assert.equal(below.at(-1), 1)
  // On the way to a level it counts in part.
  assert.ok(above[0] < 0.01)
  assert.ok(above[19] > 0.1 && above[19] < 0.2)
  assert.ok(Math.abs(above.at(-1)! - 0.5) < 0.02)
  assert.ok(below.every((value, index) => index === 0 || value >= below[index - 1]))
  assert.ok(Math.abs(other.above.at(-1)! - 0.25) < 0.01)
  assert.equal(other.below.at(-1), 0)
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
