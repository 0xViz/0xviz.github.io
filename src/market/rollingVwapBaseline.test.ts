/**
 * Results of the Rolling VWAP recorded at 389241a, before the calculation was written anew. Same
 * candles, same numbers: every value has to be equal, not close.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  computeRollingVwap,
  formatRollingVwapTimePeriodLabel,
  rollingVwapAutoWindowMs,
  type RollingVwapComputeOptions,
} from './rollingVwap.ts'
import { createRollingVwapInstance, rollingVwapInstancePeriodLabel } from './rollingVwapInstances.ts'
import { createDefaultRollingVwapDistanceSettings, rollingVwapDistanceWindowLabel } from './rollingVwapDistance.ts'
import type { CandleInterval, MarketCandle } from './types.ts'

const baseline = JSON.parse(readFileSync(new URL('./baselines/rollingVwap.json', import.meta.url), 'utf8')) as {
  fields: string[]
  candles: Record<string, Partial<MarketCandle>[]>
  calls: { set: string; windowMs: number; options?: RollingVwapComputeOptions; points: (number | null)[][] }[]
  autoWindows: [CandleInterval, number][]
  labels: [number, string][]
}

const MINUTE = 60_000

describe('recorded Rolling VWAP results', () => {
  baseline.calls.forEach(({ set, windowMs, options, points }) => {
    it(`${set}, window of ${windowMs / MINUTE} minutes, ${JSON.stringify(options ?? {})}`, () => {
      const candles = baseline.candles[set].map(
        (candle) => ({ symbol: 'BTCUSDT', interval: '1h', closed: true, ...candle }) as MarketCandle,
      )
      const before = structuredClone(candles)
      assert.deepEqual(
        computeRollingVwap(candles, windowMs, options),
        points.map(([time, ...values]) => ({
          time,
          ...Object.fromEntries(baseline.fields.map((field, i) => [field, values[i]])),
        })),
      )
      assert.deepEqual(candles, before)
    })
  })

  it('the Auto window of every interval', () => {
    for (const [interval, windowMs] of baseline.autoWindows) {
      assert.equal(rollingVwapAutoWindowMs(interval), windowMs, interval)
    }
  })

  it('the text of a window, as the chart and the distance pane show it', () => {
    const defaults = createDefaultRollingVwapDistanceSettings()
    for (const [ms, label] of baseline.labels) {
      assert.equal(formatRollingVwapTimePeriodLabel(ms).trim(), label)
      if (ms % MINUTE !== 0) continue
      const minutes = ms / MINUTE
      const settings = {
        ...defaults.windowSettings,
        fixedTimePeriod: {
          useFixedTimePeriod: true,
          days: Math.floor(minutes / 1440),
          hours: Math.floor(minutes / 60) % 24,
          minutes: minutes % 60,
        },
      }
      assert.equal(rollingVwapDistanceWindowLabel({ windowSettings: settings }, '1m'), label || '0m')
      assert.equal(rollingVwapInstancePeriodLabel(createRollingVwapInstance({ settings }), '1m'), label || '0m')
    }
  })
})
