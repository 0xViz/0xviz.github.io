/**
 * The only way the app writes to `localStorage`.
 *
 * A write that fails (storage full or blocked) is remembered with its value, so the app can say so
 * and a backup still contains it. The entry goes away with the next successful write of that key.
 */
const failedWrites = new Map<string, string>()
const listeners = new Set<() => void>()
let frozen = false

function setFailed(key: string, value: string | null) {
  const before = failedWrites.size > 0
  if (value === null) failedWrites.delete(key)
  else failedWrites.set(key, value)
  if (before === failedWrites.size > 0) return
  // A save can run inside a React state update, where another component must not be updated.
  queueMicrotask(() => {
    for (const listener of [...listeners]) listener()
  })
}

/** Throws when the value could not be stored. */
export function writeStorageOrThrow(key: string, value: string): void {
  if (frozen) return
  try {
    globalThis.localStorage.setItem(key, value)
  } catch (error) {
    setFailed(key, value)
    throw error
  }
  setFailed(key, null)
}

/** For settings that stay usable in memory: a failed write is reported, never thrown. */
export function writeStorage(key: string, value: string): void {
  try {
    writeStorageOrThrow(key, value)
  } catch {
    // Remembered above.
  }
}

export function failedStorageWrites(): ReadonlyMap<string, string> {
  return failedWrites
}

export function hasFailedWrites(): boolean {
  return failedWrites.size > 0
}

export function subscribeFailedWrites(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The unsaved changes are no longer wanted: a backup replaced them. */
export function clearFailedWrites(): void {
  for (const key of [...failedWrites.keys()]) setFailed(key, null)
}

/** After a restore the page still holds the old data; it must not be written until the reload. */
export function freezeStorageWrites(value = true): void {
  frozen = value
}
