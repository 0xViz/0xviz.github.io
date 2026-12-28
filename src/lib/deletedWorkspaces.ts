import { writeStorageOrThrow } from './browserStorage.ts'
import { parseSnapshot, type WorkspaceSnapshot } from './workspaceModel.ts'

/**
 * Deleted workspaces in their persisted form. The list says which ids a save must leave out, and
 * it is what a restore needs: panels, drawings and notes stay stored under their own ids.
 */
export const DELETED_WORKSPACES_STORAGE_KEY = '0xdeck-deleted-workspaces'

/** The last deleted one first. */
export function loadDeletedWorkspaces(): WorkspaceSnapshot[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DELETED_WORKSPACES_STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.flatMap((entry) => parseSnapshot(entry) ?? []) : []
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
