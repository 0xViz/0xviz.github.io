import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FAVICON_CANDLES, faviconLinePath, mergeFaviconCandles } from './faviconLine.ts'

const hours = (from: number, count: number, close = 100) =>
  Array.from({ length: count }, (_, index) => ({
    time: (from + index) * 3600,
    close,
    closed: true,
  }))

/** Heights of the points the curve runs through. */
function heights(closes: number[]): number[] {
  const [start, ...curves] = faviconLinePath(closes).slice(1).split('C')
  return [start, ...curves].map((part) => Number(part.split(' ').at(-1)))
}

test('a new hour drops the oldest of the 24', () => {
  const merged = mergeFaviconCandles(hours(0, 24), [{ time: 24 * 3600, close: 101, closed: false }])
  assert.equal(merged.length, FAVICON_CANDLES)
  assert.equal(merged[0].time, 3600)
  assert.equal(merged.at(-1)?.close, 101)
})

test('live prices update the newest hour, and a late answer does not reopen a finished one', () => {
  const live = { time: 23 * 3600, close: 102, closed: false }
  const merged = mergeFaviconCandles([...hours(0, 23), live], [{ ...live, close: 103 }])
  assert.equal(merged.at(-1)?.close, 103)
  assert.equal(mergeFaviconCandles(hours(0, 24), [live]).at(-1)?.close, 100)
})

test('a gap leaves fewer than 24 candles, so the line is not drawn across it', () => {
  assert.equal(mergeFaviconCandles(hours(0, 24), hours(29, 1)).length, 19)
})

test('the line rises with the price and stays inside the icon', () => {
  const rising = heights(Array.from({ length: 24 }, (_, index) => 50_000 + index * 40))
  assert.equal(rising.length, 24)
  assert.equal(rising[0], 48)
  assert.equal(rising.at(-1), 16)
})

test('tiny moves stay small and an unchanged price is a flat line', () => {
  const quiet = heights(Array.from({ length: 24 }, (_, index) => 50_000 + (index % 2) * 10))
  assert.ok(Math.max(...quiet) - Math.min(...quiet) <= 2)
  assert.deepEqual(new Set(heights(Array(24).fill(50_000))), new Set([32]))
})
