import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import type { AggregatedLiquidationEvent } from './aggregatedLiquidations.ts'
import { createLiveLiquidations, describeLiquidationCoverage } from './liveLiquidations.ts'

const T0 = Date.UTC(2027, 0, 2, 14, 0, 0)
const MINUTE = 60_000
const clock = (ms: number) => new Date(ms).toISOString().slice(11, 19)

function event(tradeTime: number, id = `e${tradeTime}`): AggregatedLiquidationEvent {
  return {
    id, exchange: 'binance', symbol: 'BTCUSDT', side: 'long',
    price: 100, quantity: 1, notional: 100, time: tradeTime, tradeTime,
  }
}

function setup(maxEvents?: number) {
  const t = { now: T0, heard: 0, connections: 0 }
  let handlers!: { onOpenChange: (open: boolean) => void; onEvent: (e: AggregatedLiquidationEvent) => void }
  const live = createLiveLiquidations({
    connect: (given) => {
      t.connections += 1
      handlers = given
    },
    lastHeardMs: () => t.heard,
    now: () => t.now,
    maxEvents,
  })
  return Object.assign(t, {
    live,
    open: (isOpen: boolean) => handlers.onOpenChange(isOpen),
    emit: (e: AggregatedLiquidationEvent) => handlers.onEvent(e),
    text: (oldest?: number) => describeLiquidationCoverage(live.coverage(), clock, oldest),
  })
}

describe('liquidations this page received', () => {
  it('start at the first connection and say so', () => {
    const t = setup()
    t.live.subscribe(() => {})
    assert.equal(t.text(), 'Binance liquidations: not connected yet, none received')
    t.now = T0 + 2_000
    t.open(true)
    assert.equal(t.text(), 'Binance liquidations shown from 14:00:02')
    // Nothing of the shown time is missing.
    assert.equal(t.text(T0 + 2_000), null)
  })

  it('say nothing where the backend has the history', () => {
    assert.equal(describeLiquidationCoverage(null, clock), null)
  })

  it('keep one stream and all events while panels come and go', () => {
    const t = setup()
    const leave = t.live.subscribe(() => {})
    t.open(true)
    t.emit(event(T0 + 1))
    leave()
    t.emit(event(T0 + 2))
    const added: number[] = []
    t.live.subscribe((events) => added.push(events.length))
    t.emit(event(T0 + 2))
    t.emit(event(T0 + 3))
    assert.equal(t.connections, 1)
    assert.deepEqual(t.live.events().map(({ tradeTime }) => tradeTime - T0), [1, 2, 3])
    assert.deepEqual(added, [1])
  })

  it('name a disconnect from the last sign of life, also when it is noticed late', () => {
    const t = setup()
    t.live.subscribe(() => {})
    t.open(true)
    t.heard = T0 + 5 * MINUTE
    // The computer slept for an hour.
    t.now = T0 + 65 * MINUTE
    t.open(false)
    t.open(false)
    assert.equal(
      t.text(),
      'Binance liquidations shown from 14:00:00, none received since 14:05:00',
    )
    t.now += 2_000
    t.open(true)
    assert.equal(
      t.text(),
      'Binance liquidations shown from 14:00:00, none received 14:05:00 – 15:05:02',
    )
    assert.equal(
      t.text(T0 + 10 * MINUTE),
      'Binance liquidations: none received 14:05:00 – 15:05:02',
    )
    assert.equal(t.text(T0 + 70 * MINUTE), null)
    t.heard = t.now = T0 + 80 * MINUTE
    t.open(false)
    t.now += 1_000
    t.open(true)
    assert.match(t.text()!, /none received 15:20:00 – 15:20:01 and in 1 earlier gap$/)
  })

  it('never start a gap before the connection it ends', () => {
    const t = setup()
    t.live.subscribe(() => {})
    t.open(true)
    t.now = T0 + 1_000
    t.open(false)
    assert.deepEqual(t.live.coverage().gaps, [{ from: T0, to: null }])
  })

  it('move the start on when the oldest are dropped', () => {
    const t = setup(4)
    t.live.subscribe(() => {})
    t.open(true)
    for (let i = 1; i <= 5; i += 1) t.emit(event(T0 + i * MINUTE))
    assert.equal(t.live.events().length, 2)
    assert.equal(t.live.coverage().since, T0 + 4 * MINUTE + 1)
  })
})

describe('the published app', () => {
  // The browser tests check that nothing asks for stored liquidations; this is about one host.
  it('no longer names the former recording host', () => {
    const src = new URL('../', import.meta.url)
    const named = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts'))
      .filter((file) => readFileSync(new URL(file, src), 'utf8').includes('sslip.io'))
    assert.deepEqual(named, [])
  })
})
