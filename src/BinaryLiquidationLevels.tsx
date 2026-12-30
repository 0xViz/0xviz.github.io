import type { LivelineLayout } from 'liveline'
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { bandPlaces, CANDLE_REACH, candleXAt, needsLevelRow } from '@/lib/binaryChartPaint'
import {
  bandPart,
  nearestDistances,
  nearestLargeLevels,
  type LevelDistance,
} from '@/lib/binaryLargeLevels'
import type { StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
import { rgbaFromResolvedCssColor } from '@/lib/resolveCssColor'
import { cn } from '@/lib/utils'
import {
  buildLiquidationLevelsCumulativeSeries,
  formatLiquidationLevelsCumulativeUsd,
  resolveLiquidationLevelsSymmetricReadout,
  type LiquidationLevelsSymmetricReadout,
} from '@/market/liquidationLevelsCumulative'
import { liquidationLevelsFeed } from '@/market/liquidationLevelsFeed'
import {
  describeLiquidationLevelsStatus,
  formatLiquidationLevelsPriceRange,
} from '@/market/liquidationLevelsNotice'
import {
  buildLiquidationLevelsProfile,
  liquidationLevelsMaxBarWidthPx,
  type LiquidationLevelsProfile,
  type LiquidationLevelsProfileRow,
} from '@/market/liquidationLevelsProfileGeometry'
import {
  paintLiquidationLevels,
  priceLevelStatusLabel,
} from '@/market/liquidationLevelsSeriesPrimitive'
import type { LiquidationLevelsSettings } from '@/market/liquidationLevelsSettings'
import { PRICE_LEVEL_KIND_SOURCE } from '@/market/priceLevelsKind'
import { tpslLevelsFeed } from '@/market/tpslLevelsFeed'

/** A bar is one pixel high, so the pointer finds it from a little further away. */
const REACH = 4

export type LevelPointer = { x: number; y: number } | null

type Hovered = Pick<
  LiquidationLevelsProfileRow,
  'priceLow' | 'priceHigh' | 'long' | 'short' | 'count'
> & {
  symmetric: LiquidationLevelsSymmetricReadout | null
  /** Distance of the column of the bars from the chart's right edge. */
  right: number
}

/** Of the smallest and the largest level. */
const BAND_OPACITY = { min: 0.06, max: 0.9 }

/**
 * The bands from the left. Above the price are the liquidations and stops of shorts and the profits
 * of longs, and below it the other way round: the place tells the side, whatever sign an order has.
 */
const BANDS = [
  { name: 'LIQ', above: 'short', below: 'long' },
  { name: 'SL', above: 'short', below: 'long' },
  { name: 'TP', above: 'long', below: 'short' },
] as const

/** How far from the price a level is looked for, as a part of it. */
const EDGE_LEVEL_REACH = 0.1

/** A level's price, distance and size need this many pixels. */
const LABEL_WIDTH = 145

/** The nearest large level on a side, while it is out of view. */
type EdgeLevel = {
  side: 'long' | 'short'
  price: number
  percent: number
  /** Worth of the open positions at that price. */
  usd: number
  y: number
  right: number
}

type Note = {
  text: string
  /** Distance from the chart's right edge, left of the candle and the bands. */
  right?: number
}

/**
 * Liquidation Levels of the Perp Chart behind the curve: the same Hyperliquid positions, rules and
 * drawing, on the chart's own price axis. It never changes that axis.
 */
export function BinaryLiquidationLevels({
  addPainter,
  pointer,
  price,
  settings,
  hasEdgeLevels,
  readoutRow,
}: {
  /** Takes the function that draws a frame, which the chart calls with its layout. */
  addPainter: (paint: StripPainter) => () => void
  /** Pointer on the chart, in its pixels. */
  pointer: RefObject<LevelPointer>
  price: number
  settings: LiquidationLevelsSettings
  /** Names the nearest level on each side at the chart's edge instead of in a note, and has the bands. */
  hasEdgeLevels: boolean
  /** The price and time at the line: how high they are, and from which width they are there. */
  readoutRow: { height: number; minWidth: number }
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ price, settings })
  const [hovered, setHovered] = useState<Hovered | null>(null)
  const [edges, setEdges] = useState<EdgeLevel[]>([])
  /** Size of the chart without its axes, and how far the nearest large level of each band is. */
  const [bands, setBands] = useState<{
    plotWidth: number
    top: number
    bottom: number
    distances: ReturnType<typeof nearestDistances>[]
    /** Whose data is not up to date. */
    stale: boolean[]
  } | null>(null)
  /** Said while no bar is in view. */
  const [note, setNote] = useState<Note | null>(null)
  useEffect(() => {
    latest.current = { price, settings }
  })
  // The feed is read on each frame; this keeps its connection open.
  useEffect(() => liquidationLevelsFeed.subscribeData(() => {}), [])
  // One connection for the stops and the profits.
  useEffect(
    () => (hasEdgeLevels ? tpslLevelsFeed.subscribeData('stop_losses', () => {}) : undefined),
    [hasEdgeLevels],
  )
  useEffect(() => {
    let painted = ''
    return addPainter((layout) => {
      if (!canvas.current) return
      const { price, settings } = latest.current
      const { status, index, revision } = liquidationLevelsFeed
      const problem = describeLiquidationLevelsStatus({ enabled: true, status: status() })
      const orders = tpslLevelsFeed.status()
      const stale = [
        problem !== null,
        ...(['stop_losses', 'take_profits'] as const).map((channel) => {
          const { ready, resyncing } = orders.channels[channel]
          return orders.phase !== 'live' || !ready || resyncing
        }),
      ]
      const { phase, resyncing, lastAppliedAt } = status()
      const label = priceLevelStatusLabel({
        kind: 'liquidation',
        phase,
        resyncing,
        lastAppliedAt,
        ready: lastAppliedAt !== null,
        nowMs: Date.now(),
      })
      const area = plotArea(layout, price)
      const at = pointer.current
      const next = [
        ...Object.values(area), price, revision(), label.tone, at?.x, at?.y,
        ...Object.values(settings), window.devicePixelRatio,
        tpslLevelsFeed.revision('stop_losses'), tpslLevelsFeed.revision('take_profits'),
        problem, ...stale,
      ].join()
      // The price axis stands still most of the time.
      if (next === painted) return
      painted = next

      const profile = buildLiquidationLevelsProfile({
        positions: index().iterateRange(area.bottomPrice, area.topPrice),
        topPrice: area.topPrice,
        bottomPrice: area.bottomPrice,
        paneHeight: area.height,
      })
      const row = at && rowAt(profile, settings, area, at)
      const symmetric = row && settings.showSymmetricReadout
        ? resolveLiquidationLevelsSymmetricReadout({
            index: index(),
            spot: price,
            readPriceLow: row.priceLow,
            readPriceHigh: row.priceHigh,
          })
        : null
      const { context, ratio } = prepare(canvas.current, area)
      if (!context) return
      // Behind the levels, which start at the same edge.
      if (hasEdgeLevels) {
        const distances = bandBooks(price).map((book) => nearestDistances(book, price))
        paintBands(context, ratio, area, distances, stale, settings)
        setBands({
          plotWidth: area.width,
          top: area.top,
          bottom: area.top + area.height,
          distances,
          stale,
        })
      }
      paintLiquidationLevels(
        {
          context,
          horizontalPixelRatio: ratio,
          verticalPixelRatio: ratio,
          bitmapSize: canvas.current,
        },
        {
          profile,
          plotWidth: area.width,
          topPrice: area.topPrice,
          bottomPrice: area.bottomPrice,
          cumulative: settings.showCumulativeLine
            ? buildLiquidationLevelsCumulativeSeries({
                profile,
                index: index(),
                spot: price,
                topPrice: area.topPrice,
                bottomPrice: area.bottomPrice,
              })
            : null,
          pairedLevelPrice: symmetric?.pair?.price ?? null,
          settings,
          minHighlightUsd: settings.minHighlightUsd,
          selected: false,
          label,
          labelRow: 0,
        },
      )
      setHovered(
        row
          ? { ...row, symmetric, right: layout.w - area.width + columnWidth(settings, area) }
          : null,
      )
      if (hasEdgeLevels) {
        setEdges(problem ? [] : edgeLevels(price, area, layout, readoutRow))
        const room = labelRoom(layout)
        const state = phase === 'stale' ? 'stale' : lastAppliedAt ? 'reconnecting' : 'connecting'
        // Without room for it the faint bands and the dot say it.
        setNote(problem && room ? { text: `Liq levels · ${state}`, ...room } : null)
        return
      }
      const text = problem ?? (profile.visibleCount === 0 ? nearestLevelsText(price) : null)
      setNote(text === null ? null : { text })
    })
  }, [addPainter, pointer, hasEdgeLevels, readoutRow])

  return (
    <>
      <canvas ref={canvas} data-levels className="pointer-events-none absolute left-0" />
      {note && !hovered && (
        <span
          title="Liquidation Levels · Hyperliquid data"
          style={{ right: note.right }}
          className="pointer-events-none absolute right-20 bottom-7 z-10 text-[10px]/3 font-medium text-muted-foreground tabular-nums"
        >
          {note.text}
        </span>
      )}
      {bands &&
        bandPlaces(bands.plotWidth).map(({ left, width }, index) => (
          <div
            key={BANDS[index].name}
            data-band={BANDS[index].name}
            style={{ left, width, height: bands.bottom }}
            data-stale={bands.stale[index]}
            className="pointer-events-none absolute top-0 z-10 text-center font-medium tabular-nums data-[stale=true]:opacity-40"
          >
            <span className="block text-[9px]/3 text-muted-foreground">{BANDS[index].name}</span>
            {/* Below the status dot in the corner. */}
            <BandDistance
              level={bands.distances[index].above}
              isThin={width < 30}
              style={{ top: bands.top + 14 }}
            />
            <BandDistance
              level={bands.distances[index].below}
              isThin={width < 30}
              style={{ bottom: 4 }}
            />
          </div>
        ))}
      {edges.map((edge) => (
        <EdgeLevelLabel
          key={edge.side}
          edge={edge}
          color={edge.side === 'long' ? settings.longColor : settings.shortColor}
        />
      ))}
      {hovered && <LevelReadout level={hovered} />}
    </>
  )
}

