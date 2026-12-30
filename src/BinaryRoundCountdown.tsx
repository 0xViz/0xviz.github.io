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

/**
 * The time that is left of the round, as a bar from the line at the live price to the right. Its
 * right end comes closer to that line until the round is over; the time that has passed stays faint
 * behind it. `ref` is put at the line's place.
 */
export function BinaryRoundBand({ start, ref }: { start: number; ref: Ref<HTMLDivElement> }) {
  const { text, left } = useRoundCountdown(start)
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label="Time passed in this round"
      aria-valuemin={0}
      aria-valuemax={ROUND_SECONDS}
      aria-valuenow={Math.floor(ROUND_SECONDS - left)}
      aria-valuetext={`${text} left`}
      title={`${text} left in this round`}
      className="invisible relative h-4 shrink-0 overflow-hidden rounded-r-sm border-l-2 border-foreground bg-foreground/8 font-['Playfair_Display_Variable',Georgia,serif] text-sm/4 font-bold text-foreground lining-nums tabular-nums"
    >
      <div
        className="absolute inset-y-0 left-0 bg-foreground/40"
        style={{ width: `${(left / ROUND_SECONDS) * 100}%` }}
      />
      <span data-round-left className="relative pl-1">
        {Math.ceil(left)}
        <span className="ml-px font-sans text-[10px] font-medium opacity-70">s</span>
      </span>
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
