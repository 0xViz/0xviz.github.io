import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { TrendPoint } from '@/lib/statTrend'
import { nearestPlaced, placeTrend, trendPath, type TrendFrame } from '@/lib/statTrendGeometry'
import { cn } from '@/lib/utils'

type StatTrendLineProps = {
  points: TrendPoint[]
  /** Live value: the line ends here. */
  value: number
  falling: boolean
  /** Color while not falling. */
  risingClassName?: string
  /** Keep it the same object: a new one draws the line again. A dashed line marks its middle. */
  frame?: TrendFrame
  hovered: TrendPoint | null
  onHover: (point: TrendPoint | null) => void
}

/** Drawn only when a price, the size or the hovered point changes; it never animates. */
export function StatTrendLine({
  points,
  value,
  falling,
  risingClassName = 'text-up',
  frame,
  hovered,
  onHover,
}: StatTrendLineProps) {
  const container = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const gradientId = useId()

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [])

  const { width, height } = size
  const placed = useMemo(() => {
    const last = points.at(-1)
    const live = last ? [...points.slice(0, -1), { ...last, value }] : []
    return placeTrend(live, width, height, frame)
  }, [points, value, width, height, frame])
  const path = useMemo(() => trendPath(placed), [placed])
  const end = placed.at(-1)
  const marked = hovered && placed.find(({ point }) => point.time === hovered.time)

  return (
    <div
      ref={container}
      aria-hidden
      className={cn('min-h-0 flex-1 overflow-hidden', falling ? 'text-down' : risingClassName)}
      onPointerMove={(event) => {
        const { left } = event.currentTarget.getBoundingClientRect()
        onHover(nearestPlaced(placed, event.clientX - left)?.point ?? null)
      }}
      onPointerLeave={() => onHover(null)}
    >
      {end && path && (
        // Half as strong as the change above it, so the number is read first.
        <svg width={width} height={height} className="block opacity-50">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {frame && (
            <line
              x2={width}
              y1={height / 2}
              y2={height / 2}
              strokeDasharray="2 3"
              className="stroke-muted-foreground/60"
            />
          )}
          <path
            d={`${path}V${height}H${placed[0].x}Z`}
            fill={`url(#${gradientId})`}
          />
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {marked && (
            <line
              x1={marked.x}
              x2={marked.x}
              y2={height}
              className="stroke-muted-foreground"
            />
          )}
          <circle
            cx={(marked || end).x}
            cy={(marked || end).y}
            r="3.5"
            fill="currentColor"
            className="stroke-card"
            strokeWidth="2"
          />
        </svg>
      )}
    </div>
  )
}
