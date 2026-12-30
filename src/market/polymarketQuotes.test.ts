import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePolymarketQuote, parsePolymarketQuotesChannel, parsePolymarketTarget, parsePolymarketVolume, parseUpMarket, polymarketQuotesChannel } from './polymarketQuotes.ts'

const quote = (fields: object) => parsePolymarketQuote(JSON.stringify({ asset_id: '7', ...fields }), '7')
const best = (best_bid: string, best_ask: string) => quote({ event_type: 'best_bid_ask', best_bid, best_ask })
const rounded = (value: ReturnType<typeof quote>) => value && [value.kind, Math.round(value.value * 10) / 10]

test('the price is the middle of bid and ask, in cents', () => {
  assert.deepEqual(rounded(best('0.62', '0.64')), ['middle', 63])
  assert.deepEqual(rounded(best('0.2', '0.6')), ['wide', 40])
  assert.deepEqual(rounded(best('', '0.01')), ['middle', 0.5])
  assert.deepEqual(rounded(best('0.99', '')), ['middle', 99.5])
})

test('the order book gives the first price, whatever its order', () => {
  const book = { event_type: 'book', bids: [{ price: '0.1' }, { price: '0.61' }], asks: [{ price: '0.99' }, { price: '0.63' }] }
  assert.deepEqual(rounded(quote(book)), ['middle', 62])
  assert.deepEqual(rounded(parsePolymarketQuote(JSON.stringify([{ ...book, asset_id: '7' }]), '7')), ['middle', 62])
})

test('a trade is told apart from a middle price', () => {
  assert.deepEqual(rounded(quote({ event_type: 'last_trade_price', price: '0.13' })), ['trade', 13])
})

test('other messages, other tokens and broken values are ignored', () => {
  const other = JSON.stringify({ event_type: 'best_bid_ask', asset_id: '8', best_bid: '0.1', best_ask: '0.2' })
  for (const data of ['PONG', 'null', '[]', other]) assert.equal(parsePolymarketQuote(data, '7'), null)
  assert.equal(best('x', '0.2'), null)
  assert.equal(best('0.5', '0.4'), null)
  assert.equal(quote({ event_type: 'price_change', price_changes: [] }), null)
})

test('the Up token is found by its name', () => {
  assert.deepEqual(parseUpMarket([{ outcomes: '["Down","Up"]', clobTokenIds: '["1","2"]', question: 'BTC' }]), { token: '2', name: 'BTC' })
  assert.equal(parseUpMarket([{ outcomes: '["Yes","No"]', clobTokenIds: '["1","2"]' }]), null)
  assert.equal(parseUpMarket([]), null)
})

test('the channel carries the token', () => {
  assert.equal(parsePolymarketQuotesChannel(polymarketQuotesChannel('123')), '123')
  assert.equal(parsePolymarketQuotesChannel('binance.btc.trades'), null)
})

test('the target is the price at the start of the round', () => {
  assert.equal(parsePolymarketTarget([{ eventMetadata: { priceToBeat: 48156.19 } }]), 48156.19)
  for (const events of [[], [{}], [{ eventMetadata: null }], null]) assert.equal(parsePolymarketTarget(events), null)
})

test('the volume is a number of contracts, and unknown without a market', () => {
  assert.equal(parsePolymarketVolume([{ volumeNum: 10278.4 }]), 10278.4)
  assert.equal(parsePolymarketVolume([{ volumeNum: 0 }]), 0)
  for (const markets of [[], [{}], [{ volumeNum: null }], null]) assert.equal(parsePolymarketVolume(markets), null)
})
