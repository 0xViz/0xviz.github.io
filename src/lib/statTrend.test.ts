import assert from 'node:assert/strict'
import test from 'node:test'
import { appendTrendPoint, STAT_TREND_SECONDS, mergeTrendHistory } from './statTrend.ts'

const at = (time: number) => ({ time, value: time })

test('ticks closer than the gap keep the same array', () => {
  const points = [at(100)]
  assert.equal(appendTrendPoint(points, at(114)), points)
  assert.deepEqual(appendTrendPoint(points, at(115)), [at(100), at(115)])
})

test('points older than the window are dropped', () => {
  const now = STAT_TREND_SECONDS + 100
  assert.deepEqual(appendTrendPoint([at(99), at(100)], at(now)), [at(100), at(now)])
})

test('history replaces what it covers and keeps newer live points', () => {
  assert.deepEqual(mergeTrendHistory([at(60), at(120)], [at(90), at(125)]), [at(60), at(120), at(125)])
  const live = [at(1)]
  assert.equal(mergeTrendHistory([], live), live)
})