/**
 * Three bands beside the price axis, each with a bar from the chart's top and one from its bottom:
 * the nearest large level above and below the price. Length and color both tell its USD on one
 * fixed scale, so equal bars are worth the same in every band, panel and moment. A full bar is half
 * the chart high wherever the price is. The rest of the band has a faint background, and a band whose
 * data is not up to date is faint as a whole.
 */
function paintBands(
  context: CanvasRenderingContext2D,
  ratio: number,
  { width: plotWidth, height }: PlotArea,
  distances: ReturnType<typeof nearestDistances>[],
  stale: boolean[],
  settings: LiquidationLevelsSettings,
) {
  const colors = { long: settings.longColor, short: settings.shortColor }
  context.save()
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  bandPlaces(plotWidth).forEach(({ left, width }, band) => {
    context.globalAlpha = stale[band] ? 0.4 : 1
    for (const [direction, end, inward] of [['above', 0, 1], ['below', height, -1]] as const) {
      const color = colors[BANDS[band][direction]]
      context.fillStyle = rgbaFromResolvedCssColor(color, BAND_OPACITY.min)
      context.fillRect(left, end, width, (inward * height) / 2)
      const level = distances[band][direction]
      if (!level) continue
      const part = bandPart(level.usd)
      const length = Math.max(2, (part * height) / 2)
      const opacity = BAND_OPACITY.min + (BAND_OPACITY.max - BAND_OPACITY.min) * part
      const gradient = context.createLinearGradient(0, end, 0, end + inward * length)
      gradient.addColorStop(0, rgbaFromResolvedCssColor(color, opacity))
      gradient.addColorStop(1, rgbaFromResolvedCssColor(color, opacity * 0.6))
      context.fillStyle = gradient
      context.fillRect(left, end, width, inward * length)
    }
  })
  context.restore()
}

