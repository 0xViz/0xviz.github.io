import { useRef } from 'react'
import { MoveIcon } from 'lucide-react'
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
}: {
  place: PanelHeaderMenuPlace
  onClose: () => void
  onArrange: (panelId: string) => void
}) {
  const arrangeRef = useRef(false)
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
          if (arrangeRef.current) onArrange(place.panelId)
        }}
      >
        <DropdownMenuItem onSelect={() => (arrangeRef.current = true)}>
          <MoveIcon />
          Move or resize
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
