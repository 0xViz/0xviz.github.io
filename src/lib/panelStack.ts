import { writeStorage } from './browserStorage.ts'

/** Which panel lies on top where panels overlap: `{ [workspaceId]: panelIds }`, the lowest first. */
export const PANEL_STACK_STORAGE_KEY = '0xdeck-panel-stack'

export type PanelStacks = Record<string, string[]>

/** Every open panel once, those without a place yet on top. Closed panels keep their place. */
export function completeStack(order: string[], activePanels: string[]): string[] {
  return [...order, ...activePanels.filter((id) => !order.includes(id))]
}

/** The open panels that lie above this one. */
export function panelsAbove(order: string[], activePanels: string[], panelId: string): string[] {
  const stack = completeStack(order, activePanels)
  return stack.slice(stack.indexOf(panelId) + 1).filter((id) => activePanels.includes(id))
}

/** Puts a panel on top, or directly below the lowest of the panels in `above`. */
export function raisePanel(order: string[], panelId: string, above: string[] = []): string[] {
  const others = order.filter((id) => id !== panelId)
  const index = others.findIndex((id) => above.includes(id))
  return index === -1 ? [...others, panelId] : others.toSpliced(index, 0, panelId)
}

export function loadPanelStacks(): PanelStacks {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PANEL_STACK_STORAGE_KEY) ?? '{}')
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(
      Object.entries(value)
        .filter((entry): entry is [string, unknown[]] => Array.isArray(entry[1]))
        .map(([workspaceId, ids]) => [
          workspaceId,
          [...new Set(ids.filter((id): id is string => typeof id === 'string'))],
        ]),
    )
  } catch {
    return {}
  }
}

/** Writes one workspace and leaves the others as another tab may have stored them. */
export function savePanelStack(workspaceId: string, order: string[]): void {
  writeStorage(
    PANEL_STACK_STORAGE_KEY,
    JSON.stringify({ ...loadPanelStacks(), [workspaceId]: order }),
  )
}
