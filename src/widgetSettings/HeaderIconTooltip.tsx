import type { ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Name of a chart header icon, in the same tooltip as the app header and the right-side bar. */
export function HeaderIconTooltip({
  label,
  children,
}: {
  /** `null` shows no tooltip. */
  label: string | null
  children: ReactElement
}) {
  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger
        asChild
        onFocus={(event) => {
          // A closing menu returns the focus here, from no element. That must not name the icon;
          // tabbing to it from another control does.
          if (event.relatedTarget === null) event.preventDefault()
        }}
      >
        {children}
      </TooltipTrigger>
      {label !== null && <TooltipContent collisionPadding={16}>{label}</TooltipContent>}
    </Tooltip>
  )
}
