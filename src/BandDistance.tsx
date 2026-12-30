import type { CSSProperties } from 'react'
import type { LevelDistance } from '@/lib/binaryLargeLevels'
import { signed } from '@/lib/binaryStrips'
import { cn } from '@/lib/utils'

/** Distance and size of the nearest large level. A thin band has no room for the signs. */
export function BandDistance({
  level,
  isThin,
  hasGround = false,
  style,
}: {
  level: LevelDistance | null
  isThin: boolean
  /** Set off from what is painted behind it. */
  hasGround?: boolean
  style: CSSProperties
}) {
  if (!level) return null
  const { percent, usd } = level
  const amount = usd >= 999_500 ? `${(usd / 1e6).toFixed(1)}M` : `${Math.round(usd / 1000)}K`
  return (
    <span
      style={style}
      className={cn(
        // The bars of the levels can run behind it.
        'absolute inset-x-0 whitespace-nowrap text-foreground [-webkit-text-stroke:2px_var(--card)] [paint-order:stroke_fill]',
        hasGround && 'bg-card/75',
        isThin ? 'text-[8px]/3' : 'text-[11px]/4',
      )}
    >
      {isThin ? Math.abs(percent).toFixed(1) : signed(percent, 2)}%
      <br />
      {isThin ? amount : `$${amount}`}
    </span>
  )
}
