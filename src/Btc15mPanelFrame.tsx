import { useCallback, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import type { WatchlistReading } from '@/market/btc15mWatchlistFeed'
import { PolymarketRoundCountdown } from '@/PolymarketRoundCountdown'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'

/** Header with the time left, and the body above a line with its `source` once one of `readings` has a price. */
export function Btc15mPanelFrame({
  panelId,
  start,
  readings,
  source,
  children,
}: {
  panelId: string
  start: number
  readings: readonly WatchlistReading[]
  source: string
  children: ReactNode
}) {
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const findHeaderSlot = useCallback(
    (body: HTMLDivElement | null) =>
      setHeaderSlot(body && document.getElementById(panelHeaderSlotId(panelId))),
    [panelId],
  )
  return (
    <div ref={findHeaderSlot} className="@container h-full tabular-nums">
      {headerSlot &&
        createPortal(
          <>
            <div className="min-w-0 flex-1 truncate text-xs text-muted-foreground">BTC 15m</div>
            {start > 0 && <PolymarketRoundCountdown start={start} />}
          </>,
          headerSlot,
        )}
      {readings.some(({ quote }) => quote !== null) ? (
        <div className="flex flex-col gap-2">
          {children}
          <div className="truncate border-t-2 border-foreground pt-1 text-[11px]/3.5 text-muted-foreground">
            {source}
          </div>
        </div>
      ) : (
        <WidgetDataStateView
          className="min-h-0 justify-start py-0"
          state={
            readings.every(({ isMissing }) => isMissing)
              ? { status: 'error', message: 'No market can be reached. Trying again…' }
              : { status: 'loading' }
          }
        />
      )}
    </div>
  )
}

export function Btc15mHeadline({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="truncate font-heading text-lg/6 font-extrabold">{title}</div>
      <div className="truncate text-[11px]/4 font-medium text-muted-foreground uppercase">
        {children}
      </div>
    </div>
  )
}
