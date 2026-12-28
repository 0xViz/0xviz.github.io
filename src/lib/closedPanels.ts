import type { LayoutItem } from 'react-grid-layout'
import type { NarrowBreakpoint } from '../breakpoints.ts'
import { writeStorage } from './browserStorage.ts'
import type { NarrowLayouts } from './workspaceModel.ts'

/**
 * The last closed panels. Closing one keeps its settings, drawings and note in storage under its
 * id, so remembering the id and its place is enough to bring everything back.
 */
export const CLOSED_PANELS_STORAGE_KEY = '0xdeck-closed-panels'
const MAX_CLOSED_PANELS = 20

type PanelPlace = Pick<LayoutItem, 'i' | 'x' | 'y' | 'w' | 'h'>

export type ClosedPanel = {
  workspaceId: string
  item: PanelPlace
  /** Its places in the narrow layouts the user arranged. */
  narrow?: Partial<Record<NarrowBreakpoint, PanelPlace>>
}

function isPlace(value: unknown): value is PanelPlace {
  const item = value as Partial<PanelPlace> | null | undefined
  return (
    typeof item?.i === 'string' &&
    [item.x, item.y, item.w, item.h].every((n) => Number.isInteger(n) && (n as number) >= 0)
  )
}

function isClosedPanel(value: unknown): value is ClosedPanel {
  const panel = value as Partial<ClosedPanel> | null
  return (
    typeof panel?.workspaceId === 'string' &&
    isPlace(panel.item) &&
    Object.values(panel.narrow ?? {}).every(isPlace)
  )
}

function loadAll(): ClosedPanel[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(CLOSED_PANELS_STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter(isClosedPanel) : []
  } catch {
    return []
  }
}

/** Closed panels of one workspace, the last closed one first. */
export function loadClosedPanels(workspaceId: string): ClosedPanel[] {
  return loadAll().filter((panel) => panel.workspaceId === workspaceId)
}

export function rememberClosedPanel(
  workspaceId: string,
  { i, x, y, w, h }: LayoutItem,
  narrowLayouts?: NarrowLayouts<LayoutItem>,
): void {
  const md = narrowLayouts?.md?.find((entry) => entry.i === i)
  const sm = narrowLayouts?.sm?.find((entry) => entry.i === i)
  const closed: ClosedPanel = {
    workspaceId,
    item: { i, x, y, w, h },
    ...((md || sm) && { narrow: { ...(md && { md }), ...(sm && { sm }) } }),
  }
  const others = loadAll().filter((panel) => panel.item.i !== i)
  writeStorage(
    CLOSED_PANELS_STORAGE_KEY,
    JSON.stringify([closed, ...others].slice(0, MAX_CLOSED_PANELS)),
  )
}

export function forgetClosedPanel(panelId: string): void {
  writeStorage(
    CLOSED_PANELS_STORAGE_KEY,
    JSON.stringify(loadAll().filter((panel) => panel.item.i !== panelId)),
  )
}
