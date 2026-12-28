import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import {
  deleteUnreadableNotes,
  loadNotesWorkspace,
  notesStorageKey,
  readStoredNotes,
  readUnreadableNotes,
  saveNotesWorkspace,
  type NotesWorkspace,
} from '../notesStorage.ts'
import { parseNotesBackup, serializeNotesBackup } from './notesBackup.ts'
import { createNotesSession, type NotesSession } from './notesSession.ts'

let data: Map<string, string>
let full: boolean
let sessions: NotesSession[]
const originalFetch = globalThis.fetch

function library(...ids: string[]): NotesWorkspace {
  return {
    files: ids.map((id) => ({ id, name: `${id}.md`, source: 'local' })),
    contents: Object.fromEntries(ids.map((id) => [id, `# ${id}`])),
    activeId: ids[0]!,
    openIds: ids,
  }
}

function open(initial: NotesWorkspace): NotesSession {
  const session = createNotesSession('ws-1', initial)
  sessions.push(session)
  return session
}

const contents = (session: NotesSession) => session.getSnapshot().workspace.contents
const stored = () => readStoredNotes('ws-1')!

beforeEach(() => {
  data = new Map()
  full = false
  sessions = []
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (full) throw new Error('QuotaExceededError')
        data.set(key, value)
      },
      removeItem: (key: string) => data.delete(key),
    },
  })
  globalThis.fetch = (async () => new Response('# seed')) as typeof fetch
})

afterEach(() => {
  for (const session of sessions) session.dispose()
  globalThis.fetch = originalFetch
  Reflect.deleteProperty(globalThis, 'localStorage')
})

describe('notes session', () => {
  it('applies an edit to what another tab stored meanwhile', () => {
    saveNotesWorkspace(library('a', 'b'), 'ws-1')
    const session = open(library('a', 'b'))
    // Another tab, whose storage event has not arrived here yet.
    const other = library('a', 'b', 'c')
    other.contents.b = '# edited elsewhere'
    saveNotesWorkspace(other, 'ws-1')

    session.updateContent('a', '# edited here')

    assert.deepEqual(stored().contents, { a: '# edited here', b: '# edited elsewhere', c: '# c' })
    assert.deepEqual(contents(session), stored().contents)
  })

  it('shares notes between two panels but keeps the active note of each', () => {
    saveNotesWorkspace(library('a', 'b'), 'ws-1')
    const first = open(library('a', 'b'))
    const second = open(library('a', 'b'))
    second.activate('b')
    first.updateContent('a', '# from first')

    assert.equal(contents(second).a, '# from first')
    assert.equal(first.getSnapshot().workspace.activeId, 'a')
    assert.equal(second.getSnapshot().workspace.activeId, 'b')
  })

  it('keeps the text of a note that is deleted elsewhere while it is written', () => {
    saveNotesWorkspace(library('a', 'b'), 'ws-1')
    const session = open(library('a', 'b'))
    saveNotesWorkspace(library('b'), 'ws-1')
    session.updateContent('a', '# still writing')
    assert.deepEqual(stored().contents, { b: '# b', a: '# still writing' })
    assert.equal(session.getSnapshot().workspace.activeId, 'a')
  })

  it('reports a failed save and saves every change once there is room', () => {
    saveNotesWorkspace(library('a', 'b'), 'ws-1')
    const session = open(library('a', 'b'))
    full = true
    session.updateContent('a', '# one')
    session.createNote()
    session.deleteNote('b')
    assert.equal(session.getSnapshot().saveFailed, true)
    assert.equal(contents(session).a, '# one')
    assert.equal(stored().contents.a, '# a')

    full = false
    session.updateContent('a', '# two')
    assert.equal(session.getSnapshot().saveFailed, false)
    assert.equal(stored().contents.a, '# two')
    assert.equal(stored().files.length, 2)
    assert.equal('b' in stored().contents, false)
  })

  it('deletes only the chosen note', () => {
    saveNotesWorkspace(library('a', 'b'), 'ws-1')
    const session = open(library('a', 'b'))
    session.deleteNote('a')
    assert.deepEqual(stored().contents, { b: '# b' })
  })

  it('still has the notes when the storage was cleared under it', () => {
    const session = open(library('a', 'b'))
    session.updateContent('a', '# again')
    assert.deepEqual(stored().contents, { a: '# again', b: '# b' })
  })
})

describe('unreadable notes', () => {
  for (const raw of ['{"files":[', '{"files":[],"contents":{},"activeId":"a"}']) {
    it(`keeps a copy before the seed replaces ${raw}`, async () => {
      data.set(notesStorageKey('ws-1'), raw)
      await loadNotesWorkspace('ws-1')
      assert.deepEqual(readUnreadableNotes('ws-1'), [raw])
      assert.ok(readStoredNotes('ws-1'))
      deleteUnreadableNotes('ws-1')
      assert.deepEqual(readUnreadableNotes('ws-1'), [])
    })
  }

  it('leaves the original alone when there is no room for a copy', async () => {
    data.set(notesStorageKey('ws-1'), 'broken')
    full = true
    await assert.rejects(loadNotesWorkspace('ws-1'), /Nothing was changed/)
    assert.equal(data.get(notesStorageKey('ws-1')), 'broken')
  })
})

describe('notes backup', () => {
  it('restores a backup without changing or doubling existing notes', () => {
    const backup = parseNotesBackup(serializeNotesBackup(library('a', 'b'), new Date()))!
    const current = library('a', 'b')
    current.contents.a = '# newer text'
    saveNotesWorkspace(current, 'ws-1')
    const session = open(current)

    assert.equal(session.importNotes(backup), 1)
    assert.deepEqual(Object.values(stored().contents).sort(), ['# a', '# b', '# newer text'])
    assert.equal(new Set(stored().files.map((file) => file.name)).size, 3)
    assert.equal(session.importNotes(backup), 0)
  })

  it('rejects other files', () => {
    for (const text of ['', 'null', '[]', '{"notes":[]}', '{"type":"0xviz-notes","notes":[1]}']) {
      assert.equal(parseNotesBackup(text), null)
    }
  })
})
