import assert from 'node:assert/strict'
import test from 'node:test'
import { oddsCardSettingsStore } from '../oddsCardSettings.ts'
import { middlePrice } from './btc15mMarkets.ts'

test('a spread above 20¢ has no price', () => {
  assert.equal(middlePrice({ bid: 40, ask: 60 }), 50)
  assert.equal(middlePrice({ bid: 40, ask: 61 }), null)
})

test('an odds card shows Polymarket until another known market is chosen', () => {
  assert.deepEqual(oddsCardSettingsStore.get('a'), { market: 'polymarket' })
  assert.deepEqual(oddsCardSettingsStore.set('a', { market: 'outfox-perp' }), { market: 'outfox-perp' })
  assert.deepEqual(oddsCardSettingsStore.set('a', { market: 'gone' as never }), { market: 'polymarket' })
})
