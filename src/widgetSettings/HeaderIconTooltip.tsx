import type { ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { TooltipHint } from './TooltipHint'

/** Name of a chart header icon, in the same tooltip as the app header and the right-side bar. */
export function HeaderIconTooltip({
  label,
  hint,
  side,
  children,
}: {
  /** `null` shows no tooltip. */
  label: string | null
  /** What a double or right click does. */
  hint?: string
  side?: 'top' | 'left'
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
      {label !== null && (
        <TooltipContent side={side} collisionPadding={16}>
          {hint ? <TooltipHint label={label} hint={hint} /> : label}
        </TooltipContent>
      )}
    </Tooltip>
  )
}
