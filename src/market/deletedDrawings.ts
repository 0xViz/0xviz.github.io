import {
  objectColors,
  restoreObjectColors,
  withObjectColors,
  type ObjectColors,
} from '../lib/themeColors.ts'
import { nextDisplaySequence } from './chartObjectDisplaySequence.ts'

type Drawing = { id: string; displaySequence: number }

export type DeletedDrawing<T extends Drawing> = {
  item: T
  /** Where it was in its list, which is also its paint order. */
  index: number
  colors: ObjectColors
}

/** The drawings of `before` that `next` no longer has. Call it before `next` is saved. */
export function takeDeletedDrawings<T extends Drawing>(
  key: string,
  panelId: string,
  before: readonly T[],
  next: readonly T[],
): DeletedDrawing<T>[] {
  const kept = new Set(next.map((item) => item.id))
  return before.flatMap((item, index) =>
    kept.has(item.id) ? [] : [{ item, index, colors: objectColors(key, panelId, item) }],
  )
}

/** `current` with the drawing back at its place; its number changes only when it is taken by now. */
export function withRestoredDrawing<T extends Drawing>(
  current: readonly T[],
  { item, index, colors }: DeletedDrawing<T>,
): T[] {
  if (current.some((other) => other.id === item.id)) return [...current]
  const restored = withObjectColors(item, colors)
  const numberTaken = current.some((other) => other.displaySequence === item.displaySequence)
  return current.toSpliced(
    index,
    0,
    numberTaken ? { ...restored, displaySequence: nextDisplaySequence(current) } : restored,
  )
}

export function restoreDrawing<T extends Drawing>(
  key: string,
  panelId: string,
  current: readonly T[],
  deleted: DeletedDrawing<T>,
  save: (next: T[]) => void,
): void {
  save(withRestoredDrawing(current, deleted))
  // After the save: it stores the colors of the list as it was without this drawing.
  restoreObjectColors(key, panelId, deleted.item.id, deleted.colors)
}

/** ⌘Z / Ctrl+Z, not the redo and browser combinations around it. */
export function isUndoShortcut(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>,
): boolean {
  return (
    event.key.toLowerCase() === 'z' &&
    event.metaKey !== event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}
