import { useEffect, useState, type CSSProperties } from 'react'
import { readCountdownFace } from '@/lib/countdownPoster'
import { cn } from '@/lib/utils'

/** Wakes right after every full second, so none is skipped or shown late. */
function useSecond() {
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    let timer = 0
    const tick = () => {
      setNow(Date.now() / 1000)
      timer = window.setTimeout(tick, 1005 - (Date.now() % 1000))
    }
    timer = window.setTimeout(tick, 1005 - (Date.now() % 1000))
    return () => window.clearTimeout(timer)
  }, [])
  return now
}

/** Width of the digits in `em` with their letter spacing, so they fill the poster and grow as they get fewer. */
function widthInEm(text: string) {
  const digits = text.replace(':', '').length
  return digits * 0.605 + (text.includes(':') ? 0.23 : 0)
}

/** One digit. A new one pushes the old one out at the top; digits that stay the same stand still. */
function RollingDigit({ digit }: { digit: string }) {
  const [shown, setShown] = useState({ digit, previous: '', turn: 0 })
  if (shown.digit !== digit) {
    setShown({ digit, previous: shown.digit, turn: shown.turn + 1 })
  }
  return (
    <span className="countdown-poster-digit">
      {shown.previous && (
        <span key={`out-${shown.turn}`} aria-hidden className="countdown-poster-out">
          {shown.previous}
        </span>
      )}
      <span key={`in-${shown.turn}`} className={cn(shown.previous && 'countdown-poster-in')}>
        {shown.digit}
      </span>
    </span>
  )
}

/** Counted from the right, so the seconds keep their place when the minutes lose a digit. */
function RollingNumber({ value }: { value: string }) {
  return (
    <span className="flex">
      {[...value].map((digit, index) => (
        <RollingDigit key={value.length - index} digit={digit} />
      ))}
    </span>
  )
}

/**
 * The time left in the 15-minute round (:00, :15, :30, :45) as a poster. It covers the whole panel,
 * header included, and lets the mouse through, so the panel is still dragged by its top.
 */
export function CountdownPosterPanel() {
  const { text, share, isInverted, isFinal } = readCountdownFace(useSecond())
  const [minutes, seconds] = text.split(':')
  return (
    <div
      className={cn(
        'countdown-poster pointer-events-none absolute inset-0.5 overflow-hidden rounded-[inherit] select-none',
        isInverted ? 'bg-poster-ink text-poster' : 'bg-poster text-poster-ink',
        // Two names for one effect: the change of name starts it again every second.
        isFinal && (isInverted ? 'countdown-poster-hit-odd' : 'countdown-poster-hit-even'),
      )}
    >
      <div className="countdown-poster-face">
        <div
          role="timer"
          aria-label={`${text} left`}
          className="countdown-poster-digits"
          style={
            {
              '--line-em': widthInEm(text),
              '--stack-em': widthInEm(seconds ?? minutes),
              '--stack-lines': seconds ? 2 : 1,
            } as CSSProperties
          }
        >
          <RollingNumber key={seconds ? 'minutes' : 'seconds'} value={minutes} />
          {seconds && (
            <>
              <span className="countdown-poster-colon">:</span>
              <RollingNumber key="seconds" value={seconds} />
            </>
          )}
        </div>
        <div className="countdown-poster-foot">
          <div className="countdown-poster-rule" style={{ width: `${share * 100}%` }} />
          <div className="countdown-poster-label">
            <span>15 min</span> <span>countdown</span>
          </div>
        </div>
      </div>
    </div>
  )
}
