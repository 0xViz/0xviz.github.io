import assert from 'node:assert/strict'
import test from 'node:test'
import {
  pastRoundCandles,
  applyCandles,
  applyMinutes,
  applyPastTrades,
  applyTrade,
  currentReference,
  EMPTY_FEED,
  fillGaps,
  FEED_SECONDS,
} from './binaryRound.ts'
import { ROUND_SECONDS } from './polymarketRound.ts'

const START = 1_798_506_900
const candle = (time: number, open: number, close: number, closed = true) => ({
  time, open, close, closed, high: Math.max(open, close) + 1, low: Math.min(open, close) - 1, volume: 5,
})

test('joining in the middle of a round takes the opening price from the candles', () => {
  let feed = applyTrade(EMPTY_FEED, { price: 105, time: START + 130 }, START + 130)
  assert.equal(currentReference(feed), null)
  feed = applyCandles(feed, [
    candle(START - 60, 98, 99),
    candle(START, 100, 101),
    candle(START + 60, 101, 104),
    candle(START + 120, 104, 105, false),
  ])
  assert.deepEqual(currentReference(feed), { start: START, price: 100 })
  // The minute closing at +120 is covered by the live point ten seconds later.
  assert.deepEqual(feed.points.map((point) => point.time - START), [0, 60, 130])
})

test('the first trade of the next round is its opening price', () => {
  const end = START + ROUND_SECONDS
  let feed = applyCandles(EMPTY_FEED, [candle(START, 100, 101)])
  feed = applyTrade(feed, { price: 110, time: end - 0.1 }, end)
  assert.equal(currentReference(feed)?.price, 100)
  feed = applyTrade(feed, { price: 111, time: end }, end + 0.1)
  feed = applyTrade(feed, { price: 112, time: end + 0.2 }, end + 0.3)
  assert.deepEqual(currentReference(feed), { start: end, price: 111 })
})

test('the highest and lowest price belong to one round, from candles and trades', () => {
  const end = START + ROUND_SECONDS
  let feed = applyTrade(EMPTY_FEED, { price: 105, time: START + 70 }, START + 70)
  feed = applyCandles(feed, [candle(START - 60, 50, 200), candle(START, 100, 101), candle(START + 60, 101, 104, false)])
  assert.deepEqual(feed.range, { start: START, high: 105, low: 99 })
  feed = applyTrade(feed, { price: 90, time: end - 1 }, end - 1)
  assert.deepEqual(feed.range, { start: START, high: 105, low: 90 })
  feed = applyTrade(feed, { price: 95, time: end }, end)
  // Late candles of the old round change nothing.
  feed = applyCandles(feed, [candle(START, 100, 101)])
  assert.deepEqual(feed.range, { start: end, high: 95, low: 95 })
})

test('minutes take their close from closed candles and the last trade', () => {
  let feed = applyTrade(EMPTY_FEED, { price: 105, time: START + 70 }, START + 70)
  feed = applyMinutes(feed, [candle(START, 100, 101), candle(START + 60, 101, 104, false)])
  assert.deepEqual(feed.minutes, [
    { time: START, high: 102, low: 99, close: 101, volume: 5 },
    { time: START + 60, high: 105, low: 100, close: 105, volume: 5 },
  ])
  feed = applyTrade(feed, { price: 106, time: START + 119 }, START + 119)
  feed = applyTrade(feed, { price: 107, time: START + 120 }, START + 120)
  assert.deepEqual(feed.minutes.map(({ close }) => close), [101, 106, 107])
})

test('after a pause the opening price is unknown until the candles arrive', () => {
  const end = START + ROUND_SECONDS
  let feed = applyCandles(EMPTY_FEED, [candle(START, 100, 101)])
  feed = applyTrade(feed, { price: 110, time: end - 60 }, end - 60)
  feed = applyTrade(feed, { price: 120, time: end + 30 }, end + 30)
  assert.equal(currentReference(feed), null)
  // Candles that end before the round do not bring the old price back.
  assert.equal(currentReference(applyCandles(feed, [candle(START, 100, 101)])), null)
  feed = applyCandles(feed, [candle(end, 115, 119, false)])
  assert.deepEqual(currentReference(feed), { start: end, price: 115 })
})

test('points are thinned and old ones dropped, while the price stays current', () => {
  let feed = applyTrade(EMPTY_FEED, { price: 1, time: START }, START)
  feed = applyTrade(feed, { price: 2, time: START + 0.1 }, START + 0.1)
  assert.equal(feed.points.length, 1)
  assert.equal(feed.price, 2)
  feed = applyTrade(feed, { price: 3, time: START + FEED_SECONDS + 1 }, START + FEED_SECONDS + 1)
  assert.deepEqual(feed.points.map((point) => point.value), [3])
})

test('past trades fill only the time without points', () => {
  let feed = applyTrade(EMPTY_FEED, { price: 5, time: START + 10 }, START + 10)
  feed = applyPastTrades(feed, [
    { price: 3, time: START + 8 },
    { price: 4, time: START + 8.4 },
    { price: 9, time: START + 10.1 },
  ])
  feed = applyPastTrades(feed, [{ price: 1, time: START }])
  assert.deepEqual(feed.points, [
    { time: START, value: 1 },
    { time: START + 8.4, value: 4 },
    { time: START + 10, value: 5 },
  ])
  assert.equal(feed.price, 5)
})

test('gaps are filled along the line between their ends', () => {
  const near = [{ time: 10, value: 1 }, { time: 11, value: 5 }]
  assert.deepEqual(fillGaps(near), near)
  assert.deepEqual(fillGaps([{ time: 0, value: 10 }, { time: 12, value: 16 }]).slice(0, 3), [
    { time: 0, value: 10 },
    { time: 2, value: 11 },
    { time: 4, value: 12 },
  ])
  assert.deepEqual(fillGaps([]), [])
})

test('the candles of past rounds come from their minutes, as far back as those go', () => {
  const minutes = Array.from({ length: 31 }, (_, index) => ({
    time: 900 - 60 + index * 60, high: 100 + index + 2, low: 100 + index - 2, close: 100 + index, volume: 1,
  }))
  assert.deepEqual(pastRoundCandles(minutes, 2700, 4), [
    { open: 115, high: 132, low: 114, close: 130 },
    { open: 100, high: 117, low: 99, close: 115 },
  ])
  assert.deepEqual(pastRoundCandles([], 2700, 4), [])
})
