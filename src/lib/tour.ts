/**
 * The tour for first visitors: an invitation, a few steps the visitor really does, and an ending.
 * A step ends when the workspace shows that it was done, so nothing else in the app knows the tour.
 */
export const TOUR_STORAGE_KEY = '0xdeck-tour'

/** Both are written by every visit that opened the app, or changed something in it. */
const EARLIER_VISIT_KEYS = ['0xdeck-theme', '0xdeck-workspace']

/** The example workspace the tour opens first (`firstVisit.ts` creates it). */
export const TOUR_WORKSPACE_ID = 'ws-example-vwap'

export type TourAction = 'example' | 'chart' | 'add' | 'move'
export type TourStep = 'invite' | TourAction | 'done'

type Place = { x: number; y: number; w: number; h: number }

/** What the steps look at. */
export type TourView = {
  workspaceId: string
  workspaceIds: string[]
  /** The layout in `places`; each window width has its own. */
  breakpoint: string
  places: Record<string, Place>
  /** Exchange and interval of the panels that have them. */
  settings: Record<string, string>
}

/** `open` until the visitor finishes or closes the tour, so a reload in between offers it again. */
export function shouldOfferTour(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    const saved = storage.getItem(TOUR_STORAGE_KEY)
    if (saved !== null) return saved === 'open'
    return EARLIER_VISIT_KEYS.every((key) => storage.getItem(key) === null)
  } catch {
    return false
  }
}

/** Without the example, or with it open already, the tour starts at the chart. */
export function tourSteps({ workspaceId, workspaceIds }: Pick<TourView, 'workspaceId' | 'workspaceIds'>): TourAction[] {
  const canOpenExample =
    workspaceIds.includes(TOUR_WORKSPACE_ID) && workspaceId !== TOUR_WORKSPACE_ID
  return canOpenExample ? ['example', 'chart', 'add', 'move'] : ['chart', 'add', 'move']
}

export function nextTourStep(step: TourStep, steps: TourAction[]): TourStep {
  const order: TourStep[] = ['invite', ...steps, 'done']
  return order[Math.min(order.indexOf(step) + 1, order.length - 1)]
}

/** Whether the change from `before` to `now` is what the step asks for. */
export function isTourStepDone(step: TourStep, before: TourView, now: TourView): boolean {
  if (step === 'example') return now.workspaceId === TOUR_WORKSPACE_ID
  // Another workspace or window width shows other panels and places without anybody moving them.
  if (now.workspaceId !== before.workspaceId) return false
  if (step === 'add') return Object.keys(now.places).some((id) => !(id in before.places))
  if (step === 'move') {
    if (now.breakpoint !== before.breakpoint) return false
    return Object.entries(now.places).some(([id, place]) => {
      const old = before.places[id]
      return (
        old !== undefined &&
        (old.x !== place.x || old.y !== place.y || old.w !== place.w || old.h !== place.h)
      )
    })
  }
  if (step === 'chart') {
    return Object.entries(now.settings).some(
      ([id, value]) => before.settings[id] !== undefined && before.settings[id] !== value,
    )
  }
  return false
}

type Box = { left: number; top: number; width: number; height: number }
type Size = { width: number; height: number }

const EDGE = 16
const GAP = 12

/**
 * Below the target, above it where there is no room; without a target at the bottom left.
 * `beside` prefers its right, then its left side, so the card does not cover what hangs below it.
 */
export function placeTourCard(
  target: Box | null,
  card: Size,
  viewport: Size,
  side: 'below' | 'beside' = 'below',
) {
  const maxLeft = Math.max(EDGE, viewport.width - card.width - EDGE)
  const maxTop = Math.max(EDGE, viewport.height - card.height - EDGE)
  if (!target) return { left: EDGE, top: maxTop }
  if (side === 'beside') {
    const right = target.left + target.width + GAP
    const left = target.left - GAP - card.width
    if (right <= maxLeft || left >= EDGE) {
      return {
        left: Math.round(right <= maxLeft ? right : left),
        top: Math.round(Math.min(Math.max(target.top, EDGE), maxTop)),
      }
    }
  }
  const below = target.top + target.height + GAP
  const top = below <= maxTop ? below : target.top - GAP - card.height
  return {
    left: Math.round(Math.min(Math.max(target.left, EDGE), maxLeft)),
    top: Math.round(Math.min(Math.max(top, EDGE), maxTop)),
  }
}
