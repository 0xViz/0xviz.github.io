import { writeStorageOrThrow } from './lib/browserStorage.ts'
import type { Layout } from 'react-grid-layout'
import {
  DEFAULT_ACTIVE_PANELS,
  createLayoutItem,
  createPanelInstance,
  resolvePanelInstance,
  type NewPanelPlace,
} from './panels'
import { COLS, type BreakpointKey, type NarrowBreakpoint } from './breakpoints'
import { placeClone } from './lib/clonePanel'
import { nearestFreePlace } from './lib/placePanel'
import type { ClosedPanel } from './lib/closedPanels'
import {
  forgetDeletedWorkspace,
  loadDeletedWorkspaces,
  rememberDeletedWorkspace,
} from './lib/deletedWorkspaces'
import { copyExample } from './lib/addExample'
import { addWorkspace, createWorkspaceId, removeWorkspace, type WorkspaceSnapshot } from './lib/workspaceModel'
import {
  WORKSPACE_STORAGE_KEY,
  adoptExternalWorkspaces,
  arrangeLayout,
  createWorkspaceStorage,
  createWorkspace as createWorkspaceInStore,
  renameScreen as renameScreenInStore,
  renameWorkspace as renameWorkspaceInStore,
  saveWorkspaceChange,
  storeToStoredCollection,
  selectWorkspace as selectWorkspaceInStore,
  updateWorkspaceState as updateWorkspaceStateInStore,
  type WorkspaceState,
  type WorkspaceStore,
} from './lib/workspaceStorage'

export {
  CURRENT_GRID_VERSION,
  WORKSPACE_STORAGE_KEY,
  arrangeLayout,
  type WorkspaceEntry,
  type WorkspaceState,
  type WorkspaceStore,
} from './lib/workspaceStorage'

/**
 * App adapter over the pure workspace persistence core (`src/lib/workspaceStorage.ts`): it plugs in
 * the browser `localStorage` and the widget catalog (`resolvePanelInstance`) so the core itself stays
 * testable under `node --experimental-strip-types`.
 */
const workspaceStorage = createWorkspaceStorage({
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => writeStorageOrThrow(key, value),
  },
  lookupPanelGrid: (instanceId) => resolvePanelInstance(instanceId)?.grid,
  defaultPanelIds: DEFAULT_ACTIVE_PANELS,
  storageKey: WORKSPACE_STORAGE_KEY,
  deletedWorkspaceIds: () => new Set(loadDeletedWorkspaces().map((entry) => entry.id)),
})

/**
 * Envelope as this tab last read or wrote it. The diff against it tells the storage core which
 * workspaces this tab actually changed, so a save never overwrites a workspace another tab edited
 * (see `mergeWorkspaceCollections`).
 */
let knownStore: WorkspaceStore | null = null

/** Ids whose state or names this tab changed since it last read/wrote storage. */
function changedWorkspaceIds(
  baseline: WorkspaceStore | null,
  next: WorkspaceStore,
): Set<string> {
  if (!baseline) return new Set(next.workspaces.map((entry) => entry.id))

  const baselineEntries = new Map(baseline.workspaces.map((entry) => [entry.id, entry]))
  const changed = new Set<string>()
  for (const entry of next.workspaces) {
    const known = baselineEntries.get(entry.id)
    if (
      known?.state !== entry.state ||
      known.name !== entry.name ||
      known.screenNames !== entry.screenNames
    ) {
      changed.add(entry.id)
    }
  }
  return changed
}

/**
 * Loads every workspace, migrating the legacy single-workspace payload (both the older
 * `layout` variant and the newer `layouts.lg` one) into Workspace 1 in place.
 */
export function loadWorkspaces(): WorkspaceStore {
  const store = workspaceStorage.load()
  knownStore = store
  return store
}

/**
 * Persists the store. Workspaces this tab changed override the stored ones; workspaces it never
 * touched — including ones another tab created — are adopted from storage instead of being
 * dropped, so two open tabs cannot delete each other's workspaces.
 */
export function saveWorkspaces(store: WorkspaceStore) {
  workspaceStorage.save(store, changedWorkspaceIds(knownStore, store))
  knownStore = store
}

/**
 * For changes that stay on screen when they cannot be saved. The next save includes them, and the
 * app shows that something is not saved (`StorageNotice`).
 */
export function trySaveWorkspaces(store: WorkspaceStore) {
  try {
    saveWorkspaces(store)
  } catch {
    // Reported by `writeStorageOrThrow`.
  }
}

