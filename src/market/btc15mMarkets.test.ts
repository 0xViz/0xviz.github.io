import assert from 'node:assert/strict'
import test from 'node:test'
import { oddsCardSettingsStore } from '../oddsCardSettings.ts'
import { cheapestPair, describeLean, middlePrice } from './btc15mMarkets.ts'

test('a spread above 20¢ has no price', () => {
  assert.equal(middlePrice({ bid: 40, ask: 60 }), 50)
  assert.equal(middlePrice({ bid: 40, ask: 61 }), null)
})

test('an odds card shows Polymarket until another known market is chosen', () => {
  assert.deepEqual(oddsCardSettingsStore.get('a'), { market: 'polymarket' })
  assert.deepEqual(oddsCardSettingsStore.set('a', { market: 'outfox-perp' }), { market: 'outfox-perp' })
  assert.deepEqual(oddsCardSettingsStore.set('a', { market: 'gone' as never }), { market: 'polymarket' })
})

const reading = (bid: number, ask: number, target: number | null = 48156.19, live = true) => ({
  quote: { bid, ask },
  target,
  live,
})
const rows = {
  polymarket: reading(53, 54),
  lighter: reading(49, 52, 48156.19),
  'outfox-chainlink': reading(48, 56, 48156.2),
  'outfox-perp': reading(80, 81, 48200),
  'outcome-mark': reading(10, 11, 48189),
}

test('the cheapest pair takes each side where it costs least, only from markets with the same bet', () => {
  assert.deepEqual(cheapestPair(rows), {
    up: 'lighter',
    down: 'polymarket',
    upPrice: 52,
    downPrice: 47,
    cost: 99,
  })
  const alone = { ...rows, lighter: reading(49, 52, null, false), 'outfox-chainlink': { ...rows.lighter, quote: null } }
  assert.equal(cheapestPair(alone)?.up, 'polymarket')
  assert.equal(cheapestPair(alone)?.cost, 101)
})

test('a market without a known target is left out', () => {
  const unknown = { ...rows, lighter: reading(49, 52, null) }
  assert.deepEqual(cheapestPair(unknown), {
    up: 'polymarket',
    down: 'polymarket',
    upPrice: 54,
    downPrice: 47,
    cost: 101,
  })
  const nobody = reading(49, 52, null)
  assert.equal(cheapestPair({ ...rows, polymarket: nobody, lighter: nobody, 'outfox-chainlink': nobody }), null)
})

test('there is no pair without an offer for each side, or with different targets', () => {
  assert.equal(cheapestPair({ ...rows, lighter: reading(49, 52, 48157) }), null)
  const upOnly = reading(0, 52)
  assert.equal(cheapestPair({ ...rows, polymarket: upOnly, lighter: upOnly, 'outfox-chainlink': upOnly }), null)
})

test('the lean counts the markets on each side of 50¢', () => {
  assert.equal(describeLean([26, 27, 25, 25, 26]), 'All 5 markets say Down')
  assert.equal(describeLean([60, 51, 49, 50]), '2 of 4 markets say Up')
  assert.equal(describeLean([60, 40]), 'Markets are split')
  assert.equal(describeLean([40]), 'The only market says Down')
})
