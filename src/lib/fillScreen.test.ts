import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  FILLED_PANELS_STORAGE_KEY,
  fillScreenRect,
  loadFilledPanel,
  saveFilledPanel,
  toggleFilled,
} from './fillScreen.ts'

const memory = new Map<string, string>()
globalThis.localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
} as unknown as Storage

beforeEach(() => memory.clear())

const SMALL = { x: 4, y: 6, w: 12, h: 10 }

describe('fill screen', () => {
  it('stays on its screen with about 16px above and below, at every window height', () => {
    for (let height = 400; height <= 1600; height += 7) {
      for (const screen of [0, 1, 4, 8]) {
        const { x, y, w, h } = fillScreenRect(height, screen, 36)
        assert.deepEqual([x, w], [0, 36])
        const above = 16 + y * 19 - screen * height
        const below = (screen + 1) * height - (16 + (y + h) * 19 - 8)
        assert.ok(Math.abs(above - 16) <= 9.5, `above ${above}`)
        assert.ok(Math.abs(below - 16) <= 9.5, `below ${below}`)
      }
    }
    assert.equal(fillScreenRect(900, 0, 36).y, 0)
    assert.equal(fillScreenRect(200, 0, 36, 12).h, 12)
  })

  it('goes back to the place from before', () => {
    const target = fillScreenRect(900, 1, 36)
    const filled = toggleFilled(SMALL, target, undefined)
    assert.deepEqual(filled.rect, target)
    // Also after the window got another height.
    const back = toggleFilled(filled.rect, fillScreenRect(700, 1, 36), filled.remember)
    assert.deepEqual(back, { rect: SMALL, remember: undefined })
  })

  it('fills again after the filled panel was moved, and remembers the new place', () => {
    const target = fillScreenRect(900, 0, 36)
    const { remember } = toggleFilled(SMALL, target, undefined)
    const moved = { ...target, w: 20 }
    assert.deepEqual(toggleFilled(moved, target, remember).remember, { before: moved, filled: target })
  })

  it('stores one record per panel and ignores a broken one', () => {
    const record = { before: SMALL, filled: fillScreenRect(900, 0, 36) }
    saveFilledPanel('a', record)
    assert.deepEqual(loadFilledPanel('a'), record)
    assert.equal(loadFilledPanel('b'), undefined)
    saveFilledPanel('a', undefined)
    assert.equal(loadFilledPanel('a'), undefined)
    memory.set(FILLED_PANELS_STORAGE_KEY, '{"a":{"before":{"x":-1},"filled":null}}')
    assert.equal(loadFilledPanel('a'), undefined)
  })
})
