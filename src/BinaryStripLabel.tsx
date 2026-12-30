import type { ReactNode } from 'react'

/** Name and value in the corner of a strip under the chart. */
export function BinaryStripLabel({
  title,
  name,
  children,
}: {
  title: string
  name: string
  children: ReactNode
}) {
  return (
    <span
      title={title}
      className="pointer-events-none absolute top-0 left-0 bg-card px-1 text-[10px]/3 font-medium whitespace-nowrap text-muted-foreground tabular-nums"
    >
      {name} <span className="text-foreground">{children}</span>
    </span>
  )
}
