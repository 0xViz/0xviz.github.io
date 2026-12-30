import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applySpotBookChange,
  openSpotBook,
  parseSpotBookChange,
  parseSpotBookSnapshot,
  riseRows,
  spotBookMiddle,
  spotBookRows,
} from './binanceSpotBook.ts'

const snapshot = () =>
  parseSpotBookSnapshot({
    lastUpdateId: 10,
    bids: [['99', '1'], ['95', '2'], ['80', '1']],
    asks: [['101', '1'], ['104', '1'], ['120', '1']],
  })!

const change = (U: number, u: number, b: string[][], a: string[][] = []) =>
  parseSpotBookChange(JSON.stringify({ e: 'depthUpdate', s: 'BTCUSDT', U, u, b, a }))!

test('changes are applied in order, and a missing one is noticed', () => {
  const book = openSpotBook(snapshot())
  // Already part of the whole book.
  assert.ok(applySpotBookChange(book, change(5, 10, [['99', '50']])))
  assert.equal(book.bids.get(99), 1)
  // Overlaps the whole book.
  assert.ok(applySpotBookChange(book, change(9, 12, [['99', '0'], ['98', '3']], [['101', '2']])))
  assert.equal(book.bids.has(99), false)
  assert.equal(book.asks.get(101), 2)
  assert.equal(spotBookMiddle(book), 99.5)
  assert.equal(applySpotBookChange(book, change(14, 15, [])), false)
})

test('rows add up dollars by side, only as far as the whole book reached', () => {
  const book = openSpotBook(snapshot())
  applySpotBookChange(book, change(11, 11, [['50', '9']], [['300', '9']]))
  assert.deepEqual([...spotBookRows(book)].sort(([a], [b]) => a - b), [
    [8, { bid: 80, ask: 0 }],
    [9, { bid: 289, ask: 0 }],
    [10, { bid: 0, ask: 205 }],
    [12, { bid: 0, ask: 120 }],
  ])
})

test('a new wall grows over 30 seconds and leaves at once', () => {
  const known = { low: 0, high: 1000 }
  const wall = new Map([[9, { bid: 300, ask: 0 }]])
  const third = riseRows(new Map(), wall, 10, known)
  assert.equal(third.get(9)!.bid, 100)
  assert.equal(riseRows(third, wall, 60, known).get(9)!.bid, 300)
  assert.equal(riseRows(wall, new Map([[9, { bid: 20, ask: 0 }]]), 1, known).get(9)!.bid, 20)
  assert.equal(riseRows(wall, new Map(), 1, known).size, 0)
  // Out of reach before, so it is not new.
  assert.equal(riseRows(new Map(), wall, 1, { low: 95, high: 1000 }).get(9)!.bid, 300)
})

test('other messages are ignored', () => {
  assert.equal(parseSpotBookChange('nonsense'), null)
  assert.equal(parseSpotBookChange('{"e":"trade","s":"BTCUSDT"}'), null)
  assert.equal(parseSpotBookChange('{"e":"depthUpdate","s":"BTCUSDT","U":1,"u":2,"b":[["x","1"]],"a":[]}'), null)
  assert.equal(parseSpotBookSnapshot({ lastUpdateId: 1, bids: [], asks: [] }), null)
})
