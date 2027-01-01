import { useSyncExternalStore } from 'react'
import type { LiveCandleDelay } from '@/market/liveCandleDelay'

/** Its own component, so the seconds it counts never render the chart panel. */
export function LiveCandleDelayNotice({ delay }: { delay: LiveCandleDelay }) {
  const notice = useSyncExternalStore(delay.subscribe, delay.getNotice)
  if (notice === null) return null
  return (
    <span data-testid="live-delay-notice" className="rounded-md bg-card/80 text-foreground">
      {notice}
    </span>
  )
}
