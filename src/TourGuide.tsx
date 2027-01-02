import { useEffect, useRef, useState } from 'react'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useWidgetSettings } from '@/hooks/useWidgetSettings'
import {
  TOUR_WORKSPACE_ID,
  isTourStepDone,
  nextTourStep,
  placeTourCard,
  tourSteps,
  type TourAction,
  type TourStep,
  type TourView,
} from '@/lib/tour'

const TEXTS: Record<TourStep, { title: string; text: string; missing?: string }> = {
  invite: { title: 'New to 0xViz?', text: 'Try it yourself in a few short steps.' },
  example: {
    title: 'Open an example',
    text: 'Click here for a ready workspace: a BTC chart, the live price and a note that explains them.',
  },
  chart: {
    title: 'Set up a chart',
    text: 'Choose another exchange or interval here. Your other panels stay as they are.',
    missing: 'No Perp Chart is in view. Add one at the top right, or scroll to it first.',
  },
  add: {
    title: 'Add a widget',
    text: 'Open this menu and choose one. 15min Countdown is a good start.',
  },
  move: {
    title: 'Move a panel',
    text: 'Drag it by its header, or pull an edge to resize it.',
    missing: 'No panel is in view. Add a widget or scroll to one first.',
  },
  done: {
    title: 'Now build your own',
    text: 'Click + at the top left for an empty workspace or an example. Your work is saved in this browser. The tour is under About if you need it again.',
  },
}

function isInView(rect: DOMRect): boolean {
  return (
    rect.width > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  )
}

function elementsInView(selector: string): DOMRect[] {
  return [...document.querySelectorAll(selector)]
    .map((element) => element.getBoundingClientRect())
    .filter(isInView)
}

/** The part of the page a step is about, looked up again every time: panels move and remount. */
function findTarget(step: TourAction): DOMRect | null {
  if (step === 'add') return elementsInView('header [aria-label="Add widget"]')[0] ?? null
  if (step === 'example') {
    return elementsInView(`header [data-workspace="${TOUR_WORKSPACE_ID}"]`)[0] ?? null
  }
  // The newest panel is the last one.
  if (step === 'move') return elementsInView('.panel-drag-handle').at(-1) ?? null
  const chart = '[data-grid-panel^="btc-perpetual-chart"]'
  const exchange = elementsInView(`${chart} [aria-label="Exchange"]`)[0]
  const interval = elementsInView(`${chart} [aria-label="Interval"]`)[0]
  if (!exchange || !interval) return null
  return new DOMRect(
    exchange.left,
    exchange.top,
    // Another chart's interval where this one's is scrolled out of its header.
    interval.top === exchange.top && interval.right > exchange.left
      ? interval.right - exchange.left
      : exchange.width,
    exchange.height,
  )
}

/** A card beside the control each step is about. It blocks nothing and moves on by itself. */
export function TourGuide({
  isInvitation,
  view,
  onFinish,
  onClose,
}: {
  /** False when the user asked for the tour: it starts with the first step. */
  isInvitation: boolean
  view: Omit<TourView, 'settings'>
  /** The last step was done; the card still says goodbye. */
  onFinish: () => void
  onClose: () => void
}) {
  const { getSettings, settingsRevision } = useWidgetSettings()
  void settingsRevision
  const [steps, setSteps] = useState(() => tourSteps(view))
  const [step, setStep] = useState<TourStep>(isInvitation ? 'invite' : steps[0])
  const [hasTarget, setHasTarget] = useState(true)
  const cardRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)

  const settings: Record<string, string> = {}
  for (const id of Object.keys(view.places)) {
    const panel = getSettings(id)
    if (panel?.marketExchange || panel?.marketInterval) {
      settings[id] = `${panel.marketExchange} ${panel.marketInterval}`
    }
  }
  const now: TourView = { ...view, settings }
  const [before, setBefore] = useState(now)
  if (JSON.stringify(now) !== JSON.stringify(before)) {
    setBefore(now)
    if (isTourStepDone(step, before, now)) setStep(nextTourStep(step, steps))
  }

  useEffect(() => {
    if (step === 'done') onFinish()
  }, [step, onFinish])

  // Every frame while the tour is open: the target moves with scrolling, dragging and new panels.
  useEffect(() => {
    let frame = 0
    const follow = () => {
      frame = requestAnimationFrame(follow)
      const card = cardRef.current
      const ring = ringRef.current
      if (!card || !ring) return
      const target = step === 'invite' || step === 'done' ? null : findTarget(step)
      setHasTarget(target !== null)
      const { left, top } = placeTourCard(
        target,
        { width: card.offsetWidth, height: card.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
        step === 'move' ? 'beside' : 'below',
      )
      card.style.transform = `translate(${left}px, ${top}px)`
      card.style.visibility = 'visible'
      ring.style.display = target ? 'block' : 'none'
      if (!target) return
      ring.style.transform = `translate(${target.left - 4}px, ${target.top - 4}px)`
      ring.style.width = `${target.width + 8}px`
      ring.style.height = `${target.height + 8}px`
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [step])

  const { title, text, missing } = TEXTS[step]
  const stepNumber = steps.indexOf(step as TourAction) + 1

  // Below the menus and dialogs (z-50), which the steps open.
  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-40 hidden rounded-lg ring-2 ring-foreground"
      >
        <div className="size-full rounded-lg bg-foreground/15 motion-safe:animate-pulse" />
      </div>
      <Card
        ref={cardRef}
        size="sm"
        role="region"
        aria-label="Tour"
        className="invisible fixed top-0 left-0 z-40 w-72 max-w-[calc(100vw-2rem)] bg-popover text-popover-foreground shadow-lg ring-2 ring-inset"
      >
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardAction>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Close tour" onClick={onClose}>
              <XIcon />
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <CardDescription aria-live="polite">{hasTarget ? text : (missing ?? text)}</CardDescription>
        </CardContent>
        <CardFooter className="justify-between">
          <span className="text-muted-foreground">
            {stepNumber > 0 && `${stepNumber} of ${steps.length}`}
          </span>
          <div className="flex gap-2">
            {step === 'invite' && (
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                No thanks
              </Button>
            )}
            {/* One button for all steps, so the keyboard focus stays on it. */}
            <Button
              type="button"
              variant={stepNumber > 0 ? 'outline' : 'default'}
              size="sm"
              onClick={(event) => {
                // The second click of a double-click would skip a step.
                if (event.detail > 1) return
                if (step === 'done') onClose()
                else if (step === 'invite') {
                  // The example can have been opened while the invitation was shown.
                  const current = tourSteps(view)
                  setSteps(current)
                  setStep(current[0])
                } else setStep(nextTourStep(step, steps))
              }}
            >
              {step === 'invite' ? 'Start' : step === 'done' ? 'Done' : 'Skip step'}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </>
  )
}
