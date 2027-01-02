import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import {
  loadWidgetLineInstances,
  saveWidgetLineInstances,
  WIDGET_LINE_INSTANCES_STORAGE_KEY,
} from '../lineInstancesStorage.ts'
import type { LineInstance } from '../market/lineInstances.ts'
import { createBackup, keepDamagedData, parseBackup, restoreBackup } from './appBackup.ts'
import {
  failedStorageWrites,
  freezeStorageWrites,
  hasFailedWrites,
  writeStorage,
  writeStorageOrThrow,
} from './browserStorage.ts'
import { forgetClosedPanel, loadClosedPanels, rememberClosedPanel } from './closedPanels.ts'
import { mergeInstances } from './instanceMerge.ts'

let data: Map<string, string>
let capacity: number

const storage = {
  get length() {
    return data.size
  },
  key: (index: number) => [...data.keys()][index] ?? null,
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => {
    let size = value.length
    for (const [other, stored] of data) if (other !== key) size += stored.length
    if (size > capacity) throw new Error('QuotaExceededError')
    data.set(key, value)
  },
  removeItem: (key: string) => void data.delete(key),
}

const workspace = (id: string) =>
  JSON.stringify({
    version: 2,
    activeWorkspaceId: id,
    workspaces: [{ id, activePanels: [], layout: [], gridVersion: 3 }],
  })

beforeEach(() => {
  data = new Map()
  capacity = Infinity
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
})

afterEach(() => {
  freezeStorageWrites(false)
  for (const key of [...failedStorageWrites().keys()]) writeStorage(key, '')
  Reflect.deleteProperty(globalThis, 'localStorage')
})

describe('failed saves', () => {
  it('are reported until that key is saved', () => {
    capacity = 3
    assert.throws(() => writeStorageOrThrow('0xdeck-a', 'long value'))
    writeStorage('0xdeck-b', 'ok')
    assert.equal(hasFailedWrites(), true)
    writeStorage('0xdeck-a', 'x')
    assert.equal(hasFailedWrites(), false)
  })

  it('are part of the backup', () => {
    data.set('0xdeck-a', 'old')
    capacity = 3
    writeStorage('0xdeck-a', 'unsaved')
    assert.deepEqual(parseBackup(createBackup(storage, new Date())), { '0xdeck-a': 'unsaved' })
  })
})

describe('backup', () => {
  it('restores every key of the app and nothing else', () => {
    data.set('0xdeck-workspace', workspace('ws-1'))
    data.set('0xdeck-theme', 'cream')
    data.set('0xdeck-some-future-setting', '{}')
    data.set('other-app', 'private')
    const backup = createBackup(storage, new Date())
    assert.equal(backup.includes('private'), false)

    data.set('0xdeck-workspace', workspace('ws-9'))
    data.set('0xdeck-newer', '{}')
    assert.equal(restoreBackup(storage, parseBackup(backup)!), true)
    data.delete('0xdeck-restored-at')
    assert.deepEqual(Object.fromEntries(data), {
      'other-app': 'private',
      '0xdeck-workspace': workspace('ws-1'),
      '0xdeck-theme': 'cream',
      '0xdeck-some-future-setting': '{}',
    })
    // The page still holds the old data until it reloads.
    writeStorage('0xdeck-theme', 'black')
    assert.equal(data.get('0xdeck-theme'), 'cream')
  })

  it('puts everything back when the backup does not fit', () => {
    data.set('0xdeck-a', 'one')
    data.set('0xdeck-b', 'two')
    capacity = 40
    assert.equal(restoreBackup(storage, { '0xdeck-a': 'x', '0xdeck-c': 'x'.repeat(50) }), false)
    data.delete('0xdeck-restored-at')
    assert.deepEqual(Object.fromEntries(data), { '0xdeck-a': 'one', '0xdeck-b': 'two' })
    writeStorage('0xdeck-a', 'still saving')
    assert.equal(data.get('0xdeck-a'), 'still saving')
  })

  it('rejects other files', () => {
    const file = (value: unknown) => JSON.stringify({ type: '0xviz-backup', version: 1, data: value })
    for (const text of [
      '',
      'null',
      '{}',
      file(null),
      file({}),
      file({ 'other-app': 'x' }),
      file({ '0xdeck-a': 1 }),
      file({ '0xdeck-workspace': 'broken' }),
    ]) {
      assert.equal(parseBackup(text), null, text)
    }
  })
})

