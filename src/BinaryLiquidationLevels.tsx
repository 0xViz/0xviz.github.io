import type { LivelineLayout } from 'liveline'
import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  BAND_REACH,
  cumulativeLevels,
  LEVEL_BAND,
  nearestLargeLevels,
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

const BAND_OPACITY = 0.9

/** How far from the price a level is looked for, as a part of it. */
const EDGE_LEVEL_REACH = 0.1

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
}: {
  /** Takes the function that draws a frame, which the chart calls with its layout. */
  addPainter: (paint: StripPainter) => () => void
  /** Pointer on the chart, in its pixels. */
  pointer: RefObject<LevelPointer>
  price: number
  settings: LiquidationLevelsSettings
  /** Names the nearest level on each side at the chart's edge instead of in a note, and has the band. */
  hasEdgeLevels: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ price, settings })
  const [hovered, setHovered] = useState<Hovered | null>(null)
  const [edges, setEdges] = useState<EdgeLevel[]>([])
  /** Said while no bar is in view. */
  const [note, setNote] = useState<string | null>(null)
  useEffect(() => {
    latest.current = { price, settings }
  })
  // The feed is read on each frame; this keeps its connection open.
  useEffect(() => liquidationLevelsFeed.subscribeData(() => {}), [])
  useEffect(() => {
    let painted = ''
    return addPainter((layout) => {
      if (!canvas.current) return
      const { price, settings } = latest.current
      const { status, index, revision } = liquidationLevelsFeed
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
      const problem = describeLiquidationLevelsStatus({ enabled: true, status: status() })
      // Behind the levels, which start at the same edge.
      if (hasEdgeLevels && !problem) paintBand(context, ratio, area, price, settings)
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
        setEdges(problem ? [] : edgeLevels(price, area, layout.w))
        setNote(problem)
        return
      }
      setNote(problem ?? (profile.visibleCount === 0 ? nearestLevelsText(price) : null))
    })
  }, [addPainter, pointer, hasEdgeLevels])

  return (
    <>
      <canvas ref={canvas} data-levels className="pointer-events-none absolute left-0" />
      {note && !hovered && (
        <span
          title="Liquidation Levels · Hyperliquid data"
          className="pointer-events-none absolute right-20 bottom-7 z-10 text-[10px]/3 font-medium text-muted-foreground tabular-nums"
        >
          {note}
        </span>
      )}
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
 * A band beside the price axis, from no color at the live price to the strongest at the chart's top and
 * bottom, `BAND_REACH` away: the more is liquidated on the way there, the stronger.
 */
function paintBand(
  context: CanvasRenderingContext2D,
  ratio: number,
  { width, height, topPrice, bottomPrice }: PlotArea,
  price: number,
  settings: LiquidationLevelsSettings,
) {
  const near = liquidationLevelsFeed
    .index()
    .iterateRange(price * (1 - BAND_REACH), price * (1 + BAND_REACH))
  const amounts = cumulativeLevels(near, price)
  const priceY = (height * (topPrice - price)) / (topPrice - bottomPrice)
  context.save()
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  for (const [side, end, color] of [
    ['short', 0, settings.shortColor],
    ['long', height, settings.longColor],
  ] as const) {
    const gradient = context.createLinearGradient(0, priceY, 0, end)
    gradient.addColorStop(0, rgbaFromResolvedCssColor(color, 0))
    amounts[side].forEach((amount, index, { length }) => {
      // The square root keeps smaller amounts visible beside a large one.
      const opacity = BAND_OPACITY * Math.sqrt(amount)
      gradient.addColorStop((index + 1) / length, rgbaFromResolvedCssColor(color, opacity))
    })
    context.fillStyle = gradient
    const left = width - LEVEL_BAND.right - LEVEL_BAND.width
    context.fillRect(left, Math.min(priceY, end), LEVEL_BAND.width, Math.abs(end - priceY))
  }
  context.restore()
}

/** Price, distance and size of a level, at the edge it lies beyond. */
function EdgeLevelLabel({ edge, color }: { edge: EdgeLevel; color: string }) {
  const { side, price, percent, usd, y, right } = edge
  const isTop = side === 'short'
  return (
    <div
      data-edge-level={side}
      style={{ top: y, right, color }}
      // Above the candle, whose wick can reach this far.
      className="pointer-events-none absolute z-10"
    >
      <span
        className={cn(
          // Left of the band and the status dot in the corner.
          'absolute right-8 text-[10px]/3 font-medium whitespace-nowrap tabular-nums [-webkit-text-stroke:3px_var(--card)] [paint-order:stroke_fill]',
          isTop ? 'top-1' : 'bottom-1',
        )}
      >
        {isTop ? '↑' : '↓'}
        <span className="hidden @lg:inline"> {isTop ? 'Short' : 'Long'} liq</span> $
        {price.toLocaleString('en-US', { maximumFractionDigits: 0 })} · {signed(percent, 2)}% ·{' '}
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

function edgeLevels(price: number, area: PlotArea, chartWidth: number): EdgeLevel[] {
  const { top, height, width, topPrice, bottomPrice } = area
  const near = liquidationLevelsFeed
    .index()
    .iterateRange(price * (1 - EDGE_LEVEL_REACH), price * (1 + EDGE_LEVEL_REACH))
  return nearestLargeLevels(near, price)
    .filter((level) => level.price > topPrice || level.price < bottomPrice)
    .map((level) => ({
      ...level,
      percent: (level.price / price - 1) * 100,
      y: level.side === 'short' ? top : top + height,
      right: chartWidth - width,
    }))
}

function nearestLevelsText(price: number): string | null {
  const texts = nearestLevels(price).map(({ side, percent }) => `${side} ${signed(percent, 2)}%`)
  return texts.length > 0 ? `Nearest liq levels · ${texts.join(' · ')}` : null
}
