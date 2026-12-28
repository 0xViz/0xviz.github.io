import type { Layout, LayoutItem } from 'react-grid-layout'

/** Every per-panel setting is stored as `{ [panelId]: record }` under a key with this prefix. */
const PANEL_SETTINGS_KEY_PREFIX = '0xdeck-widget-'

export type PanelSettingsStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem'>

/**
 * Copies every stored setting of one panel to another panel id: exchange, interval, indicators,
 * colors, wallet, drawings and viewports. It works on the key prefix instead of a list, so a new
 * per-panel setting is cloned without being registered here.
 *
 * All or nothing: when a write fails (quota, private mode) the keys already written are put back
 * and the result is `false`.
 */
export function copyPanelSettings(
  storage: PanelSettingsStorage,
  fromPanelId: string,
  toPanelId: string,
): boolean {
  const written: [key: string, previous: string][] = []
  try {
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
    for (const key of keys) {
      if (!key?.startsWith(PANEL_SETTINGS_KEY_PREFIX)) continue
      const raw = storage.getItem(key)
      const records = raw === null ? null : parseRecords(raw)
      if (raw === null || !records || !Object.hasOwn(records, fromPanelId)) continue
      storage.setItem(key, JSON.stringify({ ...records, [toPanelId]: records[fromPanelId] }))
      written.push([key, raw])
    }
    return true
  } catch {
    for (const [key, previous] of written) {
      try {
        storage.setItem(key, previous)
      } catch {
        // Storage is gone; the leftover record belongs to a panel id that is never used.
      }
    }
    return false
  }
}

function parseRecords(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw)
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

function overlaps(a: LayoutItem, b: LayoutItem): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/**
 * Layout item for a clone: the source's size directly below it, or the first free spot further
 * down (the source's own column first, then left to right). It never covers another panel.
 */
export function placeClone(
  layout: Layout,
  source: LayoutItem,
  cloneId: string,
  cols: number,
): LayoutItem {
  const lastColumn = Math.max(0, cols - source.w)
  const columns = [source.x, ...Array.from({ length: lastColumn + 1 }, (_, x) => x)]
  const bottom = layout.reduce((max, item) => Math.max(max, item.y + item.h), 0)

  for (let y = source.y + source.h; y < bottom; y += 1) {
    for (const x of columns) {
      const candidate = { ...source, i: cloneId, x, y }
      if (!layout.some((item) => overlaps(candidate, item))) return candidate
    }
  }
  return { ...source, i: cloneId, y: bottom }
}
