import type { LayoutItem } from 'react-grid-layout'
import { writeStorage } from './browserStorage.ts'

/**
 * The last closed panels. Closing one keeps its settings, drawings and note in storage under its
 * id, so remembering the id and its place is enough to bring everything back.
 */
export const CLOSED_PANELS_STORAGE_KEY = '0xdeck-closed-panels'
const MAX_CLOSED_PANELS = 20

export type ClosedPanel = {
  workspaceId: string
  item: Pick<LayoutItem, 'i' | 'x' | 'y' | 'w' | 'h'>
}

function isClosedPanel(value: unknown): value is ClosedPanel {
  const panel = value as Partial<ClosedPanel> | null
  const item = panel?.item
  return (
    typeof panel?.workspaceId === 'string' &&
    typeof item?.i === 'string' &&
    [item.x, item.y, item.w, item.h].every((n) => Number.isInteger(n) && n >= 0)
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

export function rememberClosedPanel(workspaceId: string, { i, x, y, w, h }: LayoutItem): void {
  const others = loadAll().filter((panel) => panel.item.i !== i)
  writeStorage(
    CLOSED_PANELS_STORAGE_KEY,
    JSON.stringify([{ workspaceId, item: { i, x, y, w, h } }, ...others].slice(0, MAX_CLOSED_PANELS)),
  )
}

export function forgetClosedPanel(panelId: string): void {
  writeStorage(
    CLOSED_PANELS_STORAGE_KEY,
    JSON.stringify(loadAll().filter((panel) => panel.item.i !== panelId)),
  )
}
