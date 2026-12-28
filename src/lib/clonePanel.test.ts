import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { copyPanelSettings, placeClone, type PanelSettingsStorage } from './clonePanel.ts'

function memoryStorage(entries: Record<string, string>, failOnWrite = Infinity) {
  const map = new Map(Object.entries(entries))
  let writes = 0
  const storage: PanelSettingsStorage = {
    get length() {
      return map.size
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      writes += 1
      if (writes === failOnWrite) throw new Error('quota')
      map.set(key, value)
    },
  }
  return { storage, entries: () => Object.fromEntries(map) }
}

describe('copyPanelSettings', () => {
  it('copies every per-panel record and leaves everything else alone', () => {
    const { storage, entries } = memoryStorage({
      '0xdeck-widget-market-intervals': '{"a":"15m","b":"1h"}',
      '0xdeck-widget-line-instances': '{"a":[{"id":"l1"}]}',
      '0xdeck-widget-market-exchanges': '{"b":"hyperliquid"}',
      '0xdeck-widget-broken': '{oops',
      '0xdeck-theme': 'black',
      other: '{"a":1}',
    })
    assert.equal(copyPanelSettings(storage, 'a', 'c'), true)
    assert.deepEqual(entries(), {
      '0xdeck-widget-market-intervals': '{"a":"15m","b":"1h","c":"15m"}',
      '0xdeck-widget-line-instances': '{"a":[{"id":"l1"}],"c":[{"id":"l1"}]}',
      '0xdeck-widget-market-exchanges': '{"b":"hyperliquid"}',
      '0xdeck-widget-broken': '{oops',
      '0xdeck-theme': 'black',
      other: '{"a":1}',
    })
  })

  it('puts everything back when a write fails', () => {
    const before = { '0xdeck-widget-x': '{"a":1}', '0xdeck-widget-y': '{"a":2}' }
    const { storage, entries } = memoryStorage(before, 2)
    assert.equal(copyPanelSettings(storage, 'a', 'c'), false)
    assert.deepEqual(entries(), before)
  })
})

describe('placeClone', () => {
  const source = { i: 'a', x: 6, y: 0, w: 12, h: 10, minW: 9 }

  it('goes directly below the source with the same size', () => {
    assert.deepEqual(placeClone([source], source, 'c', 36), { ...source, i: 'c', y: 10 })
  })

  it('moves sideways when the space below is taken', () => {
    const below = { i: 'b', x: 0, y: 10, w: 20, h: 10 }
    assert.deepEqual(placeClone([source, below], source, 'c', 36), {
      ...source,
      i: 'c',
      x: 20,
      y: 10,
    })
  })

  it('goes below everything when no gap is large enough', () => {
    const below = { i: 'b', x: 0, y: 12, w: 36, h: 10 }
    assert.deepEqual(placeClone([source, below], source, 'c', 36), { ...source, i: 'c', y: 22 })
  })
})
