import { uniqueFileName, type NoteFile, type NotesWorkspace } from '../notesStorage.ts'

/** Backup file of one workspace's notes: plain JSON, readable without the app. */
const BACKUP_TYPE = '0xviz-notes'

export type BackupNote = { name: string; content: string }

export function serializeNotesBackup(workspace: NotesWorkspace, exportedAt: Date): string {
  const notes: BackupNote[] = workspace.files.map((file) => ({
    name: file.name,
    content: workspace.contents[file.id] ?? '',
  }))
  return JSON.stringify(
    { type: BACKUP_TYPE, version: 1, exportedAt: exportedAt.toISOString(), notes },
    null,
    2,
  )
}

/** Notes of a backup file, or `null` when the text is not one. */
export function parseNotesBackup(text: string): BackupNote[] | null {
  try {
    const value = JSON.parse(text) as { type?: unknown; notes?: unknown } | null
    if (value?.type !== BACKUP_TYPE || !Array.isArray(value.notes)) return null
    const valid = value.notes.every(
      (note) => typeof note?.name === 'string' && typeof note.content === 'string',
    )
    return valid ? (value.notes as BackupNote[]) : null
  } catch {
    return null
  }
}

/** New files for the notes whose text is not in the workspace yet; empty notes are left out. */
export function prepareNotesImport(
  workspace: NotesWorkspace,
  notes: BackupNote[],
): Array<{ file: NoteFile; content: string }> {
  const known = new Set(workspace.files.map((file) => workspace.contents[file.id] ?? ''))
  const files = [...workspace.files]
  const added: Array<{ file: NoteFile; content: string }> = []
  for (const { name, content } of notes) {
    if (content.trim() === '' || known.has(content)) continue
    known.add(content)
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    const file: NoteFile = { id, name: uniqueFileName(files, id, name), source: 'local' }
    files.push(file)
    added.push({ file, content })
  }
  return added
}
