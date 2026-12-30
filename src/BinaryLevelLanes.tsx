import type { LivelineLayout } from 'liveline'
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { LevelPointer } from '@/BinaryLiquidationLevels'
import { bandPlaces, CANDLE_REACH, candleXAt } from '@/lib/binaryChartPaint'
import { LANE_FLOOR_USD, laneRows, laneStep, laneStrength, paintLane, type LaneRow } from '@/lib/binaryLevelLanes'
import { LEVEL_REACH, nearestDistances, type LevelDistance } from '@/lib/binaryLargeLevels'
import type { StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
import { cn } from '@/lib/utils'
import { formatLiquidationLevelsCumulativeUsd } from '@/market/liquidationLevelsCumulative'
import { liquidationLevelsFeed } from '@/market/liquidationLevelsFeed'
import { describeLiquidationLevelsStatus } from '@/market/liquidationLevelsNotice'
import type { LiquidationLevelsSettings } from '@/market/liquidationLevelsSettings'
import { tpslLevelsFeed } from '@/market/tpslLevelsFeed'

/**
 * The lanes from the left. A color tells what the orders do when the price gets there: a short above
 * the price is closed by buying, a long's profit above it is taken by selling.
 */
const LANES = [
  { name: 'TP', title: 'Take profits', above: 'sell', below: 'buy' },
  { name: 'LIQ', title: 'Liquidations', above: 'buy', below: 'sell' },
  { name: 'SL', title: 'Stop losses', above: 'buy', below: 'sell' },
] as const
const TAKE_PROFITS = 0

/** The note on the connection needs this many pixels. */
const NOTE_WIDTH = 145

type Lanes = {
  places: ReturnType<typeof bandPlaces>
  top: number
  bottom: number
  /** The nearest large level of each lane, also out of view. */
  distances: ReturnType<typeof nearestDistances>[]
  stale: boolean[]
  /** Said while the liquidations are not up to date. */
  note: { text: string; right: number } | null
}

type Hovered = { title: string; row: LaneRow; right: number; y: number }

/** Liquidations, stops and profits at their prices, as three lanes beside the price axis. */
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
  useEffect(() => {
    let painted = ''
    return addPainter((layout) => {
      const element = canvas.current
      if (!element) return
      const { price, settings } = latest.current
      const stale = staleLanes()
      const at = pointer.current
      const { w, h, pad, toY } = layout
      const ratio = window.devicePixelRatio || 1
      const next = [
        w, h, pad.top, pad.right, toY(0), toY(1000), ratio, price, at?.x, at?.y, ...stale,
        liquidationLevelsFeed.status().phase,
        settings.longColor, settings.shortColor, liquidationLevelsFeed.revision(),
        tpslLevelsFeed.revision('stop_losses'), tpslLevelsFeed.revision('take_profits'),
      ].join()
      // The price axis stands still most of the time.
      if (next === painted) return
      painted = next

      const width = w - pad.right
      const height = h - pad.bottom - pad.top
      const places = bandPlaces(width)
      const books = readBooks(layout, price)
      const context = prepare(element, { top: pad.top, width, height, ratio })
      if (!context) return
      // Liquidations and stops are the same traders' dollars and share a scale; profits have their own.
      const closing = laneStrength(books.filter((_, index) => index !== TAKE_PROFITS).flat())
      const taking = laneStrength(books[TAKE_PROFITS])
      const colors = { buy: settings.longColor, sell: settings.shortColor }
      LANES.forEach(({ above, below }, index) => {
        const isDashed = index === TAKE_PROFITS
        paintLane(
          context,
          books[index],
          isDashed ? taking : closing,
          { ...places[index], height, toY: (price) => toY(price) - pad.top },
          { above: colors[above], below: colors[below] },
          { isDashed, opacity: stale[index] ? 0.4 : 1 },
        )
      })
      const distances = laneBooks().map((book) =>
        nearestDistances(
          book.iterateRange(price * (1 - LEVEL_REACH), price * (1 + LEVEL_REACH)),
          price,
        ),
      )
      setLanes({ places, top: pad.top, bottom: h - pad.bottom, distances, stale, note: readNote(layout) })

      const lane = at
        ? places.findIndex(({ left, width }) => at.x >= left && at.x <= left + width)
        : -1
      const row = at && books[lane]?.find(({ low, high }) => at.y >= toY(high) && at.y < toY(low))
      setHovered(
        row && at.y <= h - pad.bottom && Math.max(row.above, row.below) >= LANE_FLOOR_USD
          ? { title: LANES[lane].title, row, right: w - places[0].left + 4, y: at.y }
          : null,
      )
    })
  }, [addPainter, pointer])

  return (
    <>
      <canvas ref={canvas} data-levels data-level-lanes className="pointer-events-none absolute left-0" />
      {lanes?.places.map(({ left, width }, index) => (
        <div
          key={LANES[index].name}
          data-band={LANES[index].name}
          data-stale={lanes.stale[index]}
          title={`${LANES[index].title} · Hyperliquid data`}
          style={{ left, width, height: lanes.bottom }}
          className="pointer-events-none absolute top-0 z-10 text-center font-medium tabular-nums data-[stale=true]:opacity-40"
        >
          <span className="block text-[9px]/3 text-muted-foreground">{LANES[index].name}</span>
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
    profits,
    describeLiquidationLevelsStatus({ enabled: true, status: liquidationLevelsFeed.status() }) !== null,
    stops,
  ]
}

/** Left of the candle. Without room for it the faint lanes say it. */
function readNote(layout: LivelineLayout): Lanes['note'] {
  const status = liquidationLevelsFeed.status()
  if (describeLiquidationLevelsStatus({ enabled: true, status }) === null) return null
  const candleX = candleXAt(layout, { roundEnd: 0, isCandlePinned: true })
  if (candleX === null) return null
  const end = candleX - CANDLE_REACH - 4
  if (end < NOTE_WIDTH) return null
  const state = status.phase === 'stale' ? 'stale' : status.lastAppliedAt ? 'reconnecting' : 'connecting'
  return { text: `Liq levels · ${state}`, right: layout.w - end }
}

/** The rows of each lane, in view and half a view beyond it, so that a small move changes no strength. */
function readBooks({ h, pad, toY }: LivelineLayout, price: number) {
  const pixelsPerDollar = toY(price) - toY(price + 1)
  const step = laneStep(pixelsPerDollar)
  const height = h - pad.bottom - pad.top
  const toPrice = (y: number) => price - (y - toY(price)) / pixelsPerDollar
  // Whole rows, so that the outermost ones do not grow and shrink.
  const low = Math.floor(toPrice(h - pad.bottom + height / 2) / step) * step
  const high = Math.ceil(toPrice(pad.top - height / 2) / step) * step
  return laneBooks().map((index) => laneRows(index.iterateRange(low, high), price, step))
}

function laneBooks() {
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
