import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isIndicatorSupportedOnInterval } from '../market/indicators.ts'
import { sanitizeRollingVwapInstances } from '../market/rollingVwapInstances.ts'
import { firstVisitData, prepareFirstVisit } from './firstVisit.ts'
import { shouldOfferTour } from './tour.ts'
import { WORKSPACE_STORAGE_KEY, parseWorkspaceCollection } from './workspaceModel.ts'

function fakeStorage(initial: Record<string, string> = {}, failAt?: string) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    get length() {
      return data.size
    },
    key: (index: number) => [...data.keys()][index] ?? null,
    setItem(key: string, value: string) {
      if (key === failAt) throw new Error('full')
      data.set(key, value)
    },
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('prepareFirstVisit', () => {
  it('opens an empty workspace with the three examples next to it', () => {
    const storage = fakeStorage({ 'other-app': '1' })
    prepareFirstVisit(storage)
    const parsed = parseWorkspaceCollection(storage.data.get(WORKSPACE_STORAGE_KEY)!)!
    assert.equal(parsed.migrated, false)
    assert.equal(shouldOfferTour({ getItem: (key) => storage.data.get(key) ?? null }), true)
    assert.equal(parsed.collection.activeWorkspaceId, 'ws-1')
    assert.deepEqual(
      parsed.collection.workspaces.map(({ name, activePanels }) => [name, activePanels.length]),
      [[undefined, 0], ['BTC Perp VWAP', 3], ['BTC 15m Binary', 5], ['BTC Time Based VWAPs', 5]],
    )
  })

  it('changes nothing for somebody who was here before', () => {
    const storage = fakeStorage({ '0xdeck-theme': 'neutral' })
    prepareFirstVisit(storage)
    assert.deepEqual([...storage.data.keys()], ['0xdeck-theme'])
  })

  it('leaves nothing behind when the examples do not fit', () => {
    const storage = fakeStorage({}, WORKSPACE_STORAGE_KEY)
    prepareFirstVisit(storage)
    assert.equal(storage.data.size, 0)
  })
})

describe('the examples', () => {
  const data = Object.fromEntries(firstVisitData()
      .filter(([key]) => key !== '0xdeck-tour')
      .map(([key, value]) => [key, JSON.parse(value)]),
  )
  const workspaces = data[WORKSPACE_STORAGE_KEY].workspaces as {
    id: string
    layout: { i: string; x: number; y: number; w: number; h: number }[]
  }[]

  it('fill one screen without overlap', () => {
    for (const { layout } of workspaces) {
      for (const a of layout) {
        assert.ok(a.x + a.w <= 36 && a.y + a.h <= 38, a.i)
        for (const b of layout) {
          const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y
          assert.ok(a === b || apart, `${a.i} covers ${b.i}`)
        }
      }
    }
  })

  it('fill the whole width and height without gaps', () => {
    for (const { id, layout } of workspaces.slice(1)) {
      assert.equal(layout.reduce((area, { w, h }) => area + w * h, 0), 36 * 38, id)
    }
  })

  it('has a guide for every note and settings only for panels that exist', () => {
    const panels = workspaces.flatMap(({ layout }) => layout.map(({ i }) => i))
    assert.equal(new Set(panels).size, panels.length)
    for (const { id, layout } of workspaces) {
      const hasNotes = layout.some(({ i }) => i.startsWith('notes-'))
      assert.equal(`0xdeck-notes:${id}` in data, hasNotes, id)
    }
    for (const [key, value] of Object.entries(data)) {
      if (!key.startsWith('0xdeck-widget-')) continue
      for (const panelId of Object.keys(value as object)) assert.ok(panels.includes(panelId), key)
    }
  })

  it('shows each VWAP period on an interval that supports it', () => {
    const intervals = data['0xdeck-widget-market-intervals']
    const indicators = data['0xdeck-widget-market-indicators']
    const shown = workspaces[3].layout
      .filter(({ i }) => i.startsWith('btc-perpetual-chart-'))
      .map(({ i }) => {
        assert.ok(isIndicatorSupportedOnInterval(indicators[i][0], intervals[i]), i)
        return [intervals[i], ...indicators[i]]
      })
    assert.deepEqual(shown, [
      ['30m', 'daily-vwap'],
      ['1d', 'monthly-vwap'],
      ['4h', 'weekly-vwap'],
      ['1d', 'quarterly-vwap'],
      ['1w', 'yearly-vwap'],
    ])
  })

  it('has a Rolling VWAP with bands', () => {
    const [list] = Object.values(data['0xdeck-widget-rolling-vwap-instances'])
    const [instance] = sanitizeRollingVwapInstances(list)
    assert.equal(instance.enabled, true)
    assert.equal(instance.settings.multipliers.multiplier2, 2)
  })
})
