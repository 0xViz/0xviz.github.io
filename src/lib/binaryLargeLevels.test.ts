import assert from 'node:assert/strict'
import test from 'node:test'
import { levelStrength, nearestLargeLevels } from './binaryLargeLevels.ts'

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

test('a label gets stronger with the size of its level and with the price near it', () => {
  assert.deepEqual(levelStrength(100_000, -2), { size: 0, nearness: 0 })
  assert.deepEqual(levelStrength(50_000_000, 0), { size: 1, nearness: 1 })
  assert.deepEqual(levelStrength(1_000_000, 1), { size: 0.5, nearness: 0.5 })
  assert.equal(levelStrength(1_000_000, -5).nearness, 0)
})
