import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createLiveCandleDelay, isNewCandleData } from './liveCandleDelay.ts'
import type { MarketCandle } from './types.ts'

const candle: MarketCandle = {
  symbol: 'BTCUSDT',
  interval: '1m',
  time: 60,
  open: 1,
  high: 3,
  low: 1,
  close: 2,
  volume: 5,
  closed: false,
}

/** Moves the computer's clock without running timers, as sleep or a clock correction does. */
function skewedClock(t: TestContext) {
  const now = Date.now
  let skew = 0
  t.mock.method(Date, 'now', () => now() + skew)
  return { move: (ms: number) => (skew += ms) }
}

test('only a candle that changes the chart is new data', () => {
  assert.equal(isNewCandleData(undefined, candle), true)
  assert.equal(isNewCandleData(candle, { ...candle }), false)
  assert.equal(isNewCandleData(candle, { ...candle, closed: true }), false)
  assert.equal(isNewCandleData(candle, { ...candle, time: 0, close: 9 }), false)
  assert.equal(isNewCandleData(candle, { ...candle, time: 120 }), true)
  for (const field of ['open', 'high', 'low', 'close', 'volume'] as const) {
    assert.equal(isNewCandleData(candle, { ...candle, [field]: 9 }), true, field)
  }
})

test('the warning starts 45 seconds after the last update, not at 44', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000_000 })
  const delay = createLiveCandleDelay()
  delay.start()
  t.mock.timers.tick(10_000)
  delay.update()
  t.mock.timers.tick(44_000)
  assert.equal(delay.getNotice(), null)
  t.mock.timers.tick(999)
  assert.equal(delay.getNotice(), null)
  t.mock.timers.tick(1)
  assert.equal(delay.getNotice(), 'Live data delayed · last update 45s ago')
  t.mock.timers.tick(15_000)
  assert.equal(delay.getNotice(), 'Live data delayed · last update 1m ago')
  t.mock.timers.tick(3_600_000)
  assert.equal(delay.getNotice(), 'Live data delayed · last update 1h ago')
  delay.stop()
})

test('an update removes the warning and starts the 45 seconds again', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000_000 })
  const delay = createLiveCandleDelay()
  delay.start()
  t.mock.timers.tick(45_000)
  assert.equal(delay.getNotice(), 'Live data delayed · no update for 45s')
  t.mock.timers.tick(5_500)
  delay.update()
  assert.equal(delay.getNotice(), null)
  t.mock.timers.tick(44_999)
  assert.equal(delay.getNotice(), null)
  t.mock.timers.tick(1)
  assert.equal(delay.getNotice(), 'Live data delayed · last update 45s ago')
  delay.stop()
})

test('steady updates notify nobody, and a stopped feed stays silent', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000_000 })
  const delay = createLiveCandleDelay()
  let calls = 0
  const unsubscribe = delay.subscribe(() => (calls += 1))
  delay.start()
  for (let second = 0; second < 300; second += 1) {
    t.mock.timers.tick(1_000)
    delay.update()
  }
  assert.equal(calls, 0)
  t.mock.timers.tick(45_000)
  assert.equal(calls, 1)
  delay.stop()
  assert.equal(delay.getNotice(), null)
  assert.equal(calls, 2)
  delay.update()
  t.mock.timers.tick(100_000)
  assert.equal(delay.getNotice(), null)
  assert.equal(calls, 2)
  unsubscribe()
})

test('after the computer slept the age is right within a second', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000_000 })
  const clock = skewedClock(t)
  const delay = createLiveCandleDelay()
  delay.start()
  delay.update()
  t.mock.timers.tick(5_000)
  clock.move(3_600_000)
  t.mock.timers.tick(1_000)
  assert.equal(delay.getNotice(), 'Live data delayed · last update 1h ago')
  delay.stop()
})

test('a clock that is set back neither removes nor postpones the warning', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10_000_000 })
  const clock = skewedClock(t)
  const delay = createLiveCandleDelay()
  delay.start()
  delay.update()
  t.mock.timers.tick(40_000)
  clock.move(-600_000)
  // The step since the last look is unknown, so the warning may come one second late.
  for (let second = 0; second < 6; second += 1) t.mock.timers.tick(1_000)
  assert.equal(delay.getNotice(), 'Live data delayed · last update 45s ago')
  clock.move(-600_000)
  for (let second = 0; second < 10; second += 1) {
    t.mock.timers.tick(1_000)
    assert.match(delay.getNotice() ?? '', /last update \d\ds ago/)
  }
  delay.update()
  assert.equal(delay.getNotice(), null)
  delay.stop()
})
