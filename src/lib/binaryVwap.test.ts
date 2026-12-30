import assert from 'node:assert/strict'
import test from 'node:test'
import { computeRollingVwap } from '../market/rollingVwap.ts'
import { liveVwapDistance } from './binaryVwap.ts'

const minutes = Array.from({ length: 100 }, (_, i) => {
  const close = 100 + 5 * Math.sin(i / 4)
  return { time: i * 60, close, high: close + (i % 3), low: close - (i % 2), volume: 1 + (i % 7) }
})

test('at the end of every minute it is the Rolling VWAP Distance of the BTC Perpetual chart', () => {
  const centres = computeRollingVwap(minutes as never, 3_600_000)
  const ends = minutes.map(({ time, close }) => ({ time: time + 60, value: close }))
  const values = liveVwapDistance(minutes, ends, 3600)
  // The first 60 minutes only fill the window.
  assert.equal(values.length, 40)
  values.forEach(({ time, value }, i) => {
    const at = i + 60
    assert.equal(time, minutes[at].time + 60)
    assert.ok(Math.abs(value - (minutes[at].close / centres[at].vwap - 1) * 100) < 1e-9)
  })
})

test('inside a minute it follows the price', () => {
  const start = 99 * 60
  const prices = [4, 9, 14].map((second, i) => ({ time: start + second, value: 100 + i }))
  const values = liveVwapDistance(minutes, prices, 3600)
  assert.equal(values.length, 3)
  assert.ok(values[0].value < values[1].value && values[1].value < values[2].value)
})

test('without a whole window there is nothing', () => {
  assert.deepEqual(liveVwapDistance(minutes.slice(0, 60), [{ time: 3590, value: 100 }], 3600), [])
  assert.deepEqual(liveVwapDistance([], [{ time: 30, value: 100 }], 3600), [])
})
