import assert from 'node:assert/strict'
import { test } from 'node:test'
import { movePaneBorder } from './paneResize.ts'

test('a border moves height between its two panes only', () => {
  assert.deepEqual(movePaneBorder([300, 60, 60], 1, -20), [280, 80, 60])
  assert.deepEqual(movePaneBorder([300, 60, 60], 2, 10), [300, 70, 50])
})

test('no pane gets smaller than its minimum', () => {
  assert.deepEqual(movePaneBorder([300, 60, 60], 1, 500), [324, 36, 60])
  assert.deepEqual(movePaneBorder([300, 60, 60], 1, -500), [80, 280, 60])
  assert.deepEqual(movePaneBorder([300, 30, 60], 1, 5), [300, 30, 60])
})
