import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDefaultRollingVwapDistanceSettings } from '../market/rollingVwapDistance.ts'
import { rsiStrip, vwapDistanceStrip } from './binaryStrips.ts'
import { MINUTES_KEPT } from './binaryRound.ts'

const rsi = { period: 7, overbought: 80, oversold: 20, thresholdGlow: true }
const distance = {
  ...createDefaultRollingVwapDistanceSettings(),
  upperLevelPercent: 0.35,
  lowerLevelPercent: -0.35,
}
const fixed = (days: number, hours: number, minutes = 0) => ({
  ...distance,
  windowSettings: {
    ...distance.windowSettings,
    fixedTimePeriod: { useFixedTimePeriod: true, days, hours, minutes },
  },
})

test('RSI keeps its levels inside the strip and asks for the candles its period needs', () => {
  const strip = rsiStrip(rsi, {})
  assert.deepEqual([strip.label, strip.min, strip.max], ['RSI 7', 10, 90])
  assert.equal(strip.minutesNeeded, MINUTES_KEPT)
  const long = rsiStrip({ ...rsi, period: 100, overbought: 95, oversold: 5 }, { color: '#112233' })
  assert.deepEqual([long.min, long.max, long.line.color], [0, 100, '#112233'])
  assert.ok(long.minutesNeeded > 1000)
})

test('the Auto window of the VWAP distance is 60 minutes', () => {
  const strip = vwapDistanceStrip(distance)
  assert.equal(strip.label, 'VWAP 60m')
  assert.ok(Math.abs(strip.max - 0.5) < 1e-9)
})

test('a longer window loads more candles, up to a day', () => {
  assert.equal(vwapDistanceStrip(fixed(0, 4)).label, 'VWAP 4H')
  assert.ok(vwapDistanceStrip(fixed(1, 0)).minutesNeeded > 1440)
  const tooLong = vwapDistanceStrip(fixed(2, 0))
  assert.match(tooLong.label, /longer than 1D/)
  assert.deepEqual(tooLong.compute([], [{ time: 0, value: 1 }]), [])
})

test('levels at zero still leave a scale', () => {
  const strip = vwapDistanceStrip({ ...distance, upperLevelPercent: 0, lowerLevelPercent: 0 })
  assert.equal(strip.max, 0.5)
})
