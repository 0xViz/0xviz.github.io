import { useEffect, useState, useSyncExternalStore } from 'react'
import { Btc15mHeadline, Btc15mPanelFrame } from '@/Btc15mPanelFrame'
import { cn } from '@/lib/utils'
import {
  BTC_15M_MARKET_URLS,
  BTC_15M_MARKETS,
  cheapestPair,
  SAME_BET_MARKETS,
  type Btc15mMarketId,
  type CheapestPair,
} from '@/market/btc15mMarkets'
import { readWatchlist, subscribeWatchlist } from '@/market/btc15mWatchlistFeed'
import type { WidgetInstanceProps } from '@/widgets/registry/types'

/** Lighter sends its prices only every 2 seconds, so a shorter gap can be nothing but a late price. */
const LATE_PRICE_SECONDS = 3
/** A narrower part of the bar has no room for its number. */
const MIN_LABEL_PERCENT = 6

const nameOf = (market: Btc15mMarketId) => BTC_15M_MARKETS.find(({ id }) => id === market)?.name

const subscribe = (listener: () => void) => subscribeWatchlist(listener, SAME_BET_MARKETS)

/** The cheapest Up and the cheapest Down of the markets that always end alike, against the 100¢ one of them pays. */
export function Btc15mCheapestPairPanel({ panelId }: WidgetInstanceProps) {
  const { start, rows } = useSyncExternalStore(subscribe, readWatchlist, readWatchlist)
  const pair = cheapestPair(rows)
  return (
    <Btc15mPanelFrame
      panelId={panelId}
      start={start}
      readings={SAME_BET_MARKETS.map((id) => rows[id])}
      source="Polymarket, Lighter, Outfox · same Chainlink price · before fees"
    >
      {pair ? (
        <Pair pair={pair} start={start} />
      ) : (
        <p className="text-xs text-muted-foreground">No matching offers for both sides right now.</p>
      )}
    </Btc15mPanelFrame>
  )
}

function Pair({ pair, start }: { pair: CheapestPair; start: number }) {
  const { up, down, upPrice, downPrice, cost } = pair
  const isBelow = cost < 100
  const left = Math.abs(100 - cost)
  const parts = [
    { id: 'up', value: upPrice, className: 'bg-fill-up text-fill-foreground' },
    { id: 'down', value: downPrice, className: 'bg-fill-down text-fill-foreground' },
    ...(isBelow ? [{ id: 'left', value: left, className: 'bg-profit text-profit-foreground' }] : []),
  ]
  const total = Math.max(cost, 100)
  return (
    <div className="flex flex-col gap-2">
      <Btc15mHeadline title={`Pair costs ${cost.toFixed(1)}¢`}>
        {isBelow ? (
          <PairAge key={`${start}-${up}-${down}`} />
        ) : (
          'Cheapest Up and Down across markets'
        )}
      </Btc15mHeadline>
      <div className="grid grid-cols-3 gap-1.5">
        <Tile
          value={upPrice}
          label={`Up · ${nameOf(up)}`}
          href={BTC_15M_MARKET_URLS[up](start)}
          className={parts[0].className}
        />
        <Tile
          value={downPrice}
          label={`Down · ${nameOf(down)}`}
          href={BTC_15M_MARKET_URLS[down](start)}
          className={parts[1].className}
        />
        <Tile
          value={left}
          label={isBelow ? 'Left before fees' : 'More than it pays'}
          className={isBelow ? 'bg-profit text-profit-foreground' : 'bg-muted text-foreground'}
        />
      </div>
      <div aria-hidden>
        <div className="flex h-8 gap-0.5">
          {parts.map(({ id, value, className }) => {
            const percent = (value / total) * 100
            return (
              <div
                key={id}
                style={{ width: `${percent}%` }}
                className={cn(
                  'flex items-center justify-center overflow-hidden text-sm font-semibold',
                  className,
                )}
              >
                {percent >= MIN_LABEL_PERCENT && Math.round(value)}
              </div>
            )
          })}
        </div>
        <div className="mt-0.5 flex justify-between text-[11px] text-muted-foreground">
          <span>0¢</span>
          <span>{isBelow ? 'Pays 100¢' : `Costs ${cost.toFixed(1)}¢, pays 100¢`}</span>
        </div>
      </div>
    </div>
  )
}

function Tile({
  value,
  label,
  href,
  className,
}: {
  value: number
  label: string
  href?: string
  className: string
}) {
  const Box = href ? 'a' : 'div'
  return (
    <Box
      {...(href && { href, target: '_blank', rel: 'noreferrer', title: `Open ${label}` })}
      className={cn('min-w-0 px-2 py-1.5', href && 'hover:underline', className)}
    >
      <span className="block truncate font-heading text-base/5 font-extrabold @min-[340px]:text-xl/6">
        {value.toFixed(1)}¢
      </span>
      <span className="block text-[11px]/3.5 @min-[340px]:text-xs/4">{label}</span>
    </Box>
  )
}

/** Mount one per pair: how long it has cost less than 100¢. */
function PairAge() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const since = Date.now()
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - since) / 1000)),
      1_000,
    )
    return () => window.clearInterval(timer)
  }, [])
  return seconds < LATE_PRICE_SECONDS
    ? 'Below 100¢ just now, may be a late price'
    : `Below 100¢ for ${seconds} s`
}
