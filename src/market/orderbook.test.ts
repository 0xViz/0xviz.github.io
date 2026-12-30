import assert from 'node:assert/strict'
import test from 'node:test'
import { bookOf, bookRows, fillOrder, rowStep, sortBook, type BookSides } from './orderbook.ts'
import {
  createHyperliquidBookParser,
  createLighterBookParser,
  createPolymarketBookParser,
  orderBookChannel,
  parseOrderBookChannel,
} from './orderbookStreams.ts'

const book: BookSides = { bids: [[36, 50], [35.5, 20], [34, 100]], asks: [[38.2, 10], [39, 40], [41, 200]] }
const sides = (payload: ReturnType<ReturnType<typeof createLighterBookParser>>) =>
  payload && payload !== 'lost' ? sortBook(payload) : payload

test('rows are never rounded to a better price and add up', () => {
  assert.deepEqual(bookRows(book.bids, 'bids', 1, 9), [
    { price: 36, size: 50, total: 50 },
    { price: 35, size: 20, total: 70 },
    { price: 34, size: 100, total: 170 },
  ])
  assert.deepEqual(bookRows(book.asks, 'asks', 1, 1), [{ price: 39, size: 50, total: 50 }])
  assert.deepEqual(bookRows([[0.3, 5]], 'bids', 0.1, 9), [{ price: 0.3, size: 5, total: 5 }])
})

test('rows are tenths of a cent near 0 and 100', () => {
  assert.equal(rowStep(book), 1)
  assert.equal(rowStep({ bids: [[97.1, 1]], asks: [] }), 0.1)
  assert.equal(rowStep({ bids: [], asks: [] }), 1)
})

test('the book of Down mirrors the one of Up', () => {
  assert.deepEqual(bookOf('down', book), {
    bids: [[61.8, 10], [61, 40], [59, 200]],
    asks: [[64, 50], [64.5, 20], [66, 100]],
  })
})

test('an order takes the best prices first', () => {
  assert.deepEqual(fillOrder([[40, 100], [42, 100]], 200), { filled: 200, average: 41, slippage: 1, cost: 82 })
  assert.deepEqual(fillOrder([[40, 100]], 200), { filled: 100, average: 40, slippage: 0, cost: 40 })
  assert.equal(fillOrder([], 200), null)
})

test('the channel carries the exchange and the market', () => {
  assert.deepEqual(parseOrderBookChannel(orderBookChannel('lighter', '5')), { venue: 'lighter', id: '5' })
  assert.equal(parseOrderBookChannel('lighter.binary.5'), null)
})

test('Polymarket: changes of Up are applied to its book', () => {
  const parse = createPolymarketBookParser('7')
  const change = (asset_id: string, side: string, price: string, size: string) =>
    JSON.stringify({ event_type: 'price_change', price_changes: [{ asset_id, side, price, size }] })
  assert.equal(parse('PONG'), null)
  assert.equal(parse(change('7', 'BUY', '0.3', '5')), null)
  const whole = { event_type: 'book', asset_id: '7', bids: [{ price: '0.29', size: '4' }], asks: [{ price: '0.31', size: '6' }] }
  assert.deepEqual(sides(parse(JSON.stringify([whole]))), { bids: [[29, 4]], asks: [[31, 6]] })
  assert.equal(parse(change('8', 'BUY', '0.7', '5')), null)
  assert.deepEqual(sides(parse(change('7', 'BUY', '0.3', '5'))), { bids: [[30, 5], [29, 4]], asks: [[31, 6]] })
  assert.deepEqual(sides(parse(change('7', 'SELL', '0.31', '0'))), { bids: [[30, 5], [29, 4]], asks: [] })
})

test('Lighter: a missing change is noticed', () => {
  const parse = createLighterBookParser()
  const send = (type: string, begin_nonce: number, nonce: number, size: string) =>
    parse(JSON.stringify({ type, order_book: { begin_nonce, nonce, bids: [{ price: '0.34', size }], asks: [] } }))
  assert.deepEqual(sides(send('subscribed/order_book', 0, 10, '7')), { bids: [[34, 7]], asks: [] })
  assert.deepEqual(sides(send('update/order_book', 10, 12, '0.0000')), { bids: [], asks: [] })
  assert.equal(send('update/order_book', 13, 14, '3'), 'lost')
  assert.equal(send('update/order_book', 14, 15, '3'), null)
  assert.deepEqual(sides(send('subscribed/order_book', 0, 20, '8')), { bids: [[34, 8]], asks: [] })
})

test('Hyperliquid: fast prices replace only the top of the book', () => {
  const parse = createHyperliquidBookParser('9')
  const levels = (prices: number[], sz: string) => prices.map((px) => ({ px: String(px / 100), sz }))
  const send = (time: number, bids: object[], asks: object[], fast = false, coin = '#90') =>
    sides(parse(JSON.stringify({ channel: 'l2Book', data: { coin, time, levels: [bids, asks], ...(fast ? { fast } : {}) } })))
  send(1, levels([30, 29, 28, 27, 26, 25, 20], '1'), levels([40, 41], '1'))
  assert.equal(send(2, [], [], false, '#91'), null)
  assert.deepEqual(send(3, levels([31, 29, 28, 27, 26], '2'), levels([42], '2'), true), {
    bids: [[31, 2], [29, 2], [28, 2], [27, 2], [26, 2], [25, 1], [20, 1]],
    asks: [[42, 2]],
  })
  assert.equal(send(2, [], []), null)
})
