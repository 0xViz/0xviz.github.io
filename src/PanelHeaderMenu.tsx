import { useRef } from 'react'
import { MoveIcon, XIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type PanelHeaderMenuPlace = { panelId: string; x: number; y: number }

/**
 * Right-click menu of a panel header. One for all panels, opened by the panel's own handler: some
 * widgets render their header controls from the body, so a trigger around the header misses them.
 */
export function PanelHeaderMenu({
  place,
  onClose,
  onArrange,
  onRemove,
}: {
  place: PanelHeaderMenuPlace
  onClose: () => void
  onArrange: (panelId: string) => void
  /** For a widget without a header, which has no close button. */
  onRemove?: (panelId: string) => void
}) {
  const chosenRef = useRef<((panelId: string) => void) | null>(null)
  return (
    <DropdownMenu open onOpenChange={(open) => !open && onClose()}>
      <DropdownMenuTrigger asChild>
        <span aria-hidden className="fixed size-0" style={{ left: place.x, top: place.y }} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-auto min-w-0"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          // Only now: an open menu would take the focus back from the bar.
          chosenRef.current?.(place.panelId)
        }}
      >
        <DropdownMenuItem onSelect={() => (chosenRef.current = onArrange)}>
          <MoveIcon />
          {onRemove ? 'Move' : 'Move or resize'}
        </DropdownMenuItem>
        {onRemove && (
          <DropdownMenuItem onSelect={() => (chosenRef.current = onRemove)}>
            <XIcon />
            Remove
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
