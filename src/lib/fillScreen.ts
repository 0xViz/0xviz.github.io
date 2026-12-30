import { writeStorageOrThrow } from './browserStorage.ts'
import type { LayoutItem } from 'react-grid-layout'
import { ROW_HEIGHT, type BreakpointKey } from '../breakpoints.ts'

export type PanelRect = Pick<LayoutItem, 'x' | 'y' | 'w' | 'h'>

/** Where a panel was before it filled the screen, the place it got, and the panels that lay above it. */
export type FilledPanel = { before: PanelRect; filled: PanelRect; above?: string[] }

/** Gap between panels. */
export const GRID_MARGIN = 8

/** Not a `0xdeck-widget-*` key: a clone of a filled panel has no place of its own to go back to. */
export const FILLED_PANELS_STORAGE_KEY = '0xdeck-filled-panels'

const ROW_STEP = ROW_HEIGHT + GRID_MARGIN
/** Padding of the scroller plus the grid's own: the space around the panels. */
const EDGE = 2 * GRID_MARGIN

/** Grid row at this scroll offset of the workspace. */
export function gridRowAt(scrollTop: number): number {
  return Math.max(0, Math.round(scrollTop / ROW_STEP))
}

/** Full width and the rows that come closest to a 16px gap above and below on that screen. */
export function fillScreenRect(
  viewportHeight: number,
  screenIndex: number,
  cols: number,
  minH = 1,
): PanelRect {
  const top = screenIndex * viewportHeight
  const y = gridRowAt(top)
  const end = Math.round((top + viewportHeight - 2 * EDGE + GRID_MARGIN) / ROW_STEP)
  return { x: 0, y, w: cols, h: Math.max(minH, end - y) }
}

export function samePlace(a: PanelRect, b: PanelRect): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h
}

/**
 * The next place of a panel and what to remember. A panel that still has the place it got goes
 * back; one that was moved or resized since then fills the screen again.
 */
export function toggleFilled(
  current: PanelRect,
  target: PanelRect,
  remembered: FilledPanel | undefined,
): { rect: PanelRect; remember: FilledPanel | undefined } {
  if (remembered && samePlace(current, remembered.filled)) {
    return { rect: remembered.before, remember: undefined }
  }
  if (samePlace(current, target)) return { rect: target, remember: undefined }
  const { x, y, w, h } = current
  return { rect: target, remember: { before: { x, y, w, h }, filled: target } }
}

function isRect(value: unknown): value is PanelRect {
  if (value === null || typeof value !== 'object') return false
  const { x, y, w, h } = value as Record<string, unknown>
  return [x, y, w, h].every((n) => Number.isInteger(n) && (n as number) >= 0) && w !== 0 && h !== 0
}

function loadFilledPanels(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(FILLED_PANELS_STORAGE_KEY) ?? '{}')
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

/** Each layout has places of its own; the wide one keeps the plain id. */
function recordKey(panelId: string, breakpoint: BreakpointKey): string {
  return breakpoint === 'lg' ? panelId : `${panelId}@${breakpoint}`
}

export function loadFilledPanel(
  panelId: string,
  breakpoint: BreakpointKey = 'lg',
): FilledPanel | undefined {
  const record = loadFilledPanels()[recordKey(panelId, breakpoint)] as
    | Partial<FilledPanel>
    | null
    | undefined
  return record && isRect(record.before) && isRect(record.filled)
    ? {
        before: record.before,
        filled: record.filled,
        ...(Array.isArray(record.above) && { above: record.above }),
      }
    : undefined
}

export function saveFilledPanel(
  panelId: string,
  record: FilledPanel | undefined,
  breakpoint: BreakpointKey = 'lg',
): void {
  const records = loadFilledPanels()
  const key = recordKey(panelId, breakpoint)
  if (record) records[key] = record
  else delete records[key]
  writeStorageOrThrow(FILLED_PANELS_STORAGE_KEY, JSON.stringify(records))
}
