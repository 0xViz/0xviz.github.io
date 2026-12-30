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

test('the text at the point of control keeps clear of the opening price', () => {
  const label = { left: 4, right: 48, height: 12 }
  const badge = { left: 0, right: 60, top: 20, bottom: 40 }
  assert.equal(pocLabelTop(100, label, 10, badge), 83)
  // Above its line it would touch the badge, below it not.
  assert.equal(pocLabelTop(50, label, 10, badge), 53)
  assert.equal(pocLabelTop(30, label, 10, badge), 42)
  // At the top edge.
  assert.equal(pocLabelTop(10, label, 10, null), 13)
  // A badge beside it is not in the way.
  assert.equal(pocLabelTop(50, label, 10, { ...badge, left: 60, right: 120 }), 33)
})
