import { useRef, useState, type ReactElement } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAddWidgetNear } from '@/context/addWidgetContextValue'
import { WidgetButtonIcon } from '@/WidgetButtonIcon'
import { WidgetGallery } from '@/WidgetGallery'
import type { WidgetInstanceProps } from '@/widgets/registry/types'

/** A press that moved further than this was a drag, not a click. */
const CLICK_TOLERANCE_PX = 3

/** A button anywhere on the canvas: a click opens the widget gallery, dragging moves the button. */
export function WidgetButtonPanel({ panelId }: WidgetInstanceProps): ReactElement {
  const addWidget = useAddWidgetNear()
  const [open, setOpen] = useState(false)
  const pressRef = useRef<{ x: number; y: number } | null>(null)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="group/widget-button panel-drag-handle size-[30px] shrink-0 border-2 border-foreground/20 bg-card p-0 text-foreground hover:bg-accent active:cursor-grabbing aria-expanded:bg-accent dark:bg-card dark:hover:bg-accent"
          aria-label="Choose a widget"
          onPointerDown={(event) => {
            pressRef.current = { x: event.clientX, y: event.clientY }
          }}
          onClick={(event) => {
            const press = pressRef.current
            pressRef.current = null
            // `detail` is 0 for a click by key.
            if (!press || event.detail === 0) return
            const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y)
            if (moved > CLICK_TOLERANCE_PX) event.preventDefault()
          }}
        >
          <WidgetButtonIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={8}
        collisionPadding={8}
        aria-label="Widgets"
        className="max-h-(--radix-popover-content-available-height) w-[640px] max-w-(--radix-popover-content-available-width) gap-0 p-0"
      >
        <WidgetGallery
          onPick={(widgetId, keepOpen) => {
            addWidget(widgetId, panelId)
            if (!keepOpen) setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
