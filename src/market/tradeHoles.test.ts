import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { loadTradeProgress, NO_PROGRESS, openHole, saveTradeProgress, withoutPast } from './tradeHoles.ts'

const stored = new Map<string, string>()
beforeEach(() => {
  stored.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    },
  })
})

test('a first visit misses everything, a reload only the time since the last trade', () => {
  assert.deepEqual(openHole(NO_PROGRESS, 100, 1500), [{ from: 100, to: 1500, beforeId: null }])
  assert.deepEqual(openHole({ lastTrade: 1498, holes: [] }, 100, 1500), [
    { from: 1498, to: 1500, beforeId: null },
  ])
})

test('what an earlier visit did not finish stays missing', () => {
  const older = { from: 100, to: 700, beforeId: 5000 }
  assert.deepEqual(openHole({ lastTrade: 1498, holes: [older] }, 200, 1500), [
    { from: 1498, to: 1500, beforeId: null },
    { from: 200, to: 700, beforeId: 5000 },
  ])
  // Never started: the new hole reaches back to its beginning.
  const unread = { from: 900, to: 1000, beforeId: null }
  assert.deepEqual(openHole({ lastTrade: 1498, holes: [unread] }, 100, 1500), [
    { from: 900, to: 1500, beforeId: null },
  ])
  assert.deepEqual(withoutPast([older], 700), [])
})

test('progress survives a reload, and a damaged one means that all is read again', () => {
  const progress = { lastTrade: 1498.5, holes: [{ from: 100, to: 700, beforeId: 5000 }] }
  saveTradeProgress('progress', progress)
  assert.deepEqual(loadTradeProgress('progress', 1500), progress)
  for (const value of ['{', 'null', '{"lastTrade":1498}', '{"lastTrade":1498,"holes":[{"from":1}]}', '{"lastTrade":9999,"holes":[]}']) {
    stored.set('progress', value)
    assert.deepEqual(loadTradeProgress('progress', 1500), NO_PROGRESS)
  }
})
