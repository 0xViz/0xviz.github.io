import type { LivelineLayout } from 'liveline'
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { LevelPointer } from '@/BinaryLiquidationLevels'
import { bandPlaces } from '@/lib/binaryChartPaint'
import {
  bookLaneRows, LANE_FLOOR_USD, laneRows, laneStep, laneStrength, largestWalls, paintLane, wallStrength, type LaneRow,
} from '@/lib/binaryLevelLanes'
import { LEVEL_REACH, nearestDistances, type LevelDistance } from '@/lib/binaryLargeLevels'
import type { StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
import { cn } from '@/lib/utils'
import { binanceSpotBookFeed } from '@/market/binanceSpotBookFeed'
import { formatLiquidationLevelsCumulativeUsd } from '@/market/liquidationLevelsCumulative'
import { liquidationLevelsFeed } from '@/market/liquidationLevelsFeed'
import { describeLiquidationLevelsStatus } from '@/market/liquidationLevelsNotice'
import type { LiquidationLevelsSettings } from '@/market/liquidationLevelsSettings'
import { tpslLevelsFeed } from '@/market/tpslLevelsFeed'

/**
 * The lanes from the left. A color tells what the orders do when the price gets there: a short above
 * the price is closed by buying, a long's profit above it is taken by selling. The order book is
 * already waiting there; it comes first because a narrow chart leaves it out.
 */
const LANES = [
  { name: 'BOOK', title: 'Order book', source: 'Binance spot', above: 'sell', below: 'buy' },
  { name: 'TP', title: 'Take profits', source: 'Hyperliquid', above: 'sell', below: 'buy' },
  { name: 'LIQ', title: 'Liquidations', source: 'Hyperliquid', above: 'buy', below: 'sell' },
  { name: 'SL', title: 'Stop losses', source: 'Hyperliquid', above: 'buy', below: 'sell' },
] as const
const BOOK = 0
const TAKE_PROFITS = 1
/** Part of the way the order book follows the difference between spot and chart price, per reading. */
const OFFSET_EASING = 0.1

/** The note on the connection needs this many pixels. */
const NOTE_WIDTH = 145

type Lanes = {
  /** Lanes left out at the start of `LANES`. All lists here are without them. */
  first: number
  places: ReturnType<typeof bandPlaces>
  top: number
  bottom: number
  /** The nearest large level of each lane, also out of view; the largest one in view of the order book. */
  distances: ReturnType<typeof nearestDistances>[]
  stale: boolean[]
  /** Said while the liquidations are not up to date. */
  note: { text: string; right: number } | null
}

type Hovered = { title: string; row: LaneRow; right: number; y: number }

/** The order book, profits, liquidations and stops at their prices, as lanes beside the price axis. */
export function BinaryLevelLanes({
  addPainter,
  pointer,
  price,
  settings,
}: {
  /** Takes the function that draws a frame, which the chart calls with its layout. */
  addPainter: (paint: StripPainter) => () => void
  /** Pointer on the chart, in its pixels. */
  pointer: RefObject<LevelPointer>
  price: number
  settings: LiquidationLevelsSettings
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ price, settings })
  const [lanes, setLanes] = useState<Lanes | null>(null)
  const [hovered, setHovered] = useState<Hovered | null>(null)
  useEffect(() => {
    latest.current = { price, settings }
  })
  // The feeds are read on each frame; this keeps their connections open.
  useEffect(() => liquidationLevelsFeed.subscribeData(() => {}), [])
  useEffect(() => tpslLevelsFeed.subscribeData('stop_losses', () => {}), [])
  const hasBook = lanes?.first === BOOK
  useEffect(() => (hasBook ? binanceSpotBookFeed.open() : undefined), [hasBook])
  useEffect(() => {
    let painted = ''
    /** What the chart's price has over the spot price. */
    let offset: number | null = null
    let bookRevision = -1
    return addPainter((layout) => {
      const element = canvas.current
      if (!element) return
      const { price, settings } = latest.current
      const stale = staleLanes()
      const { middle, revision } = binanceSpotBookFeed.read()
      if (middle === null) offset = null
      else if (revision !== bookRevision) {
        const difference = price - middle
        offset = offset === null ? difference : offset + (difference - offset) * OFFSET_EASING
      }
      bookRevision = revision
      const bookOffset = Math.round(offset ?? 0)
      const at = pointer.current
      const { w, h, pad, toY } = layout
      const ratio = window.devicePixelRatio || 1
      const next = [
        w, h, pad.top, pad.right, toY(0), toY(1000), ratio, price, at?.x, at?.y, ...stale,
        liquidationLevelsFeed.status().phase,
        settings.longColor, settings.shortColor, liquidationLevelsFeed.revision(),
        tpslLevelsFeed.revision('stop_losses'), tpslLevelsFeed.revision('take_profits'),
        revision, bookOffset,
      ].join()
      // The price axis stands still most of the time.
      if (next === painted) return
      painted = next

      const width = w - pad.right
      const height = h - pad.bottom - pad.top
      const places = bandPlaces(width)
      const first = LANES.length - places.length
      const { rows: books, view } = readBooks(layout, price, bookOffset)
      const context = prepare(element, { top: pad.top, width, height, ratio })
      if (!context) return
      // Liquidations and stops are the same traders' dollars and share a scale; the others have their own.
      const closing = laneStrength(books.slice(TAKE_PROFITS + 1).flat())
      const strengths = [wallStrength(books[BOOK]), laneStrength(books[TAKE_PROFITS]), closing, closing]
      const colors = { buy: settings.longColor, sell: settings.shortColor }
      LANES.forEach(({ above, below }, index) => {
        if (index < first) return
        const isDashed = index === TAKE_PROFITS
        paintLane(
          context,
          books[index],
          strengths[index],
          { ...places[index - first], height, toY: (price) => toY(price) - pad.top },
          { above: colors[above], below: colors[below] },
          { isDashed, opacity: stale[index] ? 0.4 : 1 },
        )
      })
      const distances = [
        largestWalls(books[BOOK], price, view),
        ...levelBooks().map((book) =>
          nearestDistances(
            book.iterateRange(price * (1 - LEVEL_REACH), price * (1 + LEVEL_REACH)),
            price,
          ),
        ),
      ]
      setLanes({
        first,
        places,
        top: pad.top,
        bottom: h - pad.bottom,
        distances: distances.slice(first),
        stale: stale.slice(first),
        note: readNote(layout),
      })

      const lane = at
        ? places.findIndex(({ left, width }) => at.x >= left && at.x <= left + width)
        : -1
      const row = at && lane >= 0 && books[lane + first].find(({ low, high }) => at.y >= toY(high) && at.y < toY(low))
      setHovered(
        row && at.y <= h - pad.bottom && Math.max(row.above, row.below) >= LANE_FLOOR_USD
          ? { title: LANES[lane + first].title, row, right: w - places[0].left + 4, y: at.y }
          : null,
      )
    })
  }, [addPainter, pointer])

  return (
    <>
      <canvas ref={canvas} data-levels data-level-lanes className="pointer-events-none absolute left-0" />
      {lanes?.places.map(({ left, width }, index) => (
        <div
          key={LANES[index + lanes.first].name}
          data-band={LANES[index + lanes.first].name}
          data-stale={lanes.stale[index]}
          title={`${LANES[index + lanes.first].title} · ${LANES[index + lanes.first].source} data`}
          style={{ left, width, height: lanes.bottom }}
          className="pointer-events-none absolute top-0 z-10 text-center font-medium tabular-nums data-[stale=true]:opacity-40"
        >
          <span className="block text-[9px]/3 text-muted-foreground">{LANES[index + lanes.first].name}</span>
          <BandDistance
            level={lanes.distances[index].above}
            width={width}
            style={{ top: lanes.top + 2 }}
          />
          <BandDistance
            level={lanes.distances[index].below}
            width={width}
            style={{ bottom: 2 }}
          />
        </div>
      ))}
      {lanes?.note && !hovered && (
        <span
          title="Liquidation Levels · Hyperliquid data"
          style={{ right: lanes.note.right }}
          className="pointer-events-none absolute bottom-7 z-10 text-[10px]/3 font-medium text-muted-foreground"
        >
          {lanes.note.text}
        </span>
      )}
      {hovered && <LaneReadout {...hovered} />}
    </>
  )
}

