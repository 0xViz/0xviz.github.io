import { useCallback, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import { formatOdds } from '@/lib/polymarketRound'
import { cn } from '@/lib/utils'
import { BTC_15M_MARKETS, middlePrice, type Btc15mMarketId } from '@/market/btc15mMarkets'
import {
  readWatchlist,
  subscribeWatchlist,
  type WatchlistReading,
} from '@/market/btc15mWatchlistFeed'
import { pairCost } from '@/market/binaryMarkets'
import { PolymarketRoundCountdown } from '@/PolymarketRoundCountdown'
import { RoundTrendLine } from '@/RoundTrendLine'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'
import type { WidgetInstanceProps } from '@/widgets/registry/types'

const MARKET_URLS: Record<Btc15mMarketId, (start: number) => string> = {
  polymarket: (start) => `https://polymarket.com/event/btc-updown-15m-${start}`,
  lighter: (start) => `https://app.lighter.xyz/binary-options/btc-updown-15m-${start}`,
  'outfox-chainlink': () => 'https://outfox.trade/',
  'outfox-perp': () => 'https://outfox.trade/',
  'outcome-mark': () => 'https://outcome.xyz/markets/crypto/out-btc-15m',
}

const targetFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const volumeFormat = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumSignificantDigits: 3,
})
const exactTargetFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

/** The 15-minute BTC markets that are open now, one row each, with the time left in the header. */
export function Btc15mWatchlistPanel({ panelId }: WidgetInstanceProps) {
  const { start, rows } = useSyncExternalStore(subscribeWatchlist, readWatchlist, readWatchlist)
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const findHeaderSlot = useCallback(
    (body: HTMLDivElement | null) =>
      setHeaderSlot(body && document.getElementById(panelHeaderSlotId(panelId))),
    [panelId],
  )

  const readings = Object.values(rows)
  const isReady = readings.some(({ quote }) => quote !== null)
  return (
    <div ref={findHeaderSlot} className="@container h-full">
      {headerSlot &&
        createPortal(
          <>
            <div className="min-w-0 flex-1 truncate text-xs text-muted-foreground">BTC 15m</div>
            {start > 0 && <PolymarketRoundCountdown start={start} />}
          </>,
          headerSlot,
        )}
      {isReady ? (
        <Table className="text-xs tabular-nums">
          <TableHeader>
            <TableRow className="hover:bg-transparent [&>th]:h-5 [&>th]:px-1 [&>th]:text-[11px] [&>th]:font-normal [&>th]:text-muted-foreground">
              <TableHead>Market</TableHead>
              <TableHead className="text-right">Up</TableHead>
              <TableHead className="text-right">Down</TableHead>
              <TableHead
                title="Price of one Up and one Down together, before fees. One of them pays 100¢, so less than 100¢ is a profit."
                className="hidden text-right @min-[300px]:table-cell"
              >
                Cost
              </TableHead>
              <TableHead
                title="Contracts traded on this market. Each one pays $1 if it wins."
                className="hidden text-right @min-[350px]:table-cell"
              >
                Vol
              </TableHead>
              <TableHead className="hidden text-right @min-[240px]:table-cell">Target</TableHead>
              <TableHead
                title="Price of Up in this round. Green above 50¢, red below."
                className="hidden text-right @min-[400px]:table-cell"
              >
                Trend
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {BTC_15M_MARKETS.map(({ id, name, detail }) => (
              <WatchlistRow
                key={id}
                name={name}
                detail={detail}
                url={MARKET_URLS[id](start)}
                reading={rows[id]}
              />
            ))}
          </TableBody>
        </Table>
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

function rowNote({ quote, live, isMissing }: WatchlistReading, hasPrice: boolean) {
  if (!quote) return isMissing ? 'No open market for this round' : 'Loading'
  if (!live) return 'Reconnecting'
  return hasPrice ? undefined : 'Buyers and sellers are too far apart for a price'
}

function WatchlistRow({
  name,
  detail,
  url,
  reading,
}: {
  name: string
  detail: string
  url: string
  reading: WatchlistReading
}) {
  const { quote, target, volume, trend, live } = reading
  const cost = quote && pairCost(quote)
  const up = quote && middlePrice(quote)
  const odds = up === null ? null : formatOdds(up)
  return (
    <TableRow
      title={rowNote(reading, odds !== null)}
      className={cn('[&>td]:px-1 [&>td]:py-0.5', quote && !live && 'opacity-50')}
    >
      <TableCell className="w-full max-w-0">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          title={`Open ${name} (${detail})`}
          className="block truncate font-medium hover:underline"
        >
          {name}
          <span className="block truncate text-[10px]/3 font-normal text-muted-foreground">
            {detail}
          </span>
        </a>
      </TableCell>
      <TableCell className="text-right font-semibold text-win">{odds?.up ?? '–'}</TableCell>
      <TableCell className="text-right font-semibold text-down">{odds?.down ?? '–'}</TableCell>
      <TableCell
        className={cn(
          'hidden text-right @min-[300px]:table-cell',
          cost !== null && cost < 100 ? 'font-semibold text-win' : 'text-muted-foreground',
        )}
      >
        {cost === null ? '–' : `${cost.toFixed(1)}¢`}
      </TableCell>
      <TableCell
        title={volume === null ? undefined : `${targetFormat.format(volume)} contracts`}
        className="hidden text-right text-muted-foreground @min-[350px]:table-cell"
      >
        {volume === null ? '–' : volumeFormat.format(volume)}
      </TableCell>
      <TableCell
        title={target === null ? undefined : `$${exactTargetFormat.format(target)}`}
        className="hidden text-right text-muted-foreground @min-[240px]:table-cell"
      >
        {target === null ? '–' : `$${targetFormat.format(target)}`}
      </TableCell>
      <TableCell className="hidden @min-[400px]:table-cell">
        <RoundTrendLine points={trend} falling={(up ?? trend.at(-1)?.value ?? 50) < 50} />
      </TableCell>
    </TableRow>
  )
}
