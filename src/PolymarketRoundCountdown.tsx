import { useEffect, useState } from 'react'
import { formatRoundCountdown, ROUND_SECONDS } from '@/lib/polymarketRound'
import { cn } from '@/lib/utils'

/** The countdown stands out for the rest of the round from here. */
const LAST_SECONDS = 60

export function PolymarketRoundCountdown({ start }: { start: number }) {
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span
      title="Time left in this round"
      className={cn(
        '-mr-0.5 rounded-sm px-1 text-xs font-semibold tabular-nums',
        start + ROUND_SECONDS - now <= LAST_SECONDS
          ? 'bg-foreground text-background'
          : 'text-foreground',
      )}
    >
      {formatRoundCountdown(start, now)}
    </span>
  )
}
