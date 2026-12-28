import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  aggregatedLiquidationsSettingsDraftFrom,
  aggregatedLiquidationsSettingsDraftPatch,
  isAggregatedLiquidationsSettingsDraftPatchEmpty,
  sanitizeAggregatedLiquidationsSettingsDraft,
} from './aggregatedLiquidationsSettingsDraft.ts'
import {
  DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS,
  sanitizeAggregatedLiquidationsSettings,
  type AggregatedLiquidationsSettings,
} from './aggregatedLiquidationsSettings.ts'

function settings(
  overrides: Partial<AggregatedLiquidationsSettings> = {},
): AggregatedLiquidationsSettings {
  return { ...DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS, ...overrides }
}

describe('aggregatedLiquidationsSettingsDraftFrom', () => {
  it('copies the saved settings into a fresh draft object', () => {
    const saved = settings({ position: 'top' })
    const draft = aggregatedLiquidationsSettingsDraftFrom(saved)
    assert.deepEqual(draft, saved)
    assert.notEqual(draft, saved)
  })
})

describe('aggregatedLiquidationsSettingsDraftPatch', () => {
  it('produces no commit for an untouched draft', () => {
    const initial = aggregatedLiquidationsSettingsDraftFrom(settings())
    const patch = aggregatedLiquidationsSettingsDraftPatch(initial, { ...initial })
    assert.deepEqual(patch, {})
    assert.equal(isAggregatedLiquidationsSettingsDraftPatchEmpty(patch), true)
  })

  it('commits only the changed position', () => {
    const initial = aggregatedLiquidationsSettingsDraftFrom(settings())
    assert.deepEqual(
      aggregatedLiquidationsSettingsDraftPatch(initial, { ...initial, position: 'top' }),
      { position: 'top' },
    )
  })

  it('discarding a changed position produces no commit', () => {
    const saved = settings({ position: 'bottom' })
    const initial = aggregatedLiquidationsSettingsDraftFrom(saved)
    const edited = { ...initial, position: 'top' as const }

    assert.deepEqual(saved, settings({ position: 'bottom' }))
    assert.deepEqual(aggregatedLiquidationsSettingsDraftPatch(initial, initial), {})
    assert.deepEqual(aggregatedLiquidationsSettingsDraftFrom(saved), initial)
    assert.notDeepEqual(edited, initial)
  })
})

describe('sanitizeAggregatedLiquidationsSettingsDraft', () => {
  it('commits a changed threshold and keeps the saved value for an empty input', () => {
    const initial = aggregatedLiquidationsSettingsDraftFrom(settings({ thresholdUsd: 250_000 }))
    const patchFor = (thresholdUsd: number) =>
      aggregatedLiquidationsSettingsDraftPatch(
        initial,
        sanitizeAggregatedLiquidationsSettingsDraft(initial, {
          ...initial,
          thresholdMode: 'manual',
          thresholdUsd,
        }),
      )
    assert.deepEqual(patchFor(500_000), { thresholdMode: 'manual', thresholdUsd: 500_000 })
    assert.deepEqual(patchFor(Number.NaN), { thresholdMode: 'manual' })
    assert.deepEqual(patchFor(0), { thresholdMode: 'manual' })
  })

  it('keeps the Binance source and valid positions', () => {
    const initial = aggregatedLiquidationsSettingsDraftFrom(settings())
    assert.deepEqual(
      sanitizeAggregatedLiquidationsSettingsDraft(initial, settings({ position: 'top' })),
      settings({ position: 'top' }),
    )
  })

  it('falls back to defaults for unsupported sources and positions', () => {
    const initial = aggregatedLiquidationsSettingsDraftFrom(settings())
    assert.deepEqual(
      sanitizeAggregatedLiquidationsSettingsDraft(initial, {
        ...initial,
        source: 'hyperliquid',
        position: 'middle' as never,
      }),
      DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS,
    )
  })

  it('matches the stored-settings sanitizer for the V1 Binance-only rule', () => {
    for (const position of ['bottom', 'top'] as const) {
      const draft = sanitizeAggregatedLiquidationsSettingsDraft(
        aggregatedLiquidationsSettingsDraftFrom(settings()),
        settings({ position }),
      )
      assert.deepEqual(
        draft,
        sanitizeAggregatedLiquidationsSettings({ source: 'binance', position }),
      )
    }
  })
})
