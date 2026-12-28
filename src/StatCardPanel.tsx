import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import { useBtcPriceStat, type StatReading } from '@/hooks/useBtcPriceStat'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { statCardSettingsStore } from '@/statCardSettings'
import { StatTrendLine } from '@/StatTrendLine'
import type { TrendPoint } from '@/lib/statTrend'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import { cn } from '@/lib/utils'
import {
  TICKER_EXCHANGE_OPTIONS,
  tickerExchangeName,
  type TickerExchange,
} from '@/market/perpTicker'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'
import type { WidgetInstanceProps } from '@/widgets/registry/types'
import { HeaderSelect } from '@/widgetSettings/HeaderSelect'

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export function StatCardPanel({ panelId }: WidgetInstanceProps) {
  const { exchange } = usePanelSetting(statCardSettingsStore, panelId)
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const findHeaderSlot = useCallback(
    (body: HTMLDivElement | null) =>
      setHeaderSlot(body && document.getElementById(panelHeaderSlotId(panelId))),
    [panelId],
  )

  return (
    <div ref={findHeaderSlot} className="@container h-full">
      {headerSlot &&
        createPortal(
          <div className="panel-controls relative z-[51] cursor-default">
            <HeaderSelect
              id={`${panelId}-exchange`}
              aria-label="Exchange"
              className="w-[3.25rem] cursor-pointer"
              value={exchange}
              placeholder="Exchange"
              options={[...TICKER_EXCHANGE_OPTIONS]}
              onValueChange={(value) =>
                statCardSettingsStore.set(panelId, { exchange: value as TickerExchange })
              }
            />
          </div>,
          headerSlot,
        )}
      <BtcPriceStat key={exchange} exchange={exchange} headerSlot={headerSlot} />
    </div>
  )
}

function BtcPriceStat({
  exchange,
  headerSlot,
}: {
  exchange: TickerExchange
  headerSlot: HTMLElement | null
}) {
  return (
    <StatCard
      subject="BTC"
      metric="Price"
      headerSlot={headerSlot}
      format={usd.format}
      reading={useBtcPriceStat(exchange)}
      offlineMessage={`${tickerExchangeName(exchange)} cannot be reached. Trying again…`}
    />
  )
}

/** Any single number with a 24h change: it does not know what the number is. */
function StatCard({
  subject,
  metric,
  headerSlot,
  format,
  reading,
  offlineMessage,
}: {
  subject: string
  metric: string
  headerSlot: HTMLElement | null
  format: (value: number) => string
  reading: StatReading
  offlineMessage: string
}) {
  const [hovered, setHovered] = useState<TrendPoint | null>(null)
  const { value, changePercent, trend, connection } = reading

  const live = connection === 'open'
  // In the header, next to the exchange: the smallest card has one row left for the number.
  const header =
    headerSlot &&
    createPortal(
      <>
        <div className="@container ml-1.5 min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {subject}
          <span className="hidden @min-[56px]:inline"> {metric}</span>
        </div>
        {value !== null && (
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
    )

  if (value === null || changePercent === null) {
    return (
      <>
        {header}
        <WidgetDataStateView
          className="min-h-0 justify-start py-0"
          state={
            connection === 'reconnecting'
              ? { status: 'error', message: offlineMessage }
              : { status: 'loading' }
          }
        />
      </>
    )
  }

  const falling = changePercent < 0
  const [whole, fraction] = format(hovered?.value ?? value).split(/(?=\.\d+$)/)
  const ChangeIcon = falling ? ArrowDownIcon : ArrowUpIcon
  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      {/* One row high: a change that does not fit beside the number wraps out of sight. */}
      <div className="flex h-6.5 shrink-0 flex-wrap items-baseline gap-x-1 overflow-hidden tabular-nums @min-[140px]:gap-x-1.5">
        <span className={cn('text-sm/6.5 font-semibold @min-[140px]:text-base/6.5 @min-[155px]:text-lg/6.5 @min-[220px]:text-2xl/6.5 text-foreground', !live && 'opacity-50')}>
          {whole}
          {/* The narrowest cards need this room for the change. */}
          <span className="hidden @min-[155px]:inline">{fraction}</span>
        </span>
        {hovered ? (
          <span className="text-xs text-muted-foreground">{clock.format(hovered.time * 1000)}</span>
        ) : (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-[11px] @min-[140px]:text-xs',
              falling ? 'text-down' : 'text-up',
            )}
          >
            <ChangeIcon className="size-3" aria-label={falling ? 'Down' : 'Up'} />
            <span className="@min-[140px]:hidden">{Math.abs(changePercent).toFixed(1)}%</span>
            <span className="hidden @min-[140px]:inline">{Math.abs(changePercent).toFixed(2)}%</span>
            <span className="ml-0.5 hidden text-muted-foreground @min-[220px]:inline">24h</span>
          </span>
        )}
      </div>
      <StatTrendLine
        points={trend}
        value={value}
        falling={falling}
        hovered={hovered}
        onHover={setHovered}
      />
    </div>
  )
}
