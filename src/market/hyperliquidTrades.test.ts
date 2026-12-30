import assert from 'node:assert/strict'
import test from 'node:test'
import { parseHyperliquidTrades } from './hyperliquidTrades.ts'

const row = (fields: object = {}) => ({ coin: 'BTC', side: 'A', px: '48576.0', sz: '0.002', time: 1798608915330, ...fields })
const message = (...data: unknown[]) => JSON.stringify({ channel: 'trades', data })

test('the trades of a message are read oldest first, in seconds', () => {
  assert.deepEqual(parseHyperliquidTrades(message(row({ px: '48580.0', time: 1798608916000 }), row())), [
    { price: 48576, time: 1798608915.33 },
    { price: 48580, time: 1798608916 },
  ])
})

test('other messages, other markets and broken values are no trades', () => {
  const others = ['not json', 'null', '{"channel":"pong"}', JSON.stringify({ channel: 'subscriptionResponse', data: {} })]
  const broken = [row({ coin: 'ETH' }), row({ px: 'x' }), row({ px: '' }), row({ time: undefined }), null]
  for (const data of [...others, message(), ...broken.map((trade) => message(trade))]) {
    assert.equal(parseHyperliquidTrades(data), null)
  }
  assert.equal(parseHyperliquidTrades(message(null, row()))?.length, 1)
})
