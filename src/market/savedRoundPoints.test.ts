import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { FEED_SECONDS } from '../lib/binaryRound.ts'
import { loadRoundPoints, saveRoundPoints } from './savedRoundPoints.ts'

const KEY = 'points'
const NOW = 1_798_608_900
let stored: Map<string, string>

beforeEach(() => {
  stored = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    },
  })
})

test('saved prices come back', () => {
  const points = [{ time: NOW - 60, value: 48_600 }, { time: NOW - 1.5, value: 48_610.5 }]
  saveRoundPoints(KEY, points)
  assert.deepEqual(loadRoundPoints(KEY, NOW), points)
})

test('prices the chart no longer shows, and times ahead of the clock, are left out', () => {
  saveRoundPoints(KEY, [
    { time: NOW - FEED_SECONDS - 1, value: 1 },
    { time: NOW - 10, value: 2 },
    { time: NOW + 5, value: 3 },
  ])
  assert.deepEqual(loadRoundPoints(KEY, NOW), [{ time: NOW - 10, value: 2 }])
})

test('nothing saved and damaged values give no prices', () => {
  assert.deepEqual(loadRoundPoints(KEY, NOW), [])
  for (const value of ['{', 'null', '{}', '[null,1,[],["x",1],[1,null]]', `[[${NOW - 1},-5]]`]) {
    stored.set(KEY, value)
    assert.deepEqual(loadRoundPoints(KEY, NOW), [])
  }
})