/** What each band is about. */
function bandBooks(price: number) {
  return [
    liquidationLevelsFeed.index(),
    tpslLevelsFeed.index('stop_losses'),
    tpslLevelsFeed.index('take_profits'),
  ].map((index) =>
    index.iterateRange(price * (1 - EDGE_LEVEL_REACH), price * (1 + EDGE_LEVEL_REACH)),
  )
}

/** Distance and size of the nearest large level. A thin band has no room for the signs. */
function BandDistance({
  level,
  isThin,
  style,
}: {
  level: LevelDistance | null
  isThin: boolean
  style: CSSProperties
}) {
  if (!level) return null
  const { percent, usd } = level
  const amount = usd >= 999_500 ? `${(usd / 1e6).toFixed(1)}M` : `${Math.round(usd / 1000)}K`
  return (
    <span
      style={style}
      className={cn(
        // The bars of the levels can run behind it.
        'absolute inset-x-0 whitespace-nowrap text-foreground [-webkit-text-stroke:2px_var(--card)] [paint-order:stroke_fill]',
        isThin ? 'text-[8px]/3' : 'text-[11px]/4',
      )}
    >
      {isThin ? Math.abs(percent).toFixed(1) : signed(percent, 2)}%
      <br />
      {isThin ? amount : `$${amount}`}
    </span>
  )
}

