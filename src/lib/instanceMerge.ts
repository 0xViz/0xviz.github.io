import { readThemedRecord } from './themeColors.ts'

/**
 * Drawings of one chart are one stored list, and two tabs can show the same chart. A tab only
 * writes what it changed: objects another tab added, edited or deleted meanwhile stay that way.
 *
 * `seen` is the list as this tab last loaded or saved it.
 */
type Instance = { id: string }

const seen = new Map<string, Map<string, string>>()

export function mergeInstances<T extends Instance>(
  before: ReadonlyMap<string, string>,
  next: readonly T[],
  stored: readonly T[],
): T[] {
  const storedById = new Map(stored.map((item) => [item.id, item]))
  const nextIds = new Set(next.map((item) => item.id))
  return [
    ...next.flatMap((item) => {
      const changedHere = before.get(item.id) !== JSON.stringify(item)
      return changedHere ? [item] : (storedById.get(item.id) ?? [])
    }),
    ...stored.filter((item) => !nextIds.has(item.id) && !before.has(item.id)),
  ]
}

export function rememberInstances<T extends Instance>(
  key: string,
  panelId: string,
  instances: T[],
): T[] {
  seen.set(
    `${key} ${panelId}`,
    new Map(instances.map((item) => [item.id, JSON.stringify(item)])),
  )
  return instances
}

/** The list to store for `next`. */
export function withStoredInstances<T extends Instance>(
  key: string,
  panelId: string,
  next: T[],
  sanitize: (value: unknown) => T[],
): T[] {
  const before = seen.get(`${key} ${panelId}`)
  const record = readThemedRecord(key, panelId)
  rememberInstances(key, panelId, next)
  return before && record !== undefined ? mergeInstances(before, next, sanitize(record)) : next
}
