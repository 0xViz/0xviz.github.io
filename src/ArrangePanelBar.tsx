import { useEffect, useRef } from 'react'
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { arrangeStepForKey, type ArrangeAction, type ArrangeDirection } from './lib/arrangePanel'
import type { PanelRect } from './lib/fillScreen'

const GROUPS = [
  { action: 'move', title: 'Move', names: ['Move left', 'Move right', 'Move up', 'Move down'] },
  { action: 'resize', title: 'Size', names: ['Narrower', 'Wider', 'Shorter', 'Taller'] },
] as const

const DIRECTIONS = [
  ['left', ArrowLeftIcon],
  ['right', ArrowRightIcon],
  ['up', ArrowUpIcon],
  ['down', ArrowDownIcon],
] as const

/** Moves and resizes one panel without dragging, by key or by click. */
export function ArrangePanelBar({
  title,
  rect,
  onStep,
  onDone,
  onCancel,
}: {
  title: string
  rect: PanelRect
  onStep: (action: ArrangeAction, direction: ArrangeDirection) => void
  onDone: () => void
  onCancel: () => void
}) {
  const doneRef = useRef<HTMLButtonElement>(null)
  useEffect(() => doneRef.current?.focus({ preventScroll: true }), [])

  return (
    <div
      role="group"
      aria-label={`Move or resize ${title}`}
      aria-describedby="arrange-panel-keys"
      className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-fit max-w-[calc(100vw-1rem)] flex-col items-center gap-2 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md ring-2 ring-foreground/10 ring-inset"
      // Safari does not focus a clicked button; without this the keys would stop working.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        const step = arrangeStepForKey(event)
        if (step) onStep(step.action, step.direction)
        else if (event.key === 'Escape') onCancel()
        else return
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {GROUPS.map((group) => (
          <div key={group.action} className="flex items-center gap-2">
            <span aria-hidden className="text-muted-foreground">
              {group.title}
            </span>
            <ButtonGroup aria-label={group.title}>
              {DIRECTIONS.map(([direction, Icon], index) => (
                <Button
                  key={direction}
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={group.names[index]}
                  onClick={() => onStep(group.action, direction)}
                >
                  <Icon />
                </Button>
              ))}
            </ButtonGroup>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button ref={doneRef} type="button" size="sm" onClick={onDone}>
            Done
          </Button>
        </div>
      </div>
      <p id="arrange-panel-keys" className="text-center text-muted-foreground">
        Arrow keys move, Shift + arrow keys resize, Esc cancels
      </p>
      <span role="status" className="sr-only">
        {`Column ${rect.x + 1}, row ${rect.y + 1}, ${rect.w} wide, ${rect.h} high`}
      </span>
    </div>
  )
}
