import type { ReactNode } from 'react'

/** Tooltip text with a softer second line for what a control does besides a click. */
export function TooltipHint({ label, hint }: { label: ReactNode; hint: string }) {
  return (
    <span className="flex flex-col">
      <span>{label}</span>{' '}
      <span className="opacity-70">{hint}</span>
    </span>
  )
}
