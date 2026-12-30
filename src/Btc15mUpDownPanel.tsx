import { useSyncExternalStore } from 'react'
import { Btc15mHeadline, Btc15mPanelFrame } from '@/Btc15mPanelFrame'
import { formatOdds } from '@/lib/polymarketRound'
import { cn } from '@/lib/utils'
import {
  BTC_15M_MARKET_URLS,
  BTC_15M_MARKETS,
  describeLean,
  middlePrice,
} from '@/market/btc15mMarkets'
import { readWatchlist, subscribeWatchlist } from '@/market/btc15mWatchlistFeed'
import type { WidgetInstanceProps } from '@/widgets/registry/types'

/** A narrower part of a bar has no room for its price. */
const MIN_LABEL_PERCENT = 12

const MARKET_IDS = BTC_15M_MARKETS.map(({ id }) => id)
/** With a list of its own: only the lines of the watchlist need past prices. */
const subscribe = (listener: () => void) => subscribeWatchlist(listener, MARKET_IDS)

/** One bar per open 15-minute BTC market, split into the price of Up and the price of Down. */
export function Btc15mUpDownPanel({ panelId }: WidgetInstanceProps) {
  const { start, rows } = useSyncExternalStore(subscribe, readWatchlist, readWatchlist)
  const markets = BTC_15M_MARKETS.map(({ id, label }) => {
    const { quote, live } = rows[id]
    return { id, label: label.replace(/^HL /, ''), live, up: quote && middlePrice(quote) }
  })
  const prices = markets.flatMap(({ up }) => up ?? [])
  return (
    <Btc15mPanelFrame
      panelId={panelId}
      start={start}
      readings={Object.values(rows)}
      source="Middle of the best prices · Polymarket, Lighter, Hyperliquid"
    >
      <Btc15mHeadline title={prices.length > 0 ? describeLean(prices) : 'No prices right now'}>
        <span className="mr-1 inline-block size-2.5 bg-fill-up" />
        Up
        <span className="mr-1 ml-3 inline-block size-2.5 bg-fill-down" />
        Down
      </Btc15mHeadline>
      <ul className="flex flex-col gap-1.5">
        {markets.map(({ id, label, live, up }) => {
          const odds = up === null ? null : formatOdds(up)
          return (
            <li key={id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2">
              <a
                href={BTC_15M_MARKET_URLS[id](start)}
                target="_blank"
                rel="noreferrer"
                title={`Open ${label}`}
                className="truncate text-xs font-medium hover:underline"
              >
                {label}
              </a>
              {odds && up !== null ? (
                <div
                  title={`Up ${odds.up}, Down ${odds.down}`}
                  className={cn('flex h-6 gap-0.5 text-xs font-semibold text-fill-foreground', !live && 'opacity-50')}
                >
                  {[
                    { side: 'Up', percent: up, text: odds.up, className: 'bg-fill-up' },
                    { side: 'Down', percent: 100 - up, text: odds.down, className: 'bg-fill-down' },
                  ].map(({ side, percent, text, className }) => (
                    <div
                      key={side}
                      style={{ width: `${percent}%` }}
                      className={cn('flex items-center justify-center overflow-hidden', className)}
                    >
                      <span className={cn(percent < MIN_LABEL_PERCENT && 'sr-only')}>{text}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-6 items-center bg-muted px-2 text-xs text-muted-foreground">
                  No price
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </Btc15mPanelFrame>
  )
}
