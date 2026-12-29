import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { firstFreePlace } from './placePanel.ts'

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
