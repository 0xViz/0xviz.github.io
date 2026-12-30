import { useCallback, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import { formatOdds } from '@/lib/polymarketRound'
import { cn } from '@/lib/utils'
import { readPolymarketOdds, subscribePolymarketOdds } from '@/market/polymarketOddsFeed'
import { PolymarketRoundCountdown } from '@/PolymarketRoundCountdown'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'
import type { WidgetInstanceProps } from '@/widgets/registry/types'

/** Up and Down of the Polymarket round that is open now, as two numbers with the time left and its name. */
export function PolymarketOddsCardPanel({ panelId }: WidgetInstanceProps) {
  const { start, name, up, connection, isMissing } = useSyncExternalStore(
    subscribePolymarketOdds,
    readPolymarketOdds,
    readPolymarketOdds,
  )
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const findHeaderSlot = useCallback(
    (body: HTMLDivElement | null) =>
      setHeaderSlot(body && document.getElementById(panelHeaderSlotId(panelId))),
    [panelId],
  )

  const live = connection === 'open'
  const shown = up === null ? null : formatOdds(up)
  return (
    <div ref={findHeaderSlot} className="@container h-full">
      {headerSlot &&
        createPortal(
          <>
            <div className="@container min-w-0 flex-1 truncate text-xs text-muted-foreground">
              <span className="hidden @min-[110px]:inline">Poly </span>BTC 15m
            </div>
            {shown && (
              <PolymarketRoundCountdown start={start} />
            )}
            {shown && (
              <span
                role="img"
                aria-label={live ? 'Live' : 'Reconnecting'}
                // Sits where the close button appears while the pointer is over the card.
                className={cn(
                  '-mr-5 size-1.5 shrink-0 rounded-full transition-opacity group-hover/panel:opacity-0',
                  live ? 'bg-up' : 'bg-down',
                )}
              />
            )}
          </>,
          headerSlot,
        )}
      {shown ? (
        <>
          <div className="flex h-6.5 items-baseline justify-between overflow-hidden whitespace-nowrap tabular-nums @min-[160px]:justify-start @min-[160px]:gap-x-4">
            {(['Up', 'Down'] as const).map((side) => (
              <div key={side} title={`Price of ${side} on Polymarket`}>
                <span className="mr-0.5 text-[10px] text-muted-foreground @min-[120px]:text-[11px] @min-[160px]:mr-1 @min-[220px]:text-sm">
                  {side}
                </span>
                <span
                  className={cn(
                    'text-[13px]/6.5 font-semibold @min-[120px]:text-base/6.5 @min-[160px]:text-lg/6.5 @min-[220px]:text-2xl/6.5',
                    side === 'Up' ? 'text-win' : 'text-down',
                    !live && 'opacity-50',
                  )}
                >
                  {side === 'Up' ? shown.up : shown.down}
                </span>
              </div>
            ))}
          </div>
          {name && (
            <div title={name} className="line-clamp-3 text-[10px]/3 text-muted-foreground">
              {name}
            </div>
          )}
        </>
      ) : (
        <WidgetDataStateView
          className="min-h-0 justify-start py-0"
          state={
            isMissing || connection === 'reconnecting'
              ? {
                  status: 'error',
                  message: isMissing
                    ? 'No open market for this round. Trying again…'
                    : 'Polymarket cannot be reached. Trying again…',
                }
              : { status: 'loading' }
          }
        />
      )}
    </div>
  )
}
