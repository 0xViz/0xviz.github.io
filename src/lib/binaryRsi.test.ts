import assert from 'node:assert/strict'
import test from 'node:test'
import { computeWilderRsi } from '../market/rsi.ts'
import { liveRsi } from './binaryRsi.ts'

const closes = Array.from({ length: 40 }, (_, i) => 100 + 5 * Math.sin(i) + (i % 3))
const minutes = closes.map((close, i) => ({ time: i * 60, close }))

test('at the end of every minute it is the RSI of the BTC Perpetual chart', () => {
  const expected = computeWilderRsi(minutes as never, 7).slice(1)
  const actual = liveRsi(minutes, minutes.map(({ time, close }) => ({ time: time + 60, value: close })), 7)
  assert.equal(actual.length, expected.length)
  actual.forEach(({ time, value }, i) => {
    assert.equal(time, expected[i].time + 60)
    assert.ok(Math.abs(value - expected[i].value) < 1e-9)
  })
})

test('inside a minute it follows the price, one value per five seconds', () => {
  const start = 39 * 60
  const prices = [1, 2, 4, 6, 9, 11].map((second) => ({ time: start + second, value: closes[38] + second }))
  const values = liveRsi(minutes, prices, 7)
  assert.deepEqual(values.map(({ time }) => time - start), [4, 9, 11])
  assert.ok(values[0].value < values[1].value && values[1].value < values[2].value)
})

test('a flat market is neutral, and without enough minutes there is nothing', () => {
  const flat = minutes.map(({ time }) => ({ time, close: 100 }))
  assert.equal(liveRsi(flat, [{ time: 2390, value: 100 }], 7)[0].value, 50)
  assert.deepEqual(liveRsi(minutes.slice(0, 7), [{ time: 400, value: 1 }], 7), [])
})
