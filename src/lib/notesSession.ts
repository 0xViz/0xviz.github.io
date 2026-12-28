import {
  createNoteFile,
  deleteNoteFile,
  openNoteTab,
  closeNoteTab,
  readStoredNotes,
  saveNotesWorkspace,
  updateNoteContent,
  type NoteFile,
  type NotesWorkspace,
} from '../notesStorage.ts'
import { prepareNotesImport, type BackupNote } from './notesBackup.ts'

/**
 * The notes one mounted Notes panel works on.
 *
 * Several panels and browser tabs can show the same workspace, so a change is never saved as
 * "everything this panel remembers": it is applied to what is stored right now. The files and
 * their contents are shared; open tabs and the active note belong to each panel (the last saved
 * ones are the starting point of the next panel).
 *
 * A change that could not be saved (storage full or blocked) stays in `pending` and is applied
 * and saved again with the next change.
 */
export type NotesSnapshot = {
  workspace: NotesWorkspace
  /** True while this panel holds changes that are not in storage. */
  saveFailed: boolean
}

type Change = (workspace: NotesWorkspace) => NotesWorkspace

/** Sessions of this tab; the `storage` event only reaches other tabs. */
const sessions = new Map<string, Set<() => void>>()

function withView(library: NotesWorkspace, view: NotesWorkspace): NotesWorkspace {
  const ids = new Set(library.files.map((file) => file.id))
  const openIds = view.openIds.filter((id) => ids.has(id))
  if (openIds.length === 0) openIds.push(library.files[0]!.id)
  return {
    files: library.files,
    contents: library.contents,
    openIds,
    activeId: openIds.includes(view.activeId) ? view.activeId : openIds[openIds.length - 1]!,
  }
}

export function createNotesSession(workspaceId: string, initial: NotesWorkspace) {
  let snapshot: NotesSnapshot = { workspace: initial, saveFailed: false }
  const pending = new Map<string, Change>()
  const listeners = new Set<() => void>()

  const publish = (workspace: NotesWorkspace) => {
    const saveFailed = pending.size > 0
    if (
      saveFailed === snapshot.saveFailed &&
      JSON.stringify(workspace) === JSON.stringify(snapshot.workspace)
    ) {
      return
    }
    snapshot = { workspace, saveFailed }
    for (const listener of [...listeners]) listener()
  }

  /** Stored notes plus the changes that are not saved yet, seen through this panel's open tabs. */
  const latest = (): NotesWorkspace => {
    const stored = readStoredNotes(workspaceId)
    if (!stored) return snapshot.workspace
    let library = stored
    for (const change of pending.values()) library = change(library)
    return withView(library, snapshot.workspace)
  }

  const save = (workspace: NotesWorkspace) => {
    try {
      saveNotesWorkspace(workspace, workspaceId)
      pending.clear()
    } catch {
      // `pending` keeps the change; the snapshot reports it.
    }
    publish(workspace)
    if (pending.size > 0) return
    for (const other of [...(sessions.get(workspaceId) ?? [])]) {
      if (other !== refresh) other()
    }
  }

  const refresh = () => {
    if (pending.size > 0 && readStoredNotes(workspaceId)) save(latest())
    else publish(latest())
  }

  const changeLibrary = (key: string, change: Change) => {
    const next = change(latest())
    pending.set(key, change)
    save(next)
  }

  const handleStorage = (event: StorageEvent) => {
    // `null` is a cleared storage. The other keys only matter while a save is waiting for room.
    if (event.key === null || event.key.startsWith('0xdeck-notes') || pending.size > 0) refresh()
  }

  const workspaceSessions = sessions.get(workspaceId) ?? new Set()
  sessions.set(workspaceId, workspaceSessions)
  workspaceSessions.add(refresh)
  globalThis.addEventListener?.('storage', handleStorage)

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispose() {
      workspaceSessions.delete(refresh)
      globalThis.removeEventListener?.('storage', handleStorage)
    },

    updateContent(fileId: string, value: string) {
      const file = snapshot.workspace.files.find((item) => item.id === fileId)
      if (!file) return
      pending.set(`content:${fileId}`, (workspace) =>
        updateNoteContent(
          // Deleted elsewhere while it is being written here: the text wins.
          workspace.files.some((item) => item.id === fileId)
            ? workspace
            : { ...workspace, files: [...workspace.files, file] },
          fileId,
          value,
        ),
      )
      const stored = readStoredNotes(workspaceId)
      save(stored ? latest() : updateNoteContent(snapshot.workspace, fileId, value))
    },
    createNote() {
      const { file, content } = createNoteFile(latest().files)
      changeLibrary(`add:${file.id}`, (workspace) => addNotes(workspace, [{ file, content }]))
    },
    /** Deleting the only note leaves a new empty one. */
    deleteNote(fileId: string) {
      const { files } = latest()
      if (files.length === 1 && files[0]!.id === fileId) this.createNote()
      pending.delete(`content:${fileId}`)
      pending.delete(`add:${fileId}`)
      changeLibrary(`delete:${fileId}`, (workspace) => deleteNoteFile(workspace, fileId) ?? workspace)
    },
    /** Undoes `deleteNote` and shows the note again. */
    restoreNote(note: { file: NoteFile; content: string }) {
      pending.delete(`delete:${note.file.id}`)
      changeLibrary(`add:${note.file.id}`, (workspace) => addNotes(workspace, [note]))
    },
    /** Adds the notes that are not here yet and returns how many. Existing notes never change. */
    importNotes(notes: BackupNote[]): number {
      const added = prepareNotesImport(latest(), notes)
      if (added.length > 0) {
        changeLibrary(`add:${added[0]!.file.id}`, (workspace) => addNotes(workspace, added))
      }
      return added.length
    },
    activate: (fileId: string) => save({ ...latest(), activeId: fileId }),
    openTab: (fileId: string) => save(openNoteTab(latest(), fileId)),
    closeTab: (fileId: string) => save(closeNoteTab(latest(), fileId)),
  }
}

export type NotesSession = ReturnType<typeof createNotesSession>

/** Appends notes and opens the first one. */
function addNotes(
  workspace: NotesWorkspace,
  notes: ReturnType<typeof prepareNotesImport>,
): NotesWorkspace {
  const ids = new Set(workspace.files.map((file) => file.id))
  const added = notes.filter(({ file }) => !ids.has(file.id))
  if (added.length === 0) return workspace
  return openNoteTab(
    {
      ...workspace,
      files: [...workspace.files, ...added.map(({ file }) => file)],
      contents: {
        ...workspace.contents,
        ...Object.fromEntries(added.map(({ file, content }) => [file.id, content])),
      },
    },
    added[0]!.file.id,
  )
}
