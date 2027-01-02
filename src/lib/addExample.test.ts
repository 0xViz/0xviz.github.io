import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { copyExample } from './addExample.ts'
import { EXAMPLE_WORKSPACES } from './firstVisit.ts'

const INTERVALS = '0xdeck-widget-market-intervals'
const INDICATORS = '0xdeck-widget-market-indicators'
const TIME_VWAPS = 'ws-example-time-vwaps'

function memoryStorage(entries: Record<string, string> = {}, failOnWrite = Infinity) {
  const map = new Map(Object.entries(entries))
  let writes = 0
  return {
    entries: () => Object.fromEntries(map),
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes += 1
      if (writes === failOnWrite) throw new Error('quota')
      map.set(key, value)
    },
    removeItem: (key: string) => void map.delete(key),
  }
}

const newId = (id: string) => `${id}-new`

describe('copyExample', () => {
  it('adds the settings of the copy and keeps those of other panels', () => {
    const storage = memoryStorage({ [INTERVALS]: '{"mine":"5m"}', '0xdeck-theme': 'black' })
    const copy = copyExample(storage, TIME_VWAPS, 'ws-new', newId)!
    const intervals = JSON.parse(storage.entries()[INTERVALS])
    const indicators = JSON.parse(storage.entries()[INDICATORS])

    assert.equal(copy.id, 'ws-new')
    assert.equal(copy.name, 'BTC Time Based VWAPs')
    assert.deepEqual(copy.layout.map((item) => (item as { i: string }).i), copy.activePanels)
    assert.equal(intervals.mine, '5m')
    assert.deepEqual(
      copy.activePanels.map((id) => [intervals[id], ...indicators[id]]),
      [
        ['30m', 'daily-vwap'],
        ['1d', 'monthly-vwap'],
        ['4h', 'weekly-vwap'],
        ['1d', 'quarterly-vwap'],
        ['1w', 'yearly-vwap'],
      ],
    )
    // Nothing of the other examples, and no workspace: the app saves that itself.
    assert.equal(Object.keys(intervals).length, 6)
    assert.deepEqual(Object.keys(storage.entries()).sort(), ['0xdeck-theme', INDICATORS, INTERVALS].sort())
  })

  it('gives every example its note under the id of the copy', () => {
    for (const { id, layout } of EXAMPLE_WORKSPACES) {
      const storage = memoryStorage()
      assert.ok(copyExample(storage, id, 'ws-new', newId))
      const hasNotes = layout.some(({ i }) => i.startsWith('notes-'))
      assert.equal('0xdeck-notes:ws-new' in storage.entries(), hasNotes, id)
      assert.equal(`0xdeck-notes:${id}` in storage.entries(), false, id)
    }
  })

  it('puts everything back when a write fails', () => {
    const before = { [INTERVALS]: '{"mine":"5m"}' }
    for (const failOnWrite of [1, 2, 3, 4]) {
      const storage = memoryStorage(before, failOnWrite)
      assert.equal(copyExample(storage, 'ws-example-vwap', 'ws-new', newId), null)
      assert.deepEqual(storage.entries(), before)
    }
  })

  it('never overwrites settings it cannot read', () => {
    const before = { [INDICATORS]: '{oops' }
    const storage = memoryStorage(before)
    assert.equal(copyExample(storage, TIME_VWAPS, 'ws-new', newId), null)
    assert.deepEqual(storage.entries(), before)
  })

  it('knows only the examples', () => {
    const storage = memoryStorage()
    assert.equal(copyExample(storage, 'ws-1', 'ws-new', newId), null)
    assert.equal(copyExample(storage, TIME_VWAPS, 'ws-new', () => undefined), null)
    assert.deepEqual(storage.entries(), {})
  })
})
