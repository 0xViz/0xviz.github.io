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

/**
 * The time left in the 15-minute round (:00, :15, :30, :45) as a poster. It covers the whole panel,
 * header included, and lets the mouse through, so the panel is still dragged by its top.
 */
export function CountdownPosterPanel() {
  const { text, share, isLastMinute } = readCountdownFace(useSecond())
  const [minutes, seconds] = text.split(':')
  return (
    <div
      className={cn(
        'countdown-poster pointer-events-none absolute inset-0.5 overflow-hidden rounded-[inherit] select-none',
        isLastMinute ? 'bg-poster-ink text-poster' : 'bg-poster text-poster-ink',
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
          <span>{minutes}</span>
          {seconds && (
            <>
              <span className="countdown-poster-colon">:</span>
              <span>{seconds}</span>
            </>
          )}
        </div>
        <div className="countdown-poster-foot">
          <div className="countdown-poster-rule" style={{ width: `${share * 100}%` }} />
          <div className="countdown-poster-label">15 min countdown</div>
        </div>
      </div>
    </div>
  )
}
