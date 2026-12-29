import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { NameInput } from './NameInput'
import { shellButtonClass } from './shellButtonClass'
import { TooltipHint } from './widgetSettings/TooltipHint'

type ScreenButtonProps = {
  screenNumber: number
  numeral: string
  /** User-given name in the shown workspace. */
  name: string | undefined
  isActive: boolean
  onSelect: () => void
  onRename: (name: string) => void
}

/** Right-side bar button of one screen: the name is in the tooltip, a double click edits it. */
export function ScreenButton({
  screenNumber,
  numeral,
  name,
  isActive,
  onSelect,
  onRename,
}: ScreenButtonProps) {
  const [renaming, setRenaming] = useState(false)
  const defaultLabel = `Go to Screen ${screenNumber}`

  return (
    <Popover
      open={renaming}
      onOpenChange={(open) => {
        if (!open) setRenaming(false)
      }}
    >
      <Tooltip>
        <PopoverAnchor asChild>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="icon-sm"
              variant={isActive ? 'secondary' : 'outline'}
              className={shellButtonClass(isActive)}
              aria-label={name === undefined ? defaultLabel : `${defaultLabel}: ${name}`}
              aria-pressed={isActive}
              aria-current={isActive ? 'page' : undefined}
              onClick={onSelect}
              onDoubleClick={() => setRenaming(true)}
            >
              <span aria-hidden="true">{numeral}</span>
            </Button>
          </TooltipTrigger>
        </PopoverAnchor>
        <TooltipContent side="left">
          <TooltipHint
            label={name ?? defaultLabel}
            hint={`Press m, then ${screenNumber}. Double-click to rename`}
          />
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        side="left"
        align="start"
        className="w-48 p-1.5"
        aria-label="Rename screen"
      >
        <NameInput
          aria-label="Screen name"
          name={name ?? ''}
          defaultName={`Screen ${screenNumber}`}
          onSubmit={(next) => {
            onRename(next)
            setRenaming(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