/**
 * Re-reads the envelope after another tab wrote it (`storage` event) and adopts its changes while
 * keeping this tab's active workspace and its not-yet-persisted edits.
 */
export function reloadWorkspaces(current: WorkspaceStore): WorkspaceStore {
  const pending = changedWorkspaceIds(knownStore, current)
  const reloaded = workspaceStorage.load()
  knownStore = reloaded
  return adoptExternalWorkspaces(reloaded, current, pending)
}

/**
 * Saves a workspace change and returns the store to keep — the previous one when the write fails,
 * so the in-memory active workspace keeps matching the persisted per-tab active id that
 * `resolveActiveWorkspaceId()` (`lib/workspaceScope.ts`) would read as its fallback. Mounted widgets
 * are unaffected either way: they pass their workspace id explicitly from React.
 */
export function saveWorkspaceChangeOrKeepPrevious(
  prev: WorkspaceStore,
  next: WorkspaceStore,
): WorkspaceStore {
  return saveWorkspaceChange(prev, next, saveWorkspaces)
}

/** Activates an existing workspace without touching any workspace's stored state. */
export function selectWorkspace(store: WorkspaceStore, workspaceId: string): WorkspaceStore {
  return selectWorkspaceInStore(store, workspaceId)
}

/** Creates a new empty workspace and activates it immediately. */
export function createWorkspace(store: WorkspaceStore, workspaceId?: string): WorkspaceStore {
  return createWorkspaceInStore(store, workspaceStorage.emptyState, workspaceId)
}

/** Stores a new copy of an example; `addExampleWorkspace` opens it. `null` when it cannot be saved. */
export function prepareExampleWorkspace(exampleId: string): WorkspaceSnapshot | null {
  return copyExample(
    {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => writeStorageOrThrow(key, value),
      removeItem: (key) => localStorage.removeItem(key),
    },
    exampleId,
    createWorkspaceId(),
    (panelId) => createPanelInstance(resolvePanelInstance(panelId)?.kind ?? '')?.id,
  )
}

/** Appends a prepared example and activates it. */
export function addExampleWorkspace(
  store: WorkspaceStore,
  example: WorkspaceSnapshot,
): WorkspaceStore {
  return addWorkspace(store, workspaceStorage.restore(example))
}

/**
 * Deletes a workspace but remembers it, so it can come back with its panels, drawings and notes:
 * those stay stored under their own ids. The last workspace cannot be deleted.
 */
export function deleteWorkspace(store: WorkspaceStore, workspaceId: string): WorkspaceStore {
  const next = removeWorkspace(store, workspaceId)
  const index = store.workspaces.findIndex((entry) => entry.id === workspaceId)
  if (next === store) return store
  const snapshot = storeToStoredCollection(store).workspaces[index]
  try {
    // First, so the other tabs already know when they see the new list.
    rememberDeletedWorkspace({ ...snapshot, name: snapshot.name ?? `Workspace ${index + 1}` })
  } catch {
    return store
  }
  const saved = saveWorkspaceChangeOrKeepPrevious(store, next)
  if (saved === store) forgetDeletedWorkspace(workspaceId)
  return saved
}

/** Brings a deleted workspace back as the last one and shows it. */
export function restoreDeletedWorkspace(
  store: WorkspaceStore,
  workspaceId: string,
): WorkspaceStore {
  const snapshot = loadDeletedWorkspaces().find((entry) => entry.id === workspaceId)
  if (!snapshot) return store
  try {
    forgetDeletedWorkspace(workspaceId)
    // The stored default name is only for the menu; its number can belong to another one by now.
    const name = /^Workspace \d+$/.test(snapshot.name ?? '') ? undefined : snapshot.name
    const next = addWorkspace(store, workspaceStorage.restore({ ...snapshot, name }))
    saveWorkspaces(next)
    return next
  } catch {
    rememberDeletedWorkspace(snapshot)
    return store
  }
}

/** Applies a state change to exactly one workspace; other workspaces keep their identity. */
export function updateWorkspaceState(
  store: WorkspaceStore,
  workspaceId: string,
  update: (state: WorkspaceState) => WorkspaceState,
): WorkspaceStore {
  return updateWorkspaceStateInStore(store, workspaceId, update)
}

/** Names one workspace; an empty name restores the default. */
export function renameWorkspace(
  store: WorkspaceStore,
  workspaceId: string,
  name: string,
): WorkspaceStore {
  return renameWorkspaceInStore(store, workspaceId, name)
}

