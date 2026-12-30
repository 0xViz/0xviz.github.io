import { useRef, type ReactNode } from 'react'
import type { ChartPaneRole } from '@/market/chartPaneRoles'
import type { ChartPaneHeights } from '@/market/chartPaneHeights'
import { movePaneBorder } from '@/lib/paneResize'

const KEY_STEP = 8

/** Heights of the chart and the strips below it, in pixels and in their order. */
function measure(border: HTMLElement) {
  const own = border.closest<HTMLElement>('[data-pane]')
  const panes = [...(own?.parentElement?.querySelectorAll<HTMLElement>(':scope > [data-pane]') ?? [])]
  return {
    index: own ? panes.indexOf(own) : -1,
    roles: panes.map((pane) => pane.dataset.pane as 'candle' | ChartPaneRole),
    heights: panes.map((pane) => pane.getBoundingClientRect().height),
  }
}

function moved({ index, roles, heights }: ReturnType<typeof measure>, delta: number) {
  const next = movePaneBorder(heights, index, delta)
  const ratios: ChartPaneHeights = {}
  roles.forEach((role, pane) => {
    if (role !== 'candle') ratios[role] = next[pane] / next[0]
  })
  return ratios
}

/**
 * One strip under the 15min Binary Wide chart, like an indicator pane of the Perp Chart: its top
 * border can be dragged, and a double click opens its settings.
 */
export function BinaryStripPane({
  role,
  name,
  height,
  onResize,
  onSettings,
  children,
}: {
  role: ChartPaneRole
  name: string
  /** Relative to the chart; without it the strip has its own small height. */
  height: number | undefined
  /** `isDone` is false while the border is still being dragged. */
  onResize: (heights: ChartPaneHeights, isDone: boolean) => void
  onSettings: () => void
  children: ReactNode
}) {
  const drag = useRef<{ y: number; panes: ReturnType<typeof measure> } | null>(null)
  return (
    <div
      data-pane={role}
      className="relative -mt-1 h-1/6 max-h-20 min-h-9 shrink-0 overflow-hidden"
      style={height === undefined ? undefined : { flex: `${height} 1 0px`, maxHeight: 'none' }}
      onDoubleClick={onSettings}
    >
      {children}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label={`Resize ${name}`}
        tabIndex={0}
        className="absolute inset-x-0 top-0 z-10 h-1.5 cursor-row-resize touch-none outline-none hover:bg-foreground/10 focus-visible:bg-ring/50"
        onDoubleClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { y: event.clientY, panes: measure(event.currentTarget) }
        }}
        onPointerMove={(event) => {
          if (!drag.current) return
          onResize(moved(drag.current.panes, event.clientY - drag.current.y), false)
        }}
        onPointerUp={(event) => {
          if (!drag.current) return
          const delta = event.clientY - drag.current.y
          if (delta !== 0) onResize(moved(drag.current.panes, delta), true)
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onKeyDown={(event) => {
          const step = { ArrowUp: -KEY_STEP, ArrowDown: KEY_STEP }[event.key]
          if (step === undefined) return
          event.preventDefault()
          onResize(moved(measure(event.currentTarget), step), true)
        }}
      />
    </div>
  )
}
