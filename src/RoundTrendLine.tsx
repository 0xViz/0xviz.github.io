import { memo, useId } from 'react'
import { placeRoundTrend } from '@/lib/roundTrend'
import type { TrendPoint } from '@/lib/statTrend'
import { trendPath } from '@/lib/statTrendGeometry'
import { cn } from '@/lib/utils'

const WIDTH = 56
const HEIGHT = 22

/** Drawn only when a point is added or the leading side changes; it never animates. */
export const RoundTrendLine = memo(function RoundTrendLine({
  points,
  falling,
}: {
  points: TrendPoint[]
  falling: boolean
}) {
  const gradientId = useId()
  const placed = placeRoundTrend(points, WIDTH, HEIGHT)
  const end = placed.at(-1)
  if (!end) return null
  const path = trendPath(placed)
  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      aria-hidden
      className={cn('ml-auto block', falling ? 'text-down' : 'text-win')}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path}V${HEIGHT}H${placed[0].x}Z`} fill={`url(#${gradientId})`} />
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.7"
        strokeWidth="1.25"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={end.x} cy={end.y} r="2" fill="currentColor" />
    </svg>
  )
})
