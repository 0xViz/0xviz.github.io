import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCents, formatOdds, formatRoundCountdown, ROUND_SECONDS, roundStart } from './polymarketRound.ts'

const START = 1_798_506_900

test('rounds start on the quarter hour', () => {
  assert.equal(roundStart(START), START)
  assert.equal(roundStart(START + ROUND_SECONDS - 0.001), START)
})

test('the countdown stays between 15:00 and 0:00', () => {
  assert.equal(formatRoundCountdown(START, START), '15:00')
  assert.equal(formatRoundCountdown(START, START + 835), '1:05')
  assert.equal(formatRoundCountdown(START, START + 2000), '0:00')
  assert.equal(formatRoundCountdown(START, START - 3), '15:00')
})

test('the shown prices add up to 100¢', () => {
  assert.deepEqual(formatOdds(63.5), { up: '64¢', down: '36¢' })
  assert.deepEqual(formatOdds(0.35), { up: '0.3¢', down: '99.7¢' })
})

test('cents get a decimal only near the ends', () => {
  assert.deepEqual([63.4, 2.25, 98.95].map(formatCents), ['63¢', '2.3¢', '99.0¢'])
})
