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
  const left = Math.min(ROUND_SECONDS, Math.max(0, start + ROUND_SECONDS - now))
  return {
    text: formatRoundCountdown(start, now),
    left,
    isLast: left <= LAST_SECONDS,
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

/** The whole round as a band in two colors: the time that has passed, and the time that is left. */
export function BinaryRoundBand({ start }: { start: number }) {
  const { text, left } = useRoundCountdown(start)
  const passed = ROUND_SECONDS - left
  return (
    <div
      role="progressbar"
      aria-label="Time passed in this round"
      aria-valuemin={0}
      aria-valuemax={ROUND_SECONDS}
      aria-valuenow={Math.floor(passed)}
      aria-valuetext={`${text} left`}
      title={`${text} left in this round`}
      className="flex h-3 shrink-0 overflow-hidden rounded-sm bg-foreground/40"
    >
      {/* Almost empty, and ends with a line at the present moment. */}
      <div
        className="border-r-2 border-foreground bg-card"
        style={{ width: `${(passed / ROUND_SECONDS) * 100}%` }}
      >
        <div className="h-full bg-foreground/8" />
      </div>
    </div>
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
