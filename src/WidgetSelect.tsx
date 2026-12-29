import { useState, type ReactNode } from 'react'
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
import { loadClosedPanels, type ClosedPanel } from '@/lib/closedPanels'
import { resolvePanelInstance } from './panels'
import { shellButtonClass } from './shellButtonClass'
import { HeaderIconTooltip } from './widgetSettings/HeaderIconTooltip'
import { WIDGET_REGISTRY } from '@/widgets/registry'

const MAX_SHOWN_CLOSED_PANELS = 5

type WidgetMenuProps = {
  workspaceId: string
  onAdd: (templateId: string) => void
  onReopen: (panel: ClosedPanel) => void
  align?: 'center' | 'end'
  /** The button that opens the menu. */
  children: ReactNode
}

/** The Widgets menu of the header. */
export function WidgetSelect({
  panelCount,
  ...menu
}: Omit<WidgetMenuProps, 'align' | 'children'> & { panelCount: number }) {
  return (
    <WidgetMenu {...menu}>
      <HeaderIconTooltip label={`Add widget (${panelCount} open)`}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-sm" className={shellButtonClass()} aria-label="Add widget">
            <BlocksIcon />
          </Button>
        </DropdownMenuTrigger>
      </HeaderIconTooltip>
    </WidgetMenu>
  )
}

/** The same menu in the middle of an empty workspace. */
export function EmptyWorkspaceMenu(menu: Omit<WidgetMenuProps, 'children' | 'align'>) {
  return (
    <WidgetMenu {...menu} align="center">
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="lg" className={shellButtonClass()}>
          <PlusIcon data-icon="inline-start" />
          Add a widget
        </Button>
      </DropdownMenuTrigger>
    </WidgetMenu>
  )
}

function WidgetMenu({ workspaceId, onAdd, onReopen, align = 'end', children }: WidgetMenuProps) {
  const [closedPanels, setClosedPanels] = useState<ClosedPanel[]>([])
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) setClosedPanels(loadClosedPanels(workspaceId).slice(0, MAX_SHOWN_CLOSED_PANELS))
      }}
    >
      {children}
      <DropdownMenuContent align={align} className="w-auto min-w-0">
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
