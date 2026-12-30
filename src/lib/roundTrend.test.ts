import assert from 'node:assert/strict'
import test from 'node:test'
import { addRoundTrendPoint, placeRoundTrend } from './roundTrend.ts'

test('a step keeps its first price', () => {
  const first = addRoundTrendPoint([], 40, 1203)
  assert.deepEqual(first, [{ time: 1200, value: 40 }])
  assert.equal(addRoundTrendPoint(first, 45, 1209.9), first)
  assert.deepEqual(addRoundTrendPoint(first, 45, 1210), [...first, { time: 1210, value: 45 }])
})

const place = (...values: number[]) =>
  placeRoundTrend(values.map((value, i) => ({ time: i * 10, value })), 56, 26).map(({ x, y }) => [x, y])

test('the line fills the width, and the height once the price moved enough', () => {
  assert.deepEqual(place(20, 40, 60), [[3, 23], [28, 13], [53, 3]])
  assert.deepEqual(place(50, 50), [[3, 13], [53, 13]])
  assert.deepEqual(place(48, 52), [[3, 15], [53, 11]])
})

test('one point is no line', () => {
  assert.deepEqual(place(), [])
  assert.deepEqual(place(50), [])
})