/** Price, distance and size of a level, at the edge it lies beyond. */
function EdgeLevelLabel({ edge, color }: { edge: EdgeLevel; color: string }) {
  const { side, price, percent, usd, y, right } = edge
  const isTop = side === 'short'
  return (
    <div
      data-edge-level={side}
      style={{ top: y, right, color }}
      className="pointer-events-none absolute z-10"
    >
      <span
        className={cn(
          'absolute right-0 text-[10px]/3 font-medium whitespace-nowrap tabular-nums [-webkit-text-stroke:3px_var(--card)] [paint-order:stroke_fill]',
          isTop ? 'top-1' : 'bottom-1',
        )}
      >
        ${price.toLocaleString('en-US', { maximumFractionDigits: 0 })} ·{' '}
        {signed(percent, 2)}% ·{' '}
        {formatLiquidationLevelsCumulativeUsd(usd)}
      </span>
    </div>
  )
}

function LevelReadout({ level }: { level: Hovered }) {
  const btc = (size: number) => size.toLocaleString(undefined, { maximumFractionDigits: 4 })
  const sides = level.symmetric && [level.symmetric.read, level.symmetric.pair]
  return (
    <div
      role="status"
      style={{ right: level.right + 4 }}
      className="pointer-events-none absolute bottom-7 z-20 flex max-w-[70%] flex-col gap-0.5 rounded-md border border-border bg-card/95 px-2 py-1 text-[10px] text-foreground tabular-nums shadow-sm"
    >
      <span className="font-medium">Liquidation Levels · current open positions</span>
      <span>{formatLiquidationLevelsPriceRange(level.priceLow, level.priceHigh)}</span>
      <span>
        <span className="text-win">Long {btc(level.long)} BTC</span>
        {' · '}
        <span className="text-down">Short {btc(level.short)} BTC</span>
        {` · ${level.count} position${level.count === 1 ? '' : 's'}`}
      </span>
      {sides?.map(
        (side) =>
          side && (
            <span key={side.side}>
              <span className={cn(side.side === 'long' ? 'text-win' : 'text-down')}>
                {signed(side.signedPercent * 100, 2)}% →{' '}
                {formatLiquidationLevelsCumulativeUsd(side.cumulativeUsd)}
              </span>
              {` · at $${side.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            </span>
          ),
      )}
      <span className="text-muted-foreground">{PRICE_LEVEL_KIND_SOURCE.liquidation}</span>
    </div>
  )
}

type PlotArea = ReturnType<typeof plotArea>

function plotArea({ w, h, pad, toY }: LivelineLayout, price: number) {
  const zero = toY(price)
  const pixelsPerDollar = toY(price + 1) - zero
  const toPrice = (y: number) => price + (y - zero) / pixelsPerDollar
  return {
    top: pad.top,
    width: w - pad.right,
    height: h - pad.bottom - pad.top,
    topPrice: toPrice(pad.top),
    bottomPrice: toPrice(h - pad.bottom),
  }
}

function prepare(canvas: HTMLCanvasElement, { top, width, height }: PlotArea) {
  const ratio = window.devicePixelRatio || 1
  const size = { width: Math.round(width * ratio), height: Math.round(height * ratio) }
  if (canvas.width !== size.width) canvas.width = size.width
  if (canvas.height !== size.height) canvas.height = size.height
  Object.assign(canvas.style, { top: `${top}px`, width: `${width}px`, height: `${height}px` })
  const context = canvas.getContext('2d')
  context?.clearRect(0, 0, size.width, size.height)
  return { context, ratio }
}

const columnWidth = (settings: LiquidationLevelsSettings, { width }: PlotArea) =>
  liquidationLevelsMaxBarWidthPx(width, settings.maxWidthPercent)

/** The bar nearest to the pointer, while that is in the column of the bars. */
function rowAt(
  profile: LiquidationLevelsProfile,
  settings: LiquidationLevelsSettings,
  area: PlotArea,
  { x, y }: NonNullable<LevelPointer>,
) {
  const { top, width } = area
  if (x > width || x < width - columnWidth(settings, area)) return null
  const distance = (row: LiquidationLevelsProfileRow) =>
    Math.abs((row.row + 0.5) * profile.rowHeight - (y - top))
  let nearest: LiquidationLevelsProfileRow | null = null
  for (const row of profile.rows) {
    if (distance(row) <= (nearest ? distance(nearest) : REACH)) nearest = row
  }
  return nearest
}

function nearestLevels(price: number) {
  const index = liquidationLevelsFeed.index()
  const sides = [
    ['long', index.nearestLongBelowSpot(price, price)],
    ['short', index.nearestShortAboveSpot(price, price)],
  ] as const
  return sides.flatMap(([side, level]) =>
    level ? [{ side, price: level.price, percent: (level.price / price - 1) * 100 }] : [],
  )
}

/** Where a text left of the pinned candle ends; `null` without room for one. */
function labelRoom(layout: LivelineLayout): { right: number } | null {
  const candleX = candleXAt(layout, { roundEnd: 0, isCandlePinned: true })
  if (candleX === null) return null
  const end = candleX - CANDLE_REACH - 4
  return end < LABEL_WIDTH ? null : { right: layout.w - end }
}

function edgeLevels(
  price: number,
  area: PlotArea,
  layout: LivelineLayout,
  readoutRow: { height: number; minWidth: number },
): EdgeLevel[] {
  const { top, height, width, topPrice, bottomPrice } = area
  const room = labelRoom(layout)
  // The first band says the same, without the price.
  if (!room) return []
  const isBelowReadout = layout.w >= readoutRow.minWidth && needsLevelRow(width, layout.toX(Date.now() / 1000))
  const topRow = isBelowReadout ? readoutRow.height : 0
  const near = liquidationLevelsFeed
    .index()
    .iterateRange(price * (1 - EDGE_LEVEL_REACH), price * (1 + EDGE_LEVEL_REACH))
  return nearestLargeLevels(near, price)
    .filter((level) => level.price > topPrice || level.price < bottomPrice)
    .map((level) => ({
      ...level,
      percent: (level.price / price - 1) * 100,
      y: level.side === 'short' ? top + topRow : top + height,
      right: room.right,
    }))
}

function nearestLevelsText(price: number): string | null {
  const texts = nearestLevels(price).map(({ side, percent }) => `${side} ${signed(percent, 2)}%`)
  return texts.length > 0 ? `Nearest liq levels · ${texts.join(' · ')}` : null
}
