import assert from 'node:assert/strict'
import test from 'node:test'
import { binaryVolumeProfile, hasProfileMinutes, pocLabelTop, profileMinutes } from './binaryVolumeProfile.ts'

const START = 900 * 1000
const minute = (time: number, price: number, volume: number) => ({
  time, high: price + 1, low: price - 1, close: price, volume,
})

test('the profile counts the last candles, the one of the round included', () => {
  const minutes = [
    // One minute before the first of two candles.
    minute(START - 960, 900, 1000),
    minute(START - 900, 1000, 5),
    minute(START - 60, 1100, 2),
    minute(START + 60, 1000, 4),
  ]
  const profile = binaryVolumeProfile(minutes, START, 2)
  assert.equal(profile.candleCount, 3)
  assert.ok(Math.abs(profile.totalVolume - 11) < 1e-6)
  assert.ok(Math.abs(profile.pocPrice! - 1000) <= 1)
  assert.equal(binaryVolumeProfile(minutes, START, 1).candleCount, 1)
})

test('without candles there is no point of control', () => {
  assert.equal(binaryVolumeProfile([], START, 16).pocPrice, null)
  assert.equal(profileMinutes(16), 240)
})

test('the profile waits for its candles', () => {
  const from = (time: number) => [minute(time, 1000, 1)]
  assert.equal(hasProfileMinutes([], START, 1), false)
  assert.equal(hasProfileMinutes(from(START), START, 1), true)
  assert.equal(hasProfileMinutes(from(START), START, 16), false)
  assert.equal(hasProfileMinutes(from(START - 15 * 900), START, 16), true)
})

test('the text at the point of control is above its line, except at the top edge', () => {
  assert.equal(pocLabelTop(100, 12, 10), 83)
  assert.equal(pocLabelTop(10, 12, 10), 13)
})