/** Names one screen of one workspace; an empty name restores the default. */
export function renameScreen(
  store: WorkspaceStore,
  workspaceId: string,
  screenIndex: number,
  name: string,
): WorkspaceStore {
  return renameScreenInStore(store, workspaceId, screenIndex, name)
}

/** Changes the narrow layouts the user arranged; the ones that follow the wide layout stay so. */
function mapNarrowLayouts(
  { narrowLayouts }: WorkspaceState,
  change: (layout: Layout, breakpoint: NarrowBreakpoint) => Layout,
): WorkspaceState['narrowLayouts'] {
  if (!narrowLayouts) return undefined
  const { md, sm } = narrowLayouts
  return { ...(md && { md: change(md, 'md') }), ...(sm && { sm: change(sm, 'sm') }) }
}

/** Adds a new panel in the first free place from a row down or closest to a panel; else below everything. */
export function appendPanel(
  state: WorkspaceState,
  instanceId: string,
  from?: NewPanelPlace,
): WorkspaceState | null {
  // Preserved (unresolvable) items stay in the payload and keep their place.
  const lg = [...(state.layouts.lg ?? []), ...state.preservedLayout]
  const item = createLayoutItem(instanceId, lg, from)
  if (!item) return null
  return workspaceStorage.patch(
    [...state.activePanels, instanceId],
    [...lg, item],
    state.narrowLayouts,
  )
}

/**
 * Adds a new panel in the free place closest to `nearId`, in the wide layout and in the one on
 * screen. A narrow layout that only followed the wide one is stored from then on, as after a drag.
 */
export function appendPanelNear(
  state: WorkspaceState,
  instanceId: string,
  nearId: string,
  breakpoint: BreakpointKey,
): WorkspaceState | null {
  const next = appendPanel(state, instanceId, state.layouts.lg?.find((item) => item.i === nearId))
  if (!next || breakpoint === 'lg') return next
  const added = next.layouts.lg?.find((item) => item.i === instanceId)
  const layout = next.layouts[breakpoint] ?? []
  const near = layout.find((item) => item.i === nearId)
  if (!added || !near) return next
  const cols = COLS[breakpoint]
  const size = { w: Math.min(added.w, cols), h: added.h }
  const others = layout.filter((item) => item.i !== instanceId)
  const place = nearestFreePlace(others, size, cols, near)
  return arrangeLayout(
    next,
    breakpoint,
    layout.map((item) => (item.i === instanceId ? { ...item, ...size, ...place } : item)),
  )
}

/** Adds `cloneId` with the size of `panelId`, below it or in the first free spot further down. */
export function appendPanelClone(
  state: WorkspaceState,
  panelId: string,
  cloneId: string,
): WorkspaceState | null {
  const lg = state.layouts.lg ?? []
  const source = lg.find((item) => item.i === panelId)
  if (!source) return null

  return workspaceStorage.patch(
    [...state.activePanels, cloneId],
    [...lg, placeClone(lg, source, cloneId, COLS.lg), ...state.preservedLayout],
    mapNarrowLayouts(state, (layout, breakpoint) => {
      const narrowSource = layout.find((item) => item.i === panelId)
      return narrowSource
        ? [...layout, placeClone(layout, narrowSource, cloneId, COLS[breakpoint])]
        : layout
    }),
  )
}

/** Puts a closed panel back where it was; `null` when it is open already or no longer exists. */
export function reopenPanel(
  state: WorkspaceState,
  { item, narrow }: Pick<ClosedPanel, 'item' | 'narrow'>,
): WorkspaceState | null {
  if (state.activePanels.includes(item.i) || !resolvePanelInstance(item.i)) return null
  return workspaceStorage.patch(
    [...state.activePanels, item.i],
    [...(state.layouts.lg ?? []), item, ...state.preservedLayout],
    mapNarrowLayouts(state, (layout, breakpoint) => {
      const place = narrow?.[breakpoint]
      return place ? [...layout, place] : layout
    }),
  )
}

export function removePanel(
  state: WorkspaceState,
  panelId: string,
): WorkspaceState | null {
  if (!state.activePanels.includes(panelId)) return null

  // Only the addressed panel is dropped; preserved (unresolvable) items stay untouched.
  const lg = [
    ...(state.layouts.lg ?? []).filter((item) => item.i !== panelId),
    ...state.preservedLayout.filter((item) => item.i !== panelId),
  ]
  return workspaceStorage.patch(
    state.activePanels.filter((id) => id !== panelId),
    lg,
    mapNarrowLayouts(state, (layout) => layout.filter((item) => item.i !== panelId)),
  )
}