/** Whose data is not up to date. */
function staleLanes(): boolean[] {
  const orders = tpslLevelsFeed.status()
  const [stops, profits] = (['stop_losses', 'take_profits'] as const).map((channel) => {
    const { ready, resyncing } = orders.channels[channel]
    return orders.phase !== 'live' || !ready || resyncing
  })
  return [
    !binanceSpotBookFeed.read().live,
    profits,
    describeLiquidationLevelsStatus({ enabled: true, status: liquidationLevelsFeed.status() }) !== null,
    stops,
  ]
}

/** Left of the lanes. Without room for it the faint lanes say it. */
function readNote(layout: LivelineLayout): Lanes['note'] {
  const status = liquidationLevelsFeed.status()
  if (describeLiquidationLevelsStatus({ enabled: true, status }) === null) return null
  const end = bandPlaces(layout.w - layout.pad.right)[0].left - 4
  if (end < NOTE_WIDTH) return null
  const state = status.phase === 'stale' ? 'stale' : status.lastAppliedAt ? 'reconnecting' : 'connecting'
  return { text: `Liq levels · ${state}`, right: layout.w - end }
}

/** The rows of each lane, in view and half a view beyond it, so that a small move changes no strength. */
function readBooks({ h, pad, toY }: LivelineLayout, price: number, offset: number) {
  const pixelsPerDollar = toY(price) - toY(price + 1)
  const step = laneStep(pixelsPerDollar)
  const height = h - pad.bottom - pad.top
  const toPrice = (y: number) => price - (y - toY(price)) / pixelsPerDollar
  // Whole rows, so that the outermost ones do not grow and shrink.
  const low = Math.floor(toPrice(h - pad.bottom + height / 2) / step) * step
  const high = Math.ceil(toPrice(pad.top - height / 2) / step) * step
  return {
    rows: [
      bookLaneRows(binanceSpotBookFeed.read().rows, { low, high, step, offset }),
      ...levelBooks().map((index) => laneRows(index.iterateRange(low, high), price, step)),
    ],
    view: { low: toPrice(h - pad.bottom), high: toPrice(pad.top) },
  }
}

