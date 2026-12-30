import assert from 'node:assert/strict'
import test from 'node:test'
import { STAT_TREND_SECONDS } from './statTrend.ts'
import { nearestPlaced, placeTrend, trendPath } from './statTrendGeometry.ts'

const point = (time: number, value: number) => ({ time, value })

test('the window spans the width and the range spans the height', () => {
  const placed = placeTrend([point(0, 10), point(STAT_TREND_SECONDS, 20)], 206, 62)
  assert.deepEqual(placed.map(({ x, y }) => [x, y]), [[0, 56], [200, 6]])
})

test('an unchanged value is a flat line in the middle, however small it is', () => {
  const placed = placeTrend([point(0, 1e-9), point(60, 1e-9)], 206, 62)
  assert.deepEqual(placed.map(({ y }) => y), [31, 31])
  assert.doesNotMatch(trendPath(placed), /NaN|Infinity/)
})

test('no size or no points draws nothing', () => {
  assert.deepEqual(placeTrend([], 200, 50), [])
  assert.deepEqual(placeTrend([point(0, 1)], 0, 0), [])
  assert.equal(trendPath(placeTrend([point(0, 1)], 200, 50)), '')
})

test('the curve stays between the two prices of every step', () => {
  const values = [5, 5, 90, 88, 10, 11, 60, 0]
  const placed = placeTrend(values.map((value, i) => point(i * 60, value)), 200, 60)
  const curves = trendPath(placed).split('C').slice(1)
  assert.equal(curves.length, values.length - 1)
  curves.forEach((curve, i) => {
    const low = Math.min(placed[i].y, placed[i + 1].y) - 0.1
    const high = Math.max(placed[i].y, placed[i + 1].y) + 0.1
    for (const pair of curve.split(' ')) {
      const y = Number(pair.split(',')[1])
      assert.ok(y >= low && y <= high, `step ${i}: ${y} is outside ${low}–${high}`)
    }
  })
})

test('hovering picks the closest point', () => {
  const placed = placeTrend([point(0, 1), point(1800, 2), point(3600, 3)], 206, 60)
  assert.equal(nearestPlaced(placed, 120)?.point.value, 2)
  assert.equal(nearestPlaced(placed, 999)?.point.value, 3)
  assert.equal(nearestPlaced([], 5), null)
})

test('a frame fixes both axes, whatever the values are', () => {
  const placed = placeTrend(
    [{ time: 100, value: 50 }, { time: 150, value: 100 }],
    106,
    112,
    { from: 100, to: 200, min: 0, max: 100 },
  )
  assert.deepEqual(placed.map(({ x, y }) => [x, y]), [[0, 56], [50, 6]])
})