describe('damaged data', () => {
  it('is copied once, before anything overwrites it', () => {
    data.set('0xdeck-workspace', '{"workspaces":[')
    data.set('0xdeck-widget-line-instances', '{"a":')
    data.set('0xdeck-theme', 'cream')
    data.set('0xdeck-tour', 'closed')
    assert.equal(keepDamagedData(storage), true)
    assert.equal(data.get('0xdeck-damaged:0xdeck-workspace'), '{"workspaces":[')
    assert.equal(data.get('0xdeck-damaged:0xdeck-widget-line-instances'), '{"a":')
    assert.equal(data.has('0xdeck-damaged:0xdeck-theme'), false)
    assert.equal(data.has('0xdeck-damaged:0xdeck-tour'), false)
    assert.equal(keepDamagedData(storage), false)

    data.set('0xdeck-workspace', 'broken again')
    assert.equal(keepDamagedData(storage), true)
    assert.equal(data.get('0xdeck-damaged:0xdeck-workspace'), '{"workspaces":[')
    assert.equal(data.get('0xdeck-damaged:0xdeck-workspace:2'), 'broken again')
  })
})

describe('closed panels', () => {
  it('are listed per workspace, the last closed one first', () => {
    const item = (i: string) => ({ i, x: 0, y: 1, w: 2, h: 3 })
    rememberClosedPanel('ws-1', item('a'))
    rememberClosedPanel('ws-2', item('b'))
    rememberClosedPanel('ws-1', item('c'))
    assert.deepEqual(loadClosedPanels('ws-1').map((panel) => panel.item), [item('c'), item('a')])
    forgetClosedPanel('c')
    assert.deepEqual(loadClosedPanels('ws-1').map((panel) => panel.item.i), ['a'])
  })
})

describe('drawings of one chart in two tabs', () => {
  it('merges by what this tab changed', () => {
    const item = (id: string, v = 0) => ({ id, v })
    const before = new Map(
      ['same', 'mine', 'theirs', 'gone-here', 'gone-there'].map((id) => [
        id,
        JSON.stringify(item(id)),
      ]),
    )
    const next = [item('same'), item('mine', 1), item('theirs'), item('gone-there'), item('new')]
    const stored = [item('same'), item('mine'), item('theirs', 2), item('gone-here'), item('added')]
    assert.deepEqual(mergeInstances(before, next, stored), [
      item('same'),
      item('mine', 1),
      item('theirs', 2),
      item('new'),
      item('added'),
    ])
  })

  it('keeps a line another tab drew, also over several saves', () => {
    const line = (id: string): LineInstance =>
      ({
        id,
        timeA: 1_795_000_000,
        priceA: 80_000,
        timeB: 1_795_090_000,
        priceB: 81_000,
        displaySequence: 1,
      })
    saveWidgetLineInstances('p', [line('line-a')])
    const [a] = loadWidgetLineInstances('p')
    assert.ok(a, 'fixture is a valid line')

    const all = JSON.parse(data.get(WIDGET_LINE_INSTANCES_STORAGE_KEY)!)
    all.p.push({ ...all.p[0], id: 'line-other' })
    data.set(WIDGET_LINE_INSTANCES_STORAGE_KEY, JSON.stringify(all))

    saveWidgetLineInstances('p', [a, { ...a, id: 'line-b' }])
    saveWidgetLineInstances('p', [{ ...a, id: 'line-b' }])
    assert.deepEqual(
      loadWidgetLineInstances('p').map((item) => item.id).sort(),
      ['line-b', 'line-other'],
    )
  })
})