/** Of the lanes after the order book. */
function levelBooks() {
  return [
    tpslLevelsFeed.index('take_profits'),
    liquidationLevelsFeed.index(),
    tpslLevelsFeed.index('stop_losses'),
  ]
}

function prepare(
  canvas: HTMLCanvasElement,
  { top, width, height, ratio }: { top: number; width: number; height: number; ratio: number },
) {
  const size = { width: Math.round(width * ratio), height: Math.round(height * ratio) }
  if (canvas.width !== size.width) canvas.width = size.width
  if (canvas.height !== size.height) canvas.height = size.height
  Object.assign(canvas.style, { top: `${top}px`, width: `${width}px`, height: `${height}px` })
  const context = canvas.getContext('2d')
  context?.setTransform(ratio, 0, 0, ratio, 0, 0)
  context?.clearRect(0, 0, width, height)
  return context
}

/** Price, distance and size of the nearest large level. A thin lane has no room for the signs. */
function BandDistance({
  level,
  width,
  style,
}: {
  level: LevelDistance | null
  /** Of the lane. */
  width: number
  style: CSSProperties
}) {
  if (!level) return null
  const { price, percent, usd } = level
  const whole = Math.round(price)
  const isThin = width < 30
  const amount = usd >= 999_500 ? `${(usd / 1e6).toFixed(1)}M` : `${Math.round(usd / 1000)}K`
  return (
    <span
      style={style}
      className={cn(
        // The rows of the lane run behind it.
        'absolute inset-x-0 bg-card/75 whitespace-nowrap text-foreground [-webkit-text-stroke:2px_var(--card)] [paint-order:stroke_fill]',
        isThin ? 'text-[8px]/3' : 'text-[11px]/4',
      )}
    >
      {/* The thinnest lane has no room for it. */}
      {width > 20 && (
        <>
          {isThin ? whole : whole.toLocaleString('en-US')}
          <br />
        </>
      )}
      {isThin ? Math.abs(percent).toFixed(1) : signed(percent, 2)}%
      <br />
      {isThin ? amount : `$${amount}`}
    </span>
  )
}

function LaneReadout({ title, row, right, y }: Hovered) {
  const dollars = (value: number) => `$${value.toLocaleString('en-US')}`
  return (
    <div
      role="status"
      style={{ right, top: y }}
      className="pointer-events-none absolute z-20 flex -translate-y-1/2 flex-col gap-0.5 rounded-md border border-border bg-card/95 px-2 py-1 text-[10px] whitespace-nowrap text-foreground tabular-nums shadow-sm"
    >
      <span className="font-medium">
        {title} · {formatLiquidationLevelsCumulativeUsd(row.above + row.below)}
      </span>
      <span className="text-muted-foreground">
        {dollars(row.low)} – {dollars(row.high)}
      </span>
    </div>
  )
}
