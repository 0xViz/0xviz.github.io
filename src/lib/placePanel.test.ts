import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { firstFreePlace, nearestFreePlace } from './placePanel.ts'

const item = (i: string, x: number, y: number, w: number, h: number) => ({ i, x, y, w, h })
const chart = { w: 18, h: 18 }

describe('firstFreePlace', () => {
  it('puts two charts side by side and the third below them', () => {
    const first = { i: 'a', ...chart, ...firstFreePlace([], chart, 36, 0) }
    const second = { i: 'b', ...chart, ...firstFreePlace([first], chart, 36, 0) }
    assert.deepEqual([first.x, first.y, second.x, second.y], [0, 0, 18, 0])
    assert.deepEqual(firstFreePlace([first, second], chart, 36, 0), { x: 0, y: 18 })
  })

  it('uses the first gap that is large enough', () => {
    const layout = [item('a', 0, 0, 24, 32), item('b', 24, 0, 12, 10), item('c', 0, 32, 36, 5)]
    assert.deepEqual(firstFreePlace(layout, { w: 12, h: 18 }, 36, 0), { x: 24, y: 10 })
    assert.deepEqual(firstFreePlace(layout, chart, 36, 0), { x: 0, y: 37 })
  })

  it('never goes above the given row, also far below every panel', () => {
    assert.deepEqual(firstFreePlace([item('a', 0, 0, 36, 5)], chart, 36, 40), { x: 0, y: 40 })
    assert.deepEqual(firstFreePlace([item('a', 0, 30, 36, 5)], chart, 36, 20), { x: 0, y: 35 })
  })
})

describe('nearestFreePlace', () => {
  const button = item('button', 10, 20, 1, 2)
  const card = { w: 6, h: 9 }

  it('opens right of the button and level with it, at the right edge on its left', () => {
    assert.deepEqual(nearestFreePlace([button], card, 36, button), { x: 11, y: 20 })
    const last = item('button', 35, 20, 1, 2)
    assert.deepEqual(nearestFreePlace([last], card, 36, last), { x: 29, y: 20 })
  })

  it('takes the closest gap and covers nothing', () => {
    const right = item('a', 11, 10, 25, 30)
    assert.deepEqual(nearestFreePlace([button, right], card, 36, button), { x: 4, y: 20 })
    const chart = item('b', 0, 10, 36, 20)
    assert.deepEqual(nearestFreePlace([button, chart], card, 36, button), { x: 10, y: 30 })
  })
})
