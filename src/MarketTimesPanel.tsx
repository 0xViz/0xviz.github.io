import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import {
  getMarketRowState,
  getNextMarketTimesWakeMs,
  MARKET_SESSIONS,
} from '@/lib/marketSessions'
export function MarketTimesPanel() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let cancelled = false
    let timeoutId = 0

    const refresh = () => {
      if (cancelled) return
      setNow(new Date())
      window.clearTimeout(timeoutId)
      timeoutId = window.setTimeout(refresh, getNextMarketTimesWakeMs())
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    timeoutId = window.setTimeout(refresh, getNextMarketTimesWakeMs())
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {MARKET_SESSIONS.map((session) => {
          const row = getMarketRowState(session, now)
          const showProgress = row.isOpen && row.progress01 != null && row.progress01 > 0

          return (
            <div
              key={session.id}
              className="border-b border-border px-1 py-2 last:border-b-0"
            >
              {/* Two lines, each sharing the width by itself: the long countdown never cuts the name. */}
              <div className="flex items-start gap-2">
                <span
                  className={cn(
                    'mt-1.5 size-1.5 shrink-0 rounded-full',
                    row.isOpen
                      ? 'bg-up shadow-[0_0_4px_color-mix(in_oklch,var(--up)_50%,transparent)]'
                      : 'bg-down shadow-[0_0_4px_color-mix(in_oklch,var(--down)_35%,transparent)]',
                  )}
                />
                <div className="min-w-0 flex-1 truncate text-xs font-medium">
                  {session.city} [{session.exchange}]
                </div>
                <div
                  className={cn(
                    'shrink-0 text-xs font-semibold tracking-wide',
                    row.isOpen ? 'text-up' : 'text-muted-foreground',
                  )}
                >
                  {row.statusLabel}
                </div>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-2 pl-3.5 tabular-nums">
                <div className="text-xs text-muted-foreground">{row.localTimeHHmm}</div>
                <div className="truncate text-[11px] text-muted-foreground/80">
                  {row.countdownLabel}
                </div>
              </div>
              {showProgress && (
                <div className="mt-1 h-0.5 overflow-hidden rounded-sm bg-muted">
                  <div
                    className="h-full rounded-sm bg-chart-2 transition-[width] duration-400 ease-out"
                    style={{ width: `${row.progress01! * 100}%` }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
