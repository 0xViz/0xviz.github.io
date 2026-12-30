import assert from 'node:assert/strict'
import test from 'node:test'
import { cumulativeLevels, nearestLargeLevels } from './binaryLargeLevels.ts'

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

test('the band adds up what is liquidated on the way, on one scale for both sides', () => {
  const { long, short } = cumulativeLevels(
    [
      { price: 9_999, size: 1 },
      { price: 9_905, size: 3 },
      { price: 10_095, size: -2 },
      // Beyond the band.
      { price: 9_000, size: 100 },
    ],
    10_000,
  )
  assert.ok(Math.abs(long[0] - 0.25) < 0.01)
  assert.equal(long.at(-1), 1)
  // On the way to a level it counts in part.
  assert.ok(short[0] < 0.01)
  assert.ok(short[19] > 0.1 && short[19] < 0.2)
  assert.ok(Math.abs(short.at(-1)! - 0.5) < 0.02)
  assert.ok(long.every((value, index) => index === 0 || value >= long[index - 1]))
})
