import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { readThemedRecord, writeThemedRecord } from '../lib/themeColors.ts'
import { applyTheme } from '../themeStorage.ts'
import { isUndoShortcut, restoreDrawing, takeDeletedDrawings } from './deletedDrawings.ts'

const memory = new Map<string, string>()
globalThis.localStorage = {
  get length() {
    return memory.size
  },
  key: (index: number) => [...memory.keys()][index] ?? null,
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
} as unknown as Storage
globalThis.document = {
  documentElement: {
    dataset: {},
    style: { setProperty: () => {}, removeProperty: () => '' },
    classList: { toggle: () => true },
  },
} as unknown as Document

const KEY = '0xdeck-widget-line-instances'
type Line = { id: string; displaySequence: number; startPrice: number; strokeColor: string }
const line = (id: string, displaySequence: number, strokeColor = '#111111'): Line => ({
  id,
  displaySequence,
  startPrice: 100 + displaySequence,
  strokeColor,
})

const read = () => readThemedRecord(KEY, 'a') as Line[]
const save = (next: Line[]) => writeThemedRecord(KEY, 'a', next)
const remove = (id: string) => {
  const before = read()
  const next = before.filter((item) => item.id !== id)
  const [deleted] = takeDeletedDrawings(KEY, 'a', before, next)
  save(next)
  return deleted
}
const undo = (deleted: ReturnType<typeof remove>) =>
  restoreDrawing(KEY, 'a', read(), deleted, save)

beforeEach(() => {
  memory.clear()
  applyTheme('black')
})

describe('deleted drawings', () => {
  it('come back as they were, at their place', () => {
    const before = [line('one', 1), line('two', 2, '#ff0000'), line('three', 3)]
    save(before)
    const deleted = remove('two')
    assert.deepEqual(read(), [before[0], before[2]])
    undo(deleted)
    assert.deepEqual(read(), before)
  })

  it('come back in the reverse order of their deletes', () => {
    const before = [line('one', 1), line('two', 2), line('three', 3)]
    save(before)
    const first = remove('one')
    const second = remove('two')
    undo(second)
    undo(first)
    assert.deepEqual(read(), before)
  })

  it('get a new number only when a newer drawing has theirs', () => {
    save([line('one', 1)])
    const deleted = remove('one')
    save([line('new', 1)])
    undo(deleted)
    assert.deepEqual(
      read().map(({ id, displaySequence }) => [id, displaySequence]),
      [
        ['one', 2],
        ['new', 1],
      ],
    )
  })

  it('are not added twice', () => {
    save([line('one', 1)])
    const deleted = remove('one')
    undo(deleted)
    undo(deleted)
    assert.equal(read().length, 1)
  })

  it('keep their colors of every theme when the theme changed in between', () => {
    save([line('one', 1, '#123456')])
    applyTheme('cream')
    save([line('one', 1, '#ff0000')])
    applyTheme('black')
    const deleted = remove('one')

    applyTheme('cream')
    undo(deleted)
    assert.equal(read()[0].strokeColor, '#ff0000')
    applyTheme('black')
    assert.equal(read()[0].strokeColor, '#123456')
  })

  it('keep the colors of the theme they were deleted in when another one never had its own', () => {
    save([line('one', 1, '#123456')])
    const deleted = remove('one')
    applyTheme('cream')
    undo(deleted)
    assert.equal(read()[0].strokeColor, '#123456')
    applyTheme('black')
    assert.equal(read()[0].strokeColor, '#123456')
  })

  it('takes only the undo combination', () => {
    const press = (over: object) =>
      isUndoShortcut({
        key: 'z',
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        ...over,
      })
    assert.equal(press({ metaKey: true }), true)
    assert.equal(press({ ctrlKey: true, key: 'Z' }), true)
    assert.equal(press({}), false)
    assert.equal(press({ metaKey: true, shiftKey: true }), false)
    assert.equal(press({ metaKey: true, key: 'x' }), false)
  })
})
