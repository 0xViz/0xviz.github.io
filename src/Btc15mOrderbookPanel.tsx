import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import { cn } from '@/lib/utils'
import { btc15mOrderBookFeed } from '@/market/btc15mOrderbookFeed'
import { BTC_15M_MARKETS, type Btc15mMarketId } from '@/market/btc15mMarkets'
import {
  bookOf,
  bookRows,
  fillOrder,
  rowStep,
  type BookLevel,
  type BookRow,
  type BookSide,
  type BookSides,
} from '@/market/orderbook'
import {
  isContracts,
  MAX_CONTRACTS,
  orderbookSettingsStore,
  type OrderbookSettings,
} from '@/orderbookSettings'
import { PolymarketRoundCountdown } from '@/PolymarketRoundCountdown'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'
import type { WidgetInstanceProps } from '@/widgets/registry/types'
import { HeaderSelect } from '@/widgetSettings/HeaderSelect'

const MARKET_OPTIONS = BTC_15M_MARKETS.map(({ id, code, label }) => ({
  value: id,
  label,
  shortLabel: code,
}))

const SIDE_NAMES: Record<BookSide, string> = { up: 'Up', down: 'Down' }

/** Height of a row (`h-5`) and of the spread between both sides (`h-6`), in pixels. */
const ROW_HEIGHT = 20
const SPREAD_HEIGHT = 24

const count = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const cents = (value: number) => `${value.toFixed(1)}¢`

/** Order book of the 15-minute BTC round that is open now, and what an order would cost in it. */
export function Btc15mOrderbookPanel({ panelId }: WidgetInstanceProps) {
  const settings = usePanelSetting(orderbookSettingsStore, panelId)
  const { market, side } = settings
  const change = (next: Partial<OrderbookSettings>) =>
    orderbookSettingsStore.set(panelId, { ...settings, ...next })
  const { label } = BTC_15M_MARKETS.find(({ id }) => id === market)!
  const feed = btc15mOrderBookFeed(market)
  const { start, book, live, isMissing } = useSyncExternalStore(feed.subscribe, feed.read, feed.read)
  const shown = useMemo(() => book && bookOf(side, book), [book, side])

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
            <div className="panel-controls relative z-[51] flex shrink-0 cursor-default gap-1">
              <HeaderSelect
                id={`${panelId}-market`}
                aria-label="Market"
                className="w-[3.25rem] cursor-pointer"
                value={market}
                placeholder="Market"
                options={MARKET_OPTIONS}
                onValueChange={(value) => change({ market: value as Btc15mMarketId })}
              />
              <ToggleGroup
                type="single"
                size="sm"
                spacing={0}
                aria-label="Side"
                className="bg-input/20 dark:bg-input/30"
                value={side}
                // Radix reports an empty value when the active side is pressed again.
                onValueChange={(value) => value && change({ side: value as BookSide })}
              >
                {(['up', 'down'] as const).map((id) => (
                  <ToggleGroupItem
                    key={id}
                    value={id}
                    className="h-6 cursor-pointer text-xs text-muted-foreground data-[state=on]:bg-foreground/15 data-[state=on]:text-foreground"
                  >
                    {SIDE_NAMES[id]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div className="@container ml-1.5 min-w-0 flex-1 truncate text-xs text-muted-foreground">
              <span title={label} className="hidden @min-[48px]:inline">
                {label.replace(/^HL /, '')}
              </span>
            </div>
            {start > 0 && <PolymarketRoundCountdown start={start} />}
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
        <div className="flex h-full min-h-0 flex-col">
          <Ladder book={shown} isStale={!live} />
          <OrderCost
            asks={shown.asks}
            side={side}
            contracts={settings.contracts}
            onContractsChange={(contracts) => change({ contracts })}
          />
        </div>
      ) : (
        <WidgetDataStateView
          className="min-h-0 justify-start py-0"
          state={
            isMissing
              ? { status: 'error', message: 'No open market for this round. Trying again…' }
              : { status: 'loading' }
          }
        />
      )}
    </div>
  )
}

/** Sellers above, buyers below, the best prices in the middle; as many rows as fit. */
function Ladder({ book, isStale }: { book: BookSides; isStale: boolean }) {
  const container = useRef<HTMLDivElement>(null)
  const [rowCount, setRowCount] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const room = (entry.contentRect.height - SPREAD_HEIGHT) / 2
      setRowCount(Math.max(0, Math.floor(room / ROW_HEIGHT)))
    })
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [])

  const step = rowStep(book)
  const asks = bookRows(book.asks, 'asks', step, rowCount)
  const bids = bookRows(book.bids, 'bids', step, rowCount)
  // Huge orders wait next to 0 and 100¢, and beside them every other bar would be invisible.
  const rows = [...asks, ...bids]
  const inner = rows.filter(({ price }) => price >= 1 && price <= 99)
  const largest = Math.max(...(inner.length > 0 ? inner : rows).map(({ size }) => size))
  const bestBid = book.bids[0]?.[0]
  const bestAsk = book.asks[0]?.[0]
  const hasBoth = bestBid !== undefined && bestAsk !== undefined

  return (
    <>
      <div className="grid h-4 shrink-0 grid-cols-3 px-1 text-[10px]/4 text-muted-foreground">
        <span>Price</span>
        <span className="text-right">Contracts</span>
        <span className="text-right">Total</span>
      </div>
      <div
        ref={container}
        className={cn('flex min-h-0 flex-1 flex-col overflow-hidden', isStale && 'opacity-50')}
      >
        <Rows kind="asks" rows={asks.toReversed()} largest={largest} step={step} isEmpty={book.asks.length === 0} />
        <div
          title="Best buyer and best seller"
          className="flex h-6 shrink-0 items-center justify-between border-y px-1 text-xs whitespace-nowrap"
        >
          <span className="font-semibold">
            {hasBoth ? cents((bestBid + bestAsk) / 2) : 'No price'}
          </span>
          {hasBoth && (
            <span className="text-muted-foreground">Spread {cents(bestAsk - bestBid)}</span>
          )}
        </div>
        <Rows kind="bids" rows={bids} largest={largest} step={step} isEmpty={book.bids.length === 0} />
      </div>
    </>
  )
}

