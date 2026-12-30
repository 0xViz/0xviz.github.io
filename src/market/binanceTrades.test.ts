import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBinanceTrade } from './binanceTrades.ts'

const trade = (fields: object) =>
  JSON.stringify({ e: 'aggTrade', s: 'BTCUSDT', p: '49018.00', T: 1798507461654, ...fields })

test('a trade is read as price and exchange time in seconds', () => {
  assert.deepEqual(parseBinanceTrade(trade({})), { price: 49018, time: 1798507461.654 })
})

test('other messages, other markets and broken values are not a trade', () => {
  for (const data of ['not json', 'null', trade({ e: '24hrTicker' }), trade({ s: 'ETHUSDT' }), trade({ p: '' }), trade({ p: 'x' }), trade({ T: undefined })]) {
    assert.equal(parseBinanceTrade(data), null)
  }
})
