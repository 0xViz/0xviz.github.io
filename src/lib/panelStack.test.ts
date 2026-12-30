import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import {
  completeStack,
  loadPanelStacks,
  PANEL_STACK_STORAGE_KEY,
  panelsAbove,
  raisePanel,
  savePanelStack,
} from './panelStack.ts'

describe('panel stack', () => {
  it('puts new panels on top and keeps the place of closed ones', () => {
    assert.deepEqual(completeStack(['closed', 'b'], ['a', 'b']), ['closed', 'b', 'a'])
    assert.deepEqual(panelsAbove(['b', 'closed'], ['a', 'b'], 'b'), ['a'])
  })

  it('puts a panel back below what was above it', () => {
    const above = panelsAbove(['x', 'chart', 'note'], ['x', 'chart', 'note'], 'chart')
    const raised = raisePanel(['x', 'chart', 'note'], 'chart')
    assert.deepEqual(raised, ['x', 'note', 'chart'])
    assert.deepEqual(raisePanel(raised, 'chart', above), ['x', 'chart', 'note'])
    // The panel above it was closed for good in the meantime.
    assert.deepEqual(raisePanel(['x', 'chart'], 'chart', above), ['x', 'chart'])
  })

  describe('stored', () => {
    const original = globalThis.localStorage
    beforeEach(() => {
      const values = new Map<string, string>()
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
          getItem: (key: string) => values.get(key) ?? null,
          setItem: (key: string, value: string) => values.set(key, value),
        },
      })
    })
    afterEach(() => {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: original })
    })

    it('saves each workspace on its own and survives damaged data', () => {
      savePanelStack('ws-1', ['a', 'b'])
      savePanelStack('ws-2', ['c'])
      assert.deepEqual(loadPanelStacks(), { 'ws-1': ['a', 'b'], 'ws-2': ['c'] })
      localStorage.setItem(PANEL_STACK_STORAGE_KEY, '{"ws-1":["a",3,"a"],"ws-2":"x"}')
      assert.deepEqual(loadPanelStacks(), { 'ws-1': ['a'] })
      localStorage.setItem(PANEL_STACK_STORAGE_KEY, '{')
      assert.deepEqual(loadPanelStacks(), {})
    })
  })
})
