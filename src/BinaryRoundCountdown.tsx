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

/** From here the remaining part of the band is too short for its seconds in a narrow panel. */
const SHORT_SECONDS = 130

/**
 * The whole round as a band in two colors: the time that has passed, and the time that is left.
 * The seconds that are left stand beside the line between them, in a font of their own.
 */
export function BinaryRoundBand({ start }: { start: number }) {
  const { text, left } = useRoundCountdown(start)
  const passed = ROUND_SECONDS - left
  const isShort = left < SHORT_SECONDS
  const seconds = (
    <span data-round-left>
      {Math.ceil(left)}
      <span className="ml-px font-sans text-[10px] font-medium opacity-70">s</span>
    </span>
  )
  return (
    <div
      role="progressbar"
      aria-label="Time passed in this round"
      aria-valuemin={0}
      aria-valuemax={ROUND_SECONDS}
      aria-valuenow={Math.floor(passed)}
      aria-valuetext={`${text} left`}
      title={`${text} left in this round`}
      className="flex h-4 shrink-0 overflow-hidden rounded-sm font-['Playfair_Display_Variable',Georgia,serif] text-sm/4 font-bold text-foreground lining-nums tabular-nums"
    >
      {/* Almost empty, and ends with a line at the present moment. */}
      <div
        className="shrink-0 border-r-2 border-foreground bg-foreground/8 pr-1 text-right"
        style={{ width: `${(passed / ROUND_SECONDS) * 100}%` }}
      >
        {isShort && seconds}
      </div>
      <div className="min-w-0 flex-1 bg-foreground/40 pl-1">{!isShort && seconds}</div>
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
