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

/** Left out while its part of the band is too short for it. */
function BandPercent({ value }: { value: number }) {
  return <span className="hidden @min-[28px]:inline">{value}%</span>
}

/**
 * The whole round as a band in two colors, the time that has passed and the time that is left,
 * with the countdown at its right end.
 */
export function BinaryRoundBand({ start }: { start: number }) {
  const { text, left } = useRoundCountdown(start)
  const passed = ROUND_SECONDS - left
  const percent = Math.floor((passed / ROUND_SECONDS) * 100)
  return (
    <div className="flex shrink-0 items-center gap-2" title={`${text} left in this round`}>
      <div
        role="progressbar"
        aria-label="Time passed in this round"
        aria-valuemin={0}
        aria-valuemax={ROUND_SECONDS}
        aria-valuenow={Math.floor(passed)}
        aria-valuetext={`${text} left`}
        className="flex h-4 min-w-0 flex-1 overflow-hidden rounded-sm text-[10px]/4 font-semibold text-foreground tabular-nums"
      >
        {/* Almost empty, and ends with a line at the present moment. */}
        <div
          className="@container shrink-0 border-r-2 border-foreground bg-foreground/8 text-center"
          style={{ width: `${(passed / ROUND_SECONDS) * 100}%` }}
        >
          <BandPercent value={percent} />
        </div>
        <div className="@container min-w-0 flex-1 bg-foreground/40 text-center">
          <BandPercent value={100 - percent} />
        </div>
      </div>
      {/* A font of its own; the width stays the same while the digits change. */}
      <span
        data-round-left
        className="w-[3.25rem] text-right font-['Playfair_Display_Variable',Georgia,serif] text-xl/5 font-bold text-foreground lining-nums tabular-nums"
      >
        {text}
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
