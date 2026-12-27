import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { previewSettings, saveSetting } from './settingsPreview.ts'

function createSetting(initial: string) {
  const setting = { value: initial, stored: initial, writes: 0 }
  const set = (next: string) => {
    const previous = setting.value
    setting.value = next
    saveSetting(
      () => {
        setting.stored = next
        setting.writes += 1
      },
      () => set(previous),
    )
  }
  return { setting, set }
}

describe('previewSettings', () => {
  it('shows a change without writing it and puts the old value back', () => {
    const { setting, set } = createSetting('white')
    const undo = previewSettings(() => {
      set('red')
      set('blue')
    })
    assert.deepEqual(setting, { value: 'blue', stored: 'white', writes: 0 })
    undo()
    undo()
    assert.deepEqual(setting, { value: 'white', stored: 'white', writes: 0 })
  })

  it('writes normally outside a preview, also after a preview that threw', () => {
    const { setting, set } = createSetting('white')
    assert.throws(() =>
      previewSettings(() => {
        throw new Error('broken')
      }),
    )
    set('green')
    assert.deepEqual(setting, { value: 'green', stored: 'green', writes: 1 })
  })
})
