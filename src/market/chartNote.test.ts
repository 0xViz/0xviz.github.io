import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { copyPanelSettings } from '../lib/clonePanel.ts'
import {
  CHART_NOTE_DEFAULT_SIZE,
  CHART_NOTE_MIN_SIZE,
  CHART_NOTE_STORAGE_KEY,
  sanitizeChartNote,
} from './chartNote.ts'

describe('chart note', () => {
  it('falls back per field', () => {
    assert.deepEqual(sanitizeChartNote(null), { text: '', ...CHART_NOTE_DEFAULT_SIZE })
    assert.deepEqual(sanitizeChartNote({ text: 'hi', width: 3, height: 'x' }), {
      text: 'hi',
      width: CHART_NOTE_MIN_SIZE.width,
      height: CHART_NOTE_DEFAULT_SIZE.height,
    })
  })

  it('is not copied to a cloned chart', () => {
    const value = '{"a":{"text":"mine"}}'
    const map = new Map([[CHART_NOTE_STORAGE_KEY, value]])
    const storage = {
      length: map.size,
      key: (index: number) => [...map.keys()][index] ?? null,
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, next: string) => void map.set(key, next),
    }
    assert.equal(copyPanelSettings(storage, 'a', 'b'), true)
    assert.equal(map.get(CHART_NOTE_STORAGE_KEY), value)
  })
})
