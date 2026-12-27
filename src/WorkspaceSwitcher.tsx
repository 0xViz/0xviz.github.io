import { useState } from 'react'
import {
  LayoutDashboardIcon,
  LayoutGridIcon,
  PanelsTopLeftIcon,
  PlusIcon,
  SquareDashedIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { WORKSPACE_NAME_MAX_LENGTH } from './lib/workspaceModel'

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

type WorkspaceSwitcherProps = {
  workspaces: readonly { id: string; name?: string }[]
  activeWorkspaceId: string
  onSelect: (workspaceId: string) => void
  onRename: (workspaceId: string, name: string) => void
  onCreate: () => void
}

type WorkspaceNameInputProps = {
  name: string
  defaultName: string
  onSubmit: (name: string) => void
}

/** Enter and leaving the field save, Esc (handled by the popover) discards. */
function WorkspaceNameInput({ name, defaultName, onSubmit }: WorkspaceNameInputProps) {
  const [draft, setDraft] = useState(name)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(draft)
      }}
    >
      <Input
        autoFocus
        aria-label="Workspace name"
        placeholder={defaultName}
        maxLength={WORKSPACE_NAME_MAX_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={() => onSubmit(draft)}
      />
    </form>
  )
}

/**
 * Minimal header workspace switcher: icon-only buttons (the name is in the tooltip, a double click edits it) plus a `+`
 * button that creates and activates a new empty workspace. Sizing matches the other header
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
}: WorkspaceSwitcherProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null)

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
            <Popover
              key={workspaceId}
              open={renamingId === workspaceId}
              onOpenChange={(open) => {
                if (!open) setRenamingId(null)
              }}
            >
              <Tooltip>
                <PopoverAnchor asChild>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant={isActive ? 'secondary' : 'outline'}
                      aria-pressed={isActive}
                      aria-label={label}
                      className="shrink-0"
                      onClick={() => onSelect(workspaceId)}
                      onDoubleClick={() => setRenamingId(workspaceId)}
                    >
                      <Icon />
                    </Button>
                  </TooltipTrigger>
                </PopoverAnchor>
                <TooltipContent collisionPadding={16}>{label}</TooltipContent>
              </Tooltip>
              <PopoverContent align="start" className="w-48 p-1.5" aria-label="Rename workspace">
                <WorkspaceNameInput
                  name={name ?? ''}
                  defaultName={defaultName}
                  onSubmit={(next) => {
                    onRename(workspaceId, next)
                    setRenamingId(null)
                  }}
                />
              </PopoverContent>
            </Popover>
          )
        })}
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            aria-label="Yeni çalışma alanı ekle"
            onClick={onCreate}
          >
            <PlusIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent collisionPadding={16}>Yeni çalışma alanı ekle</TooltipContent>
      </Tooltip>
    </div>
  )
}
