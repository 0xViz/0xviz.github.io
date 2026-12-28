import { writeStorage } from './browserStorage.ts'
import { onThemeChange } from '../themeStorage.ts'
import { saveSetting } from './settingsPreview.ts'
import { readThemedRecord, THEME_COLORS_STORAGE_KEY, writeThemedRecord } from './themeColors.ts'
import { withThemeDefaults } from '../market/themeDefaultColors.ts'

/**
 * One persisted setting per widget panel: `{ [panelId]: record }` under one key.
 *
 * A panel that never saved its own value reads `sharedKey`, the record from when
 * the setting was global. It is the starting value of every panel and is never
 * written again, so an existing choice survives until a panel overrides it.
 */
export type PanelSettingStore<T> = {
  /** Same object until the panel's value really changes. */
  get: (panelId: string) => T
  /** Persist, broadcast and return the sanitized value. */
  set: (panelId: string, next: T) => T
  subscribe: (listener: () => void) => () => void
}

function readJson(key: string): unknown {
  try {
    const raw = globalThis.localStorage?.getItem(key) ?? null
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function readMap(key: string): Record<string, unknown> {
  const value = readJson(key)
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

export function createPanelSettingStore<T>({
  storageKey,
  sharedKey,
  themed = false,
  sanitize,
}: {
  storageKey: string
  /** Record of the former global setting, when there was one. */
  sharedKey?: string
  /** Every theme has its own colors of this setting; see `themeColors.ts`. */
  themed?: boolean
  /** Turns anything, including `null`, into a valid value. */
  sanitize: (value: unknown) => T
}): PanelSettingStore<T> {
  const cache = new Map<string, T>()
  const listeners = new Set<() => void>()
  let storageSyncBound = false

  const loadStarting = () => {
    const shared = sharedKey ? readJson(sharedKey) : null
    return sanitize(themed ? withThemeDefaults(shared) : shared)
  }

  const load = (panelId: string): T => {
    const record = themed
      ? readThemedRecord(storageKey, panelId)
      : readMap(storageKey)[panelId]
    return record === undefined ? loadStarting() : sanitize(record)
  }

  const notify = () => {
    for (const listener of [...listeners]) listener()
  }

  const watchedKeys = [storageKey, sharedKey, themed ? THEME_COLORS_STORAGE_KEY : undefined]

  /** Read the cached panels again; those that did not change keep their object. */
  const refresh = () => {
    let changed = false
    for (const [panelId, current] of cache) {
      const next = load(panelId)
      if (JSON.stringify(next) === JSON.stringify(current)) continue
      cache.set(panelId, next)
      changed = true
    }
    if (changed) notify()
  }

  /** Adopt another tab's write. */
  const bindStorageSync = () => {
    if (storageSyncBound) return
    storageSyncBound = true
    globalThis.addEventListener?.('storage', (event) => {
      if (event.key === null || watchedKeys.includes(event.key)) refresh()
    })
  }

  if (themed) onThemeChange(refresh)

  return {
    get(panelId) {
      let value = cache.get(panelId)
      if (value === undefined) {
        value = load(panelId)
        cache.set(panelId, value)
      }
      return value
    },
    set(panelId, next) {
      const value = sanitize(next)
      const previous = this.get(panelId)
      cache.set(panelId, value)
      saveSetting(
        () => {
          try {
            if (themed) {
              writeThemedRecord(storageKey, panelId, value, loadStarting())
              return
            }
            writeStorage(
              storageKey,
              JSON.stringify({ ...readMap(storageKey), [panelId]: value }),
            )
          } catch {
            // Storage can be unavailable (private mode, quota); the in-memory value stays usable.
          }
        },
        () => this.set(panelId, previous),
      )
      notify()
      return value
    },
    subscribe(listener) {
      bindStorageSync()
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
