import { useState } from 'react'
import {
  LayoutDashboardIcon,
  LayoutGridIcon,
  PanelsTopLeftIcon,
  PlusIcon,
  SquareDashedIcon,
  TrashIcon,
  Undo2Icon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { loadDeletedWorkspaces } from '@/lib/deletedWorkspaces'
import { EXAMPLE_WORKSPACES } from '@/lib/firstVisit'
import { cn } from '@/lib/utils'
import { NameInput } from './NameInput'
import { shellButtonClass } from './shellButtonClass'
import { HeaderIconTooltip } from './widgetSettings/HeaderIconTooltip'

/**
 * Fixed monochrome icon cycle: workspace N always renders the same icon, whatever its id,
 * so switching workspaces never rearranges the switcher.
 */
const WORKSPACE_ICONS = [
  LayoutGridIcon,
  PanelsTopLeftIcon,
  LayoutDashboardIcon,
  SquareDashedIcon,
] as const

const MAX_SHOWN_DELETED = 5

type WorkspaceSwitcherProps = {
  workspaces: readonly { id: string; name?: string }[]
  activeWorkspaceId: string
  onSelect: (workspaceId: string) => void
  onRename: (workspaceId: string, name: string) => void
  onCreate: () => void
  onAddExample: (exampleId: string) => void
  onDelete: (workspaceId: string) => void
  onRestore: (workspaceId: string) => void
}

/**
 * Minimal header workspace switcher: icon-only buttons (the name is in the tooltip, a double click edits it, a right click deletes or restores) plus a `+`
 * button whose menu opens a new empty workspace or a copy of an example. Sizing matches the other header
 * controls (`Button size="sm"`).
 *
 * The icon strip is the only shrinkable part of the header left block: with many workspaces it
 * scrolls horizontally inside a bounded width instead of pushing Theme/Widgets/Data Source/Screen
 * Lock out of view. The `+` button sits outside that strip, so it always stays reachable.
 */
export function WorkspaceSwitcher({
  workspaces,
  activeWorkspaceId,
  onSelect,
  onRename,
  onCreate,
  onAddExample,
  onDelete,
  onRestore,
}: WorkspaceSwitcherProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null)
  const [deletedWorkspaces, setDeletedWorkspaces] = useState<{ id: string; name?: string }[]>([])

  return (
    <div className="flex min-w-0 items-center gap-1" role="group" aria-label="Workspaces">
      <div
        className="flex min-w-0 max-w-[50vw] items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        data-slot="workspace-strip"
      >
        {workspaces.map(({ id: workspaceId, name }, index) => {
          const Icon = WORKSPACE_ICONS[index % WORKSPACE_ICONS.length]
          const defaultName = `Workspace ${index + 1}`
          const label = name ?? defaultName
          const isActive = workspaceId === activeWorkspaceId

          return (
            <ContextMenu
              key={workspaceId}
              onOpenChange={(open) => {
                if (open) setDeletedWorkspaces(loadDeletedWorkspaces().slice(0, MAX_SHOWN_DELETED))
              }}
            >
              <Popover
                open={renamingId === workspaceId}
                onOpenChange={(open) => {
                  if (!open) setRenamingId(null)
                }}
              >
                <HeaderIconTooltip
                  label={label}
                  hint={
                    workspaces.length === 1
                      ? 'Double-click to rename'
                      : 'Double-click to rename, right-click to delete'
                  }
                >
                  <PopoverAnchor asChild>
                    <ContextMenuTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        variant={isActive ? 'secondary' : 'outline'}
                        aria-pressed={isActive}
                        aria-label={label}
                        data-workspace={workspaceId}
                        className={cn('shrink-0 px-1.75', shellButtonClass(isActive))}
                        onClick={() => onSelect(workspaceId)}
                        onDoubleClick={() => setRenamingId(workspaceId)}
                      >
                        <Icon />
                      </Button>
                    </ContextMenuTrigger>
                  </PopoverAnchor>
                </HeaderIconTooltip>
                <PopoverContent align="start" className="w-48 p-1.5" aria-label="Rename workspace">
                  <NameInput
                    aria-label="Workspace name"
                    name={name ?? ''}
                    defaultName={defaultName}
                    onSubmit={(next) => {
                      onRename(workspaceId, next)
                      setRenamingId(null)
                    }}
                  />
                </PopoverContent>
              </Popover>
              <ContextMenuContent className="w-auto min-w-0">
                <ContextMenuItem
                  variant="destructive"
                  disabled={workspaces.length === 1}
                  onSelect={() => setDeleting({ id: workspaceId, label })}
                >
                  <TrashIcon />
                  Delete {label}
                </ContextMenuItem>
                {deletedWorkspaces.length > 0 && <ContextMenuSeparator />}
                {deletedWorkspaces.map((deleted) => (
                  <ContextMenuItem key={deleted.id} onSelect={() => onRestore(deleted.id)}>
                    <Undo2Icon />
                    Restore {deleted.name}
                  </ContextMenuItem>
                ))}
              </ContextMenuContent>
            </ContextMenu>
          )
        })}
      </div>
      <DropdownMenu>
        <HeaderIconTooltip label="Add workspace">
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className={cn('shrink-0 px-1.75', shellButtonClass())}
              aria-label="Add workspace"
            >
              <PlusIcon />
            </Button>
          </DropdownMenuTrigger>
        </HeaderIconTooltip>
        <DropdownMenuContent align="start" className="w-auto min-w-0">
          <DropdownMenuItem onSelect={onCreate}>
            <PlusIcon />
            Empty workspace
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Examples</DropdownMenuLabel>
            {EXAMPLE_WORKSPACES.map(({ id, name }) => (
              <DropdownMenuItem key={id} onSelect={() => onAddExample(id)}>
                <PlusIcon />
                {name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={deleting !== null} onOpenChange={() => setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete workspace?</DialogTitle>
            <DialogDescription>
              “{deleting?.label}” is removed with its charts, drawings and notes. To bring it back,
              right-click any workspace and choose Restore.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                if (deleting) onDelete(deleting.id)
                setDeleting(null)
              }}
            >
              Delete workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
