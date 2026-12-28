import assert from 'node:assert/strict'
import test from 'node:test'
import { appendTrendPoint, KPI_TREND_SECONDS, mergeTrendHistory } from './kpiTrend.ts'

const at = (time: number) => ({ time, value: time })

test('ticks closer than the gap keep the same array', () => {
  const points = [at(100)]
  assert.equal(appendTrendPoint(points, at(104)), points)
  assert.deepEqual(appendTrendPoint(points, at(105)), [at(100), at(105)])
})

test('points older than the window are dropped', () => {
  const now = KPI_TREND_SECONDS + 100
  assert.deepEqual(appendTrendPoint([at(99), at(100)], at(now)), [at(100), at(now)])
})

test('history replaces what it covers and keeps newer live points', () => {
  assert.deepEqual(mergeTrendHistory([at(60), at(120)], [at(90), at(125)]), [at(60), at(120), at(125)])
  const live = [at(1)]
  assert.equal(mergeTrendHistory([], live), live)
})
