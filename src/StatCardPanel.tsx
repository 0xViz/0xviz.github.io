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
      <BtcPriceStat key={exchange} exchange={exchange} />
    </div>
  )
}

function BtcPriceStat({ exchange }: { exchange: TickerExchange }) {
  return (
    <StatCard
      label="BTC Price"
      format={usd.format}
      reading={useBtcPriceStat(exchange)}
      offlineMessage={`${tickerExchangeName(exchange)} cannot be reached. Trying again…`}
    />
  )
}

/** Any single number with a 24h change: it does not know what the number is. */
function StatCard({
  label,
  format,
  reading,
  offlineMessage,
}: {
  label: string
  format: (value: number) => string
  reading: StatReading
  offlineMessage: string
}) {
  const [hovered, setHovered] = useState<TrendPoint | null>(null)
  const { value, changePercent, trend, connection } = reading

  if (value === null || changePercent === null) {
    return (
      <WidgetDataStateView
        state={
          connection === 'reconnecting'
            ? { status: 'error', message: offlineMessage }
            : { status: 'loading' }
        }
      />
    )
  }

  const live = connection === 'open'
  const falling = changePercent < 0
  const ChangeIcon = falling ? ArrowDownIcon : ArrowUpIcon
  return (
    <div className="flex h-full min-h-0 flex-col px-1">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{label}</span>
        <span
          role="img"
          aria-label={live ? 'Live' : 'Reconnecting'}
          title={live ? 'Live' : 'Reconnecting'}
          className={cn('size-1.5 shrink-0 rounded-full', live ? 'bg-up' : 'bg-down')}
        />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2 overflow-hidden tabular-nums">
        <span className={cn('text-lg font-semibold @min-[220px]:text-2xl text-foreground', !live && 'opacity-50')}>
          {format(hovered?.value ?? value)}
        </span>
        {hovered ? (
          <span className="text-xs text-muted-foreground">{clock.format(hovered.time * 1000)}</span>
        ) : (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-xs',
              falling ? 'text-down' : 'text-up',
            )}
          >
            <ChangeIcon className="size-3" aria-label={falling ? 'Down' : 'Up'} />
            {Math.abs(changePercent).toFixed(2)}%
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
