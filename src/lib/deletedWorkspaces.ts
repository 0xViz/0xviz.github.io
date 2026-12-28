import { writeStorageOrThrow } from './browserStorage.ts'
import { parseSnapshot, type WorkspaceSnapshot } from './workspaceModel.ts'

/**
 * Deleted workspaces in their persisted form. The list says which ids a save must leave out, and
 * it is what a restore needs: panels, drawings and notes stay stored under their own ids.
 */
export const DELETED_WORKSPACES_STORAGE_KEY = '0xdeck-deleted-workspaces'

let lastRaw: string | null = null
let lastDeleted: readonly WorkspaceSnapshot[] = []

/**
 * The last deleted one first. Every layout save asks for this list, so an unchanged value is not
 * parsed again.
 */
export function loadDeletedWorkspaces(): readonly WorkspaceSnapshot[] {
  try {
    const raw = localStorage.getItem(DELETED_WORKSPACES_STORAGE_KEY)
    if (raw === lastRaw) return lastDeleted
    const value: unknown = raw === null ? [] : JSON.parse(raw)
    lastDeleted = Array.isArray(value) ? value.flatMap((entry) => parseSnapshot(entry) ?? []) : []
    lastRaw = raw
    return lastDeleted
  } catch {
    return []
  }
}

function save(workspaces: WorkspaceSnapshot[]) {
  writeStorageOrThrow(DELETED_WORKSPACES_STORAGE_KEY, JSON.stringify(workspaces))
}

export function rememberDeletedWorkspace(workspace: WorkspaceSnapshot): void {
  save([workspace, ...loadDeletedWorkspaces().filter(({ id }) => id !== workspace.id)])
}

export function forgetDeletedWorkspace(workspaceId: string): void {
  save(loadDeletedWorkspaces().filter(({ id }) => id !== workspaceId))
}
