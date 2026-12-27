import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { createPanelSettingStore } from './panelSettingStore.ts'

const KEY = 'panels'
const SHARED = 'shared'
const memory = new Map<string, string>()
let emitStorage: (key: string | null) => void = () => {}

const originalAdd = globalThis.addEventListener
globalThis.addEventListener = ((type: string, listener: (event: unknown) => void) => {
  if (type === 'storage') emitStorage = (key) => listener({ key })
  else originalAdd.call(globalThis, type, listener as EventListener)
}) as typeof globalThis.addEventListener

const sanitize = (value: unknown) => ({
  size: Number((value as { size?: unknown } | null)?.size ?? 1) || 1,
})
const createStore = () => createPanelSettingStore({ storageKey: KEY, sharedKey: SHARED, sanitize })
const stored = () => JSON.parse(memory.get(KEY) ?? 'null') as unknown

beforeEach(() => {
  memory.clear()
  globalThis.localStorage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
  } as unknown as Storage
})

describe('createPanelSettingStore', () => {
  it('starts every panel from the shared record and never writes it', () => {
    memory.set(SHARED, '{"size":5}')
    const store = createStore()
    assert.deepEqual([store.get('a'), store.get('b')], [{ size: 5 }, { size: 5 }])
    assert.equal(memory.has(KEY), false)
    store.set('a', { size: 7 })
    assert.deepEqual([store.get('a'), store.get('b')], [{ size: 7 }, { size: 5 }])
    assert.deepEqual(stored(), { a: { size: 7 } })
    assert.equal(memory.get(SHARED), '{"size":5}')
    assert.deepEqual(createStore().get('a'), { size: 7 })
  })

  it('keeps one object per panel until its value changes', () => {
    const store = createStore()
    const a = store.get('a')
    store.set('b', { size: 3 })
    assert.equal(store.get('a'), a)
  })

  it('keeps panels saved by another tab when it writes', () => {
    const store = createStore()
    store.get('a')
    memory.set(KEY, '{"other":{"size":9}}')
    store.set('a', { size: 2 })
    assert.deepEqual(stored(), { other: { size: 9 }, a: { size: 2 } })
  })

  it("adopts another tab's change for that panel only", () => {
    const store = createStore()
    let calls = 0
    const unsubscribe = store.subscribe(() => { calls += 1 })
    const b = store.get('b')
    store.get('a')
    memory.set(KEY, '{"a":{"size":4}}')
    emitStorage('unrelated')
    assert.equal(calls, 0)
    emitStorage(KEY)
    emitStorage(KEY)
    assert.equal(calls, 1)
    assert.deepEqual(store.get('a'), { size: 4 })
    assert.equal(store.get('b'), b)
    unsubscribe()
    store.set('a', { size: 6 })
    assert.equal(calls, 1)
  })

  it('survives broken records and missing storage', () => {
    memory.set(KEY, '{nope')
    memory.set(SHARED, '[')
    const store = createStore()
    assert.deepEqual(store.get('a'), { size: 1 })
    // @ts-expect-error simulate a host without localStorage
    delete globalThis.localStorage
    assert.deepEqual(store.set('a', { size: 8 }), { size: 8 })
    assert.deepEqual(store.get('a'), { size: 8 })
  })
})
