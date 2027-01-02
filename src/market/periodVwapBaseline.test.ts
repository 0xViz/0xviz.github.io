/**
 * Results of the daily to yearly and the Anchored VWAP recorded at 389241a, before the calculation
 * was written anew. Same candles, same numbers: every value has to be equal, not close.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { computeAnchoredVwapDrawing, resolveAnchoredVwapAnchorTimeFromPointer } from './anchoredVwapDrawing.ts'
import { computeDailyVwap } from './dailyVwap.ts'
import { computeMonthlyVwap } from './monthlyVwap.ts'
import { computeQuarterlyVwap } from './quarterlyVwap.ts'
import type { MarketCandle } from './types.ts'
import { computeWeeklyVwap, utcWeekKey } from './weeklyVwap.ts'
import { computeYearlyVwap } from './yearlyVwap.ts'

type Row = (number | null)[]
type Point = Record<string, number | null>

const baseline = JSON.parse(readFileSync(new URL('./baselines/periodVwap.json', import.meta.url), 'utf8')) as {
  fields: string[]
  anchoredFields: string[]
  candles: Record<string, Partial<MarketCandle>[]>
  periods: Record<string, Record<string, Row[]>>
  anchored: {
    anchor: number
    multipliers?: { multiplier1: number; multiplier2: number; multiplier3: number }
    points: Row[]
  }[]
  pointers: [number, number | null][]
  weekKeys: [number, number][]
}

const candlesOf = (set: string) =>
  baseline.candles[set].map((candle) => ({ symbol: 'BTCUSDT', interval: '4h', closed: true, ...candle }) as MarketCandle)

const expected = (rows: Row[], fields: string[]): Point[] =>
  rows.map(([time, ...values]) => ({ time, ...Object.fromEntries(fields.map((field, i) => [field, values[i]])) }))

const PERIODS = {
  daily: computeDailyVwap,
  weekly: computeWeeklyVwap,
  monthly: computeMonthlyVwap,
  quarterly: computeQuarterlyVwap,
  yearly: computeYearlyVwap,
}

describe('recorded VWAP results', () => {
  for (const [set, periods] of Object.entries(baseline.periods)) {
    for (const [name, compute] of Object.entries(PERIODS)) {
      it(`${name}, ${set}`, () => {
        const candles = candlesOf(set)
        const before = structuredClone(candles)
        assert.deepEqual(compute(candles), expected(periods[name], baseline.fields))
        assert.deepEqual(candles, before)
      })
    }
  }

  it('Anchored VWAP from every recorded anchor', () => {
    for (const { anchor, multipliers, points } of baseline.anchored) {
      assert.deepEqual(
        computeAnchoredVwapDrawing(candlesOf('newYear'), anchor, multipliers),
        expected(points, baseline.anchoredFields),
        String(anchor),
      )
    }
  })

  it('the candle an anchor is put on', () => {
    for (const [pointer, time] of baseline.pointers) {
      assert.equal(resolveAnchoredVwapAnchorTimeFromPointer(candlesOf('newYear'), pointer), time)
    }
  })

  it('the Monday of a week', () => {
    for (const [time, key] of baseline.weekKeys) assert.equal(utcWeekKey(time), key)
  })
})
