import { useEffect, useRef } from 'react'
import { ChevronDownIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

/** Controls inside a panel have a fill and no outline; the panel around them has one. */
export const HEADER_CONTROL_TRIGGER_CLASS =
  'h-6 w-[5.25rem] shrink-0 rounded-md border border-transparent bg-input/20 px-1.5 text-xs text-foreground/70 hover:text-foreground aria-expanded:text-foreground hover:bg-input/50 aria-expanded:bg-input/50 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-expanded:bg-input/50'

/** Square icon button of the header; pair it with an `aria-label` and `HeaderIconTooltip`. */
export const HEADER_ICON_TRIGGER_CLASS =
  'flex size-6 shrink-0 items-center justify-center rounded-md border border-transparent bg-input/20 text-foreground/70 hover:text-foreground aria-expanded:text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-input/50 aria-expanded:bg-input/50 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-expanded:bg-input/50'

type HeaderSelectOption = {
  value: string
  label: string
  /** Shown on the closed control, where the label is too long. */
  shortLabel?: string
}

type HeaderSelectProps = {
  id: string
  'aria-label': string
  value?: string
  placeholder: string
  disabled?: boolean
  className?: string
  options: HeaderSelectOption[]
  onValueChange?: (value: string) => void
}

function selectedLabel(
  value: string | undefined,
  placeholder: string,
  options: HeaderSelectOption[],
) {
  if (!value) return placeholder
  const option = options.find((item) => item.value === value)
  return option?.shortLabel ?? option?.label ?? value
}

export function HeaderSelect({
  id,
  'aria-label': ariaLabel,
  value,
  placeholder,
  disabled = false,
  className,
  options,
  onValueChange,
}: HeaderSelectProps) {
  const isDisabled = disabled || options.length === 0
  const label = selectedLabel(value, placeholder, options)
  /** Set by a key on the trigger, used up by the first focus of the menu it opens. */
  const openedByKeyRef = useRef(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  /** The closed menu gave its focus back; true until the user moves on. */
  const holdsFocusRef = useRef(false)

  // A choice that reloads the panel disables the trigger for a moment, and a disabled button
  // cannot hold focus. Give it back afterwards, unless the user is somewhere else by then.
  useEffect(() => {
    if (isDisabled || !holdsFocusRef.current) return
    if (document.activeElement === document.body) triggerRef.current?.focus({ preventScroll: true })
  }, [isDisabled])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={triggerRef}
        id={id}
        disabled={isDisabled}
        aria-label={ariaLabel}
        className={cn(
          HEADER_CONTROL_TRIGGER_CLASS,
          'flex items-center justify-between gap-1 whitespace-nowrap outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        onBlur={() => {
          if (!triggerRef.current?.disabled) holdsFocusRef.current = false
        }}
        onKeyDown={() => {
          openedByKeyRef.current = true
        }}
        onPointerDown={(event) => {
          openedByKeyRef.current = false
          event.stopPropagation()
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={4}
        className="z-[200] w-auto min-w-20"
        onCloseAutoFocus={() => {
          holdsFocusRef.current = true
        }}
        onFocus={(event) => {
          // Radix would focus the first row; the keys should start from the selected one.
          if (event.target !== event.currentTarget || !openedByKeyRef.current) return
          openedByKeyRef.current = false
          const selected = event.currentTarget.querySelector<HTMLElement>('[aria-checked="true"]')
          if (!selected) return
          event.preventDefault()
          selected.focus()
        }}
      >
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => onValueChange?.(next)}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <span className="truncate">{option.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
