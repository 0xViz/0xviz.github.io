import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOddsCandles, parsePolymarketHistory } from './oddsHistory.ts'

const START = 1_798_606_800

test('candles give the first price and the close of every finished minute', () => {
  const candles = [
    { t: START * 1000, o: '0.5', c: '0.6' },
    { t: (START + 60) * 1000, o: '0.6', c: '0.75' },
    { t: (START + 120) * 1000, o: '0.75', c: '0.9' },
  ]
  assert.deepEqual(parseOddsCandles(candles, START, START + 130), [
    { time: START, value: 50 },
    { time: START + 60, value: 60 },
    { time: START + 120, value: 75 },
  ])
  assert.deepEqual(parseOddsCandles(null, START, START), [])
})

test('prices from before the round and broken ones are left out', () => {
  const data = [
    { timestamp: START - 60, price: 0.5 },
    { timestamp: START + 60, price: 0.25 },
    { timestamp: START + 120 },
  ]
  assert.deepEqual(parsePolymarketHistory({ data }, START, START + 300), [
    { time: START + 60, value: 25 },
  ])
  assert.deepEqual(parsePolymarketHistory({ error: 'x' }, START, START + 300), [])
})
