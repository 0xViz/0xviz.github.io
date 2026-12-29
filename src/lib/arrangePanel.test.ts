import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { arrangePanel, arrangeStepForKey, scrollTopToShow } from './arrangePanel.ts'

const RECT = { x: 3, y: 5, w: 14, h: 20 }
const NO_KEYS = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false }

describe('arrangeStepForKey', () => {
  it('moves with the arrow keys and resizes with Shift', () => {
    assert.deepEqual(arrangeStepForKey({ ...NO_KEYS, key: 'ArrowUp' }), { action: 'move', direction: 'up' })
    assert.deepEqual(arrangeStepForKey({ ...NO_KEYS, key: 'ArrowLeft', shiftKey: true }), {
      action: 'resize',
      direction: 'left',
    })
  })

  it('leaves other keys and browser shortcuts alone', () => {
    assert.equal(arrangeStepForKey({ ...NO_KEYS, key: 'a' }), null)
    assert.equal(arrangeStepForKey({ ...NO_KEYS, key: 'ArrowLeft', metaKey: true }), null)
  })
})

describe('arrangePanel', () => {
  it('moves one step and stops at the edges of the grid', () => {
    assert.deepEqual(arrangePanel(RECT, 'move', 'right', 36, {}), { ...RECT, x: 4 })
    assert.deepEqual(arrangePanel({ ...RECT, x: 22 }, 'move', 'right', 36, {}), { ...RECT, x: 22 })
    assert.deepEqual(arrangePanel({ ...RECT, x: 0 }, 'move', 'left', 36, {}), { ...RECT, x: 0 })
    assert.deepEqual(arrangePanel({ ...RECT, y: 0 }, 'move', 'up', 36, {}), { ...RECT, y: 0 })
  })

  it('resizes within the limits of the panel and the grid', () => {
    assert.deepEqual(arrangePanel(RECT, 'resize', 'down', 36, {}), { ...RECT, h: 21 })
    assert.deepEqual(arrangePanel(RECT, 'resize', 'left', 36, { minW: 14 }), RECT)
    assert.deepEqual(arrangePanel(RECT, 'resize', 'up', 36, { minH: 20 }), RECT)
    assert.deepEqual(arrangePanel({ ...RECT, x: 22 }, 'resize', 'right', 36, {}), { ...RECT, x: 22 })
  })

  it('does not jump when the panel is already smaller than its limit', () => {
    assert.deepEqual(arrangePanel(RECT, 'resize', 'left', 36, { minW: 16 }), RECT)
    assert.deepEqual(arrangePanel(RECT, 'resize', 'down', 36, { minW: 16 }), { ...RECT, h: 21 })
  })
})

describe('scrollTopToShow', () => {
  const show = (y: number, h: number, scrollTop: number, edge: 'top' | 'bottom' = 'top') =>
    scrollTopToShow({ x: 0, y, w: 5, h }, edge, scrollTop, 900, 80)

  it('does not scroll while the panel is in view', () => {
    assert.equal(show(5, 20, 0), 0)
    assert.equal(show(20, 10, 200), 200)
  })

  it('scrolls just far enough up or down', () => {
    assert.equal(show(10, 10, 500), 190)
    assert.equal(show(50, 10, 0), 60 * 19 + 16 - 820)
  })

  it('shows the edge that changes when the panel is taller than the view', () => {
    assert.equal(show(10, 60, 0, 'top'), 190)
    assert.equal(show(10, 60, 0, 'bottom'), 70 * 19 + 16 - 820)
  })
})
