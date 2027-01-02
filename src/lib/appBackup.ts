import { clearFailedWrites, failedStorageWrites, freezeStorageWrites } from './browserStorage.ts'
import { TOUR_STORAGE_KEY } from './tour.ts'
import { WORKSPACE_STORAGE_KEY, parseWorkspaceCollection } from './workspaceModel.ts'

/**
 * Backup of everything the app keeps in this browser: workspaces, chart settings, drawings, notes
 * and themes. It copies every key with the app's prefix, so a new setting needs no change here.
 */
const PREFIX = '0xdeck-'
const BACKUP_TYPE = '0xviz-backup'

/** Written first during a restore: tells other tabs to stop saving and to reload. */
export const RESTORE_MARKER_KEY = '0xdeck-restored-at'
const DAMAGED_PREFIX = '0xdeck-damaged:'

export type BackupData = Record<string, string>

type BackupStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>

function readAppData(storage: BackupStorage): BackupData {
  const data: BackupData = {}
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (!key?.startsWith(PREFIX) || key === RESTORE_MARKER_KEY) continue
    data[key] = storage.getItem(key) ?? ''
  }
  return data
}

/** Also contains the changes that could not be saved. */
export function createBackup(storage: BackupStorage, exportedAt: Date): string {
  const data = { ...readAppData(storage), ...Object.fromEntries(failedStorageWrites()) }
  return JSON.stringify(
    { type: BACKUP_TYPE, version: 1, exportedAt: exportedAt.toISOString(), data },
    null,
    2,
  )
}

/** The data of a backup file, or `null` when the text is not a usable one. */
export function parseBackup(text: string): BackupData | null {
  try {
    const value = JSON.parse(text) as { type?: unknown; version?: unknown; data?: unknown } | null
    if (value?.type !== BACKUP_TYPE || value.version !== 1) return null
    if (value.data === null || typeof value.data !== 'object') return null
    const entries = Object.entries(value.data)
    if (entries.length === 0) return null
    if (!entries.every(([key, item]) => key.startsWith(PREFIX) && typeof item === 'string')) {
      return null
    }
    const data = Object.fromEntries(entries) as BackupData
    const workspaces = data[WORKSPACE_STORAGE_KEY]
    if (workspaces !== undefined && !parseWorkspaceCollection(workspaces)) return null
    delete data[RESTORE_MARKER_KEY]
    return data
  } catch {
    return null
  }
}

/**
 * Replaces everything the app has stored. All or nothing: when the backup does not fit, the
 * current data is put back and the result is `false`. After `true` the page must reload.
 */
export function restoreBackup(storage: BackupStorage, data: BackupData): boolean {
  const current = readAppData(storage)
  const replaceWith = (next: BackupData) => {
    for (const key of Object.keys(readAppData(storage))) storage.removeItem(key)
    for (const [key, value] of Object.entries(next)) storage.setItem(key, value)
  }
  freezeStorageWrites()
  try {
    storage.setItem(RESTORE_MARKER_KEY, String(Date.now()))
    replaceWith(data)
    clearFailedWrites()
    return true
  } catch {
    replaceWith(current)
    freezeStorageWrites(false)
    return false
  }
}

/** Another tab restored a backup: this one holds old data, so it stops saving and reloads. */
export function reloadAfterRestoreElsewhere(): void {
  window.addEventListener('storage', (event) => {
    if (event.key !== RESTORE_MARKER_KEY || event.newValue === null) return
    freezeStorageWrites()
    // The other tab writes the keys one after another; by then it is done.
    setTimeout(() => window.location.reload(), 500)
  })
}

function isDamaged(key: string, raw: string): boolean {
  // Theme and tour are plain words, and notes keep their own copy (`notesStorage.ts`).
  if (key === '0xdeck-theme' || key === TOUR_STORAGE_KEY) return false
  if (key.startsWith('0xdeck-notes') || raw === '') return false
  if (key === WORKSPACE_STORAGE_KEY) return parseWorkspaceCollection(raw) === null
  try {
    JSON.parse(raw)
    return false
  } catch {
    return true
  }
}

/**
 * Runs once at start: unreadable data is treated as empty and overwritten by the next save, so it
 * is copied first. Returns whether something new was found.
 */
export function keepDamagedData(storage: BackupStorage): boolean {
  let found = false
  try {
    const data = readAppData(storage)
    for (const [key, raw] of Object.entries(data)) {
      if (key.startsWith(DAMAGED_PREFIX) || !isDamaged(key, raw)) continue
      let copyKey = `${DAMAGED_PREFIX}${key}`
      for (let n = 2; data[copyKey] !== undefined && data[copyKey] !== raw; n += 1) {
        copyKey = `${DAMAGED_PREFIX}${key}:${n}`
      }
      if (data[copyKey] === raw) continue
      storage.setItem(copyKey, raw)
      found = true
    }
  } catch {
    // Storage blocked or full.
  }
  return found
}
