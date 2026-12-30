import assert from 'node:assert/strict'
import test from 'node:test'
import { nearestLargeLevels } from './binaryLargeLevels.ts'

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
