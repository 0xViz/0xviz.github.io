import { useState } from 'react'
import { BlocksIcon, PlusIcon, Undo2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { loadClosedPanels, type ClosedPanel } from '@/lib/closedPanels'
import { resolvePanelInstance } from './panels'
import { shellButtonClass } from './shellButtonClass'
import { WIDGET_REGISTRY } from '@/widgets/registry'

const MAX_SHOWN_CLOSED_PANELS = 5

type WidgetSelectProps = {
  panelCount: number
  workspaceId: string
  onAdd: (templateId: string) => void
  onReopen: (panel: ClosedPanel) => void
}

export function WidgetSelect({ panelCount, workspaceId, onAdd, onReopen }: WidgetSelectProps) {
  const [closedPanels, setClosedPanels] = useState<ClosedPanel[]>([])
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) setClosedPanels(loadClosedPanels(workspaceId).slice(0, MAX_SHOWN_CLOSED_PANELS))
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon-sm" className={shellButtonClass()} aria-label="Widget ekle">
              <BlocksIcon />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Add widget ({panelCount} open)</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-auto min-w-0">
        <DropdownMenuGroup>
          {WIDGET_REGISTRY.map((widget) => (
            <DropdownMenuItem key={widget.id} onSelect={() => onAdd(widget.id)}>
              <PlusIcon data-icon="inline-start" />
              {widget.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        {closedPanels.length > 0 && (
          <DropdownMenuGroup>
            <DropdownMenuSeparator />
            {closedPanels.map((panel) => (
              <DropdownMenuItem key={panel.item.i} onSelect={() => onReopen(panel)}>
                <Undo2Icon data-icon="inline-start" />
                Reopen closed {resolvePanelInstance(panel.item.i)?.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
