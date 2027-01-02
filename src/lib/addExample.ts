import { EXAMPLE_WORKSPACES, firstVisitData } from './firstVisit.ts'
import type { WorkspaceSnapshot } from './workspaceModel.ts'
import { CURRENT_GRID_VERSION } from './workspaceStorage.ts'

const PANEL_SETTINGS_KEY_PREFIX = '0xdeck-widget-'
const NOTES_KEY_PREFIX = '0xdeck-notes:'

type ExampleStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * Stores the settings and the note of a new copy of an example and returns its workspace, for
 * everybody who was here before the examples were. Workspace and panels get ids of their own, so a
 * copy never touches another workspace, not even an earlier copy or a deleted one.
 *
 * All or nothing: when a write fails, what was written is put back and the result is `null`.
 */
export function copyExample(
  storage: ExampleStorage,
  exampleId: string,
  workspaceId: string,
  newPanelId: (examplePanelId: string) => string | undefined,
): WorkspaceSnapshot | null {
  const example = EXAMPLE_WORKSPACES.find(({ id }) => id === exampleId)
  if (!example) return null

  const ids = new Map<string, string>()
  for (const { i } of example.layout) {
    const id = newPanelId(i)
    if (id === undefined) return null
    ids.set(i, id)
  }

  const written: [key: string, previous: string | null][] = []
  const write = (key: string, previous: string | null, value: string) => {
    storage.setItem(key, value)
    written.push([key, previous])
  }
  try {
    for (const [key, value] of firstVisitData()) {
      if (key === `${NOTES_KEY_PREFIX}${exampleId}`) {
        write(`${NOTES_KEY_PREFIX}${workspaceId}`, null, value)
      }
      if (!key.startsWith(PANEL_SETTINGS_KEY_PREFIX)) continue
      const added = Object.entries(JSON.parse(value) as Record<string, unknown>).flatMap(
        ([panelId, record]) => (ids.has(panelId) ? [[ids.get(panelId)!, record]] : []),
      )
      if (added.length === 0) continue
      const previous = storage.getItem(key)
      write(key, previous, JSON.stringify({ ...parseRecords(previous), ...Object.fromEntries(added) }))
    }
  } catch {
    for (const [key, previous] of written) {
      try {
        if (previous === null) storage.removeItem(key)
        else storage.setItem(key, previous)
      } catch {
        // Storage is gone; the leftover records belong to ids that are never used.
      }
    }
    return null
  }

  return {
    id: workspaceId,
    name: example.name,
    activePanels: [...ids.values()],
    layout: example.layout.map((item) => ({ ...item, i: ids.get(item.i)! })),
    gridVersion: CURRENT_GRID_VERSION,
  }
}

/** A value that cannot be read must stop the copy, not be overwritten. */
function parseRecords(raw: string | null): object {
  if (raw === null) return {}
  const value: unknown = JSON.parse(raw)
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Unreadable panel settings')
  }
  return value
}
