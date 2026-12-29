import type { LayoutItem } from 'react-grid-layout'
import { ROW_HEIGHT } from '../breakpoints.ts'
import { GRID_MARGIN, type PanelRect } from './fillScreen.ts'

export type ArrangeDirection = 'left' | 'right' | 'up' | 'down'
export type ArrangeAction = 'move' | 'resize'

const KEY_DIRECTIONS: Record<string, ArrangeDirection> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
}

/** Arrow keys move, with Shift they resize. */
export function arrangeStepForKey(event: {
  key: string
  shiftKey: boolean
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
}): { action: ArrangeAction; direction: ArrangeDirection } | null {
  const direction = KEY_DIRECTIONS[event.key]
  if (!direction || event.altKey || event.ctrlKey || event.metaKey) return null
  return { action: event.shiftKey ? 'resize' : 'move', direction }
}

/** One grid step, inside the grid and the panel's own limits. Resizing moves the right or bottom edge. */
export function arrangePanel(
  rect: PanelRect,
  action: ArrangeAction,
  direction: ArrangeDirection,
  cols: number,
  { minW = 1, minH = 1, maxW = Infinity, maxH = Infinity }: Partial<LayoutItem>,
): PanelRect {
  const dx = direction === 'left' ? -1 : direction === 'right' ? 1 : 0
  const dy = direction === 'up' ? -1 : direction === 'down' ? 1 : 0
  if (action === 'move') {
    return {
      ...rect,
      x: Math.max(0, Math.min(cols - rect.w, rect.x + dx)),
      y: Math.max(0, rect.y + dy),
    }
  }
  // A panel already outside its limits keeps its size until it is changed towards them.
  const step = (size: number, delta: number, min: number, max: number) =>
    delta === 0 || size + delta < min || size + delta > max ? size : size + delta
  return {
    ...rect,
    w: step(rect.w, dx, minW, Math.min(maxW, cols - rect.x)),
    h: step(rect.h, dy, minH, maxH),
  }
}

/** Scroll offset that shows the panel; its bottom edge wins while resizing, its top while moving. */
export function scrollTopToShow(
  rect: PanelRect,
  edge: 'top' | 'bottom',
  scrollTop: number,
  viewportHeight: number,
  coveredBelow: number,
): number {
  const rowStep = ROW_HEIGHT + GRID_MARGIN
  const top = rect.y * rowStep
  const bottom = (rect.y + rect.h) * rowStep + 2 * GRID_MARGIN
  const lowest = Math.max(0, bottom - (viewportHeight - coveredBelow))
  if (edge === 'bottom') return Math.max(lowest, Math.min(scrollTop, Math.max(top, lowest)))
  return Math.min(top, Math.max(scrollTop, Math.min(lowest, top)))
}
