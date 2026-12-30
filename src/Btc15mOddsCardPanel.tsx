import { useCallback, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePolymarketOdds, useWatchlistOdds, type Btc15mOdds } from '@/hooks/useBtc15mOdds'
import { useOddsTrend } from '@/hooks/useOddsTrend'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import { formatOdds, ROUND_SECONDS } from '@/lib/polymarketRound'
import type { TrendPoint } from '@/lib/statTrend'
import { cn } from '@/lib/utils'
import { BTC_15M_MARKETS, type Btc15mMarketId } from '@/market/btc15mMarkets'
import { oddsCardSettingsStore } from '@/oddsCardSettings'
import { PolymarketRoundCountdown } from '@/PolymarketRoundCountdown'
import { StatTrendLine } from '@/StatTrendLine'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'
import type { WidgetInstanceProps } from '@/widgets/registry/types'
import { HeaderSelect } from '@/widgetSettings/HeaderSelect'

const MARKET_OPTIONS = BTC_15M_MARKETS.map(({ id, name, shortName, detail }) => ({
  value: id,
  label: `${name} · ${detail}`,
  shortLabel: shortName,
}))

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Up and Down of the 15-minute BTC round that is open now on the market chosen in the header. */
export function Btc15mOddsCardPanel({ panelId }: WidgetInstanceProps) {
  const { market } = usePanelSetting(oddsCardSettingsStore, panelId)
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
              id={`${panelId}-market`}
              aria-label="Market"
              className="w-auto cursor-pointer"
              value={market}
              placeholder="Market"
              options={MARKET_OPTIONS}
              onValueChange={(value) =>
                oddsCardSettingsStore.set(panelId, { market: value as Btc15mMarketId })
              }
            />
          </div>,
          headerSlot,
        )}
      {market === 'polymarket' ? (
        <PolymarketOdds headerSlot={headerSlot} />
      ) : (
        <WatchlistOdds key={market} market={market} headerSlot={headerSlot} />
      )}
    </div>
  )
}

function PolymarketOdds({ headerSlot }: { headerSlot: HTMLElement | null }) {
  return <Odds market="polymarket" odds={usePolymarketOdds()} headerSlot={headerSlot} />
}

function WatchlistOdds({
  market,
  headerSlot,
}: {
  market: Btc15mMarketId
  headerSlot: HTMLElement | null
}) {
  return <Odds market={market} odds={useWatchlistOdds(market)} headerSlot={headerSlot} />
}

function Odds({
  market,
  odds,
  headerSlot,
}: {
  market: Btc15mMarketId
  odds: Btc15mOdds
  headerSlot: HTMLElement | null
}) {
  const { start, up, isReady, live, source, problem } = odds
  const [pointed, setPointed] = useState<TrendPoint | null>(null)
  // The pointer can rest on the line while the next round starts.
  const hovered = pointed && pointed.time >= start ? pointed : null
  const { name: exchange, detail } = BTC_15M_MARKETS.find(({ id }) => id === market)!
  const name = odds.name ?? `${exchange} · ${detail}`
  const shownUp = hovered?.value ?? up
  const shown = shownUp === null ? null : formatOdds(shownUp)
  return (
    <>
      {headerSlot &&
        createPortal(
          <>
            <div className="@container ml-1.5 min-w-0 flex-1 truncate text-xs text-muted-foreground">
              <span className="hidden @min-[48px]:inline">BTC 15m</span>
            </div>
            {isReady && <PolymarketRoundCountdown start={start} />}
            {isReady && (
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
      {isReady ? (
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex h-6.5 shrink-0 items-baseline justify-between overflow-hidden whitespace-nowrap tabular-nums @min-[160px]:justify-start @min-[160px]:gap-x-4">
            {(['Up', 'Down'] as const).map((side) => (
              <div
                key={side}
                title={
                  shown
                    ? `Price of ${side} on ${exchange}`
                    : 'Buyers and sellers are too far apart for a price'
                }
              >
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
                  {(side === 'Up' ? shown?.up : shown?.down) ?? '–'}
                </span>
              </div>
            ))}
            {hovered && (
              <span className="text-xs text-muted-foreground">
                {clock.format(hovered.time * 1000)}
              </span>
            )}
          </div>
          <div title={name} className="shrink-0 line-clamp-3 text-[10px]/3 text-muted-foreground">
            {name}
          </div>
          {source && (
            <OddsTrend
              key={`${start}-${source}`}
              market={market}
              source={source}
              start={start}
              up={up}
              live={live}
              hovered={hovered}
              onHover={setPointed}
            />
          )}
        </div>
      ) : (
        <WidgetDataStateView
          className="min-h-0 justify-start py-0"
          state={
            problem
              ? {
                  status: 'error',
                  message: problem === 'missing'
                    ? 'No open market for this round. Trying again…'
                    : `${exchange} cannot be reached. Trying again…`,
                }
              : { status: 'loading' }
          }
        />
      )}
    </>
  )
}

/** The price of Up over the whole round, from 0 to 100¢: the line grows to the right as time passes. */
function OddsTrend({
  hovered,
  onHover,
  ...round
}: Parameters<typeof useOddsTrend>[0] & {
  hovered: TrendPoint | null
  onHover: (point: TrendPoint | null) => void
}) {
  const { start, up } = round
  const points = useOddsTrend(round)
  const frame = useMemo(() => ({ from: start, to: start + ROUND_SECONDS, min: 0, max: 100 }), [start])
  const value = up ?? points.at(-1)?.value ?? 50
  return (
    <StatTrendLine
      points={points}
      value={value}
      falling={value < 50}
      risingClassName="text-win"
      frame={frame}
      hovered={hovered}
      onHover={onHover}
    />
  )
}