function Rows({
  kind,
  rows,
  largest,
  step,
  isEmpty,
}: {
  kind: 'asks' | 'bids'
  rows: BookRow[]
  largest: number
  step: number
  /** Nobody is on this side, which is not the same as no room for a row. */
  isEmpty: boolean
}) {
  const isAsk = kind === 'asks'
  return (
    <ul
      aria-label={isAsk ? 'Sellers' : 'Buyers'}
      className={cn('flex min-h-0 flex-1 flex-col', isAsk && 'justify-end')}
    >
      {isEmpty && (
        <li className="px-1 text-xs/5 text-muted-foreground">{isAsk ? 'No sellers' : 'No buyers'}</li>
      )}
      {rows.map(({ price, size, total }) => (
        <li key={price} className="relative grid h-5 shrink-0 grid-cols-3 items-center px-1 text-xs">
          <span
            aria-hidden
            style={{ width: `${Math.min(1, size / largest) * 100}%` }}
            className={cn('absolute inset-y-px right-0 opacity-20', isAsk ? 'bg-down' : 'bg-win')}
          />
          <span className={cn('relative font-medium', isAsk ? 'text-down' : 'text-win')}>
            {price.toFixed(step < 1 ? 1 : 0)}¢
          </span>
          <span className="relative text-right">{count.format(size)}</span>
          <span className="relative text-right text-muted-foreground">{count.format(total)}</span>
        </li>
      ))}
    </ul>
  )
}

/** What buying `contracts` at once would cost, before fees. */
function OrderCost({
  asks,
  side,
  contracts,
  onContractsChange,
}: {
  asks: readonly BookLevel[]
  side: BookSide
  contracts: number
  onContractsChange: (contracts: number) => void
}) {
  /** Text while it is edited; it may be no valid number yet. */
  const [draft, setDraft] = useState<string | null>(null)
  const fill = fillOrder(asks, contracts)
  const isInvalid = draft !== null && !isContracts(Number(draft))
  return (
    <div className="shrink-0 border-t pt-1.5">
      <div className="flex items-center gap-1.5 text-xs whitespace-nowrap">
        <span>Buy</span>
        <Input
          inputMode="numeric"
          aria-label={`Contracts of ${SIDE_NAMES[side]} to buy`}
          aria-invalid={isInvalid}
          title={`1 to ${count.format(MAX_CONTRACTS)} contracts`}
          className="h-6 w-16 text-right"
          value={draft ?? String(contracts)}
          onChange={({ target }) => {
            setDraft(target.value)
            if (isContracts(Number(target.value))) onContractsChange(Number(target.value))
          }}
          onBlur={() => setDraft(null)}
        />
        <span>{SIDE_NAMES[side]}</span>
        <span
          title="Average price before fees"
          className="ml-auto truncate text-sm font-semibold"
        >
          {fill ? cents(fill.average) : '–'}
        </span>
      </div>
      <div className="h-4 truncate text-[11px]/4 text-muted-foreground">
        {!fill
          ? 'Nobody sells right now'
          : fill.filled < contracts
            ? `Only ${count.format(fill.filled)} on offer · ${dollars.format(fill.cost)}`
            : `${dollars.format(fill.cost)} · ${cents(fill.slippage)} above best · before fees`}
      </div>
    </div>
  )
}
