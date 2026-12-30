import { useEffect, useState, type Ref } from 'react'
import { BinaryBadge } from '@/BinaryBadge'
import { formatRoundCountdown, ROUND_SECONDS } from '@/lib/polymarketRound'
import { cn } from '@/lib/utils'

/** The countdown stands out for the rest of the round from here. */
const LAST_SECONDS = 60

function useRoundCountdown(start: number) {
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return {
    text: formatRoundCountdown(start, now),
    isLast: start + ROUND_SECONDS - now <= LAST_SECONDS,
  }
}

/** The countdown at the right of a widget's first row, or in its header. */
export function BinaryRoundCountdown({ start, className }: { start: number; className?: string }) {
  const { text, isLast } = useRoundCountdown(start)
  return (
    <span
      title="Time left in this round"
      className={cn(
        'ml-auto rounded-sm px-1.5 text-lg font-semibold',
        isLast ? 'bg-foreground text-background' : 'text-foreground',
        className,
      )}
    >
      {text}
    </span>
  )
}

/** The countdown on the end line of the round. */
export function BinaryEndCountdown({ start, ref }: { start: number; ref: Ref<HTMLDivElement> }) {
  const { text, isLast } = useRoundCountdown(start)
  return (
    <BinaryBadge ref={ref} word="End" title="Time left in this round" isStrong={isLast}>
      {text}
    </BinaryBadge>
  )
}
