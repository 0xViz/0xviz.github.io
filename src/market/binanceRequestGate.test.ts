import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchBinanceKlinesLatest } from './binanceKlinesDirect.ts'
import { createBinanceRequestGate } from './binanceRequestGate.ts'
import { chartLoadRetryDelayMs, marketRetryAt } from './chartLoadRetry.ts'

const START = 1_798_643_000_000

/** Tabs of one browser share the storage and the clock. */
function browser() {
  const shared = { now: START, stored: null as string | null, slept: 0 }
  const tab = () =>
    createBinanceRequestGate({
      now: () => shared.now,
      read: () => shared.stored,
      write: (value) => void (shared.stored = value),
      sleep: async (ms) => {
        shared.now += ms
        shared.slept += ms
      },
    })
  return { shared, tab }
}

test('the detail of the line leaves room for the candles, over all tabs and reloads', async () => {
  const { shared, tab } = browser()
  for (let page = 0; page < 30; page += 1) await tab().acquire(20, 'detail')
  assert.equal(shared.slept, 0)
  // Candles go on at once.
  for (let page = 0; page < 240; page += 1) await tab().acquire(5, 'candles')
  assert.equal(shared.slept, 0)
  // Then everybody waits until the minute is over.
  await tab().acquire(5, 'candles')
  assert.equal(shared.slept, 60_000)
})

test('no minute ever has more than the budget', async () => {
  const { shared, tab } = browser()
  const sent: [number, number][] = []
  for (let request = 0; request < 600; request += 1) {
    await tab().acquire(20, 'candles')
    sent.push([shared.now, 20])
    shared.now += 37
  }
  for (const [end] of sent) {
    const used = sent.filter(([at]) => at > end - 60_000 && at <= end).length * 20
    assert.ok(used <= 1800, String(used))
  }
})

test('while Binance refuses nothing is sent, also from a new tab, until the time it named', async () => {
  const { shared, tab } = browser()
  let requests = 0
  const until = START + 95_000
  const refuse = (async () => {
    requests += 1
    return new Response(`{"code":-1003,"msg":"Way too many requests; IP(1.2.3.4) banned until ${until}."}`, { status: 418 })
  }) as typeof fetch
  const load = () => fetchBinanceKlinesLatest('1m', 10, { gate: tab(), fetchImpl: refuse })
  const error = await load().catch((error: unknown) => error)
  assert.match(String(error), /rate limit reached. It answers again at about \d\d:\d\d:\d\d/)
  assert.equal(marketRetryAt(error), until)
  assert.equal(chartLoadRetryDelayMs(0, true, until, START), 96_000)
  await assert.rejects(load(), /rate limit/)
  assert.equal(requests, 1)
  shared.now = until + 1
  await assert.rejects(load())
  assert.equal(requests, 2)
})

test('without a time it waits a minute, and never longer than ten', () => {
  const { tab } = browser()
  assert.equal(tab().block(), START + 60_000)
  assert.equal(tab().block(START + 86_400_000), START + 600_000)
})

test('damaged or impossible values do not stop the app', async () => {
  const { shared, tab } = browser()
  const far = START + 86_400_000
  for (const value of ['{', 'null', '[]', `{"blockedUntil":${far},"spent":[[${far},5000],null,["x",1]]}`]) {
    shared.stored = value
    await tab().acquire(20, 'detail')
  }
  assert.equal(shared.slept, 0)
})
