import type { LivelineLayout } from 'liveline'
import { useEffect, useRef, useState, type RefObject } from 'react'
import type { StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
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

/**
 * Liquidation Levels of the Perp Chart behind the curve: the same Hyperliquid positions, rules and
 * drawing, on the chart's own price axis. It never changes that axis.
 */
export function BinaryLiquidationLevels({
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
  const [hovered, setHovered] = useState<Hovered | null>(null)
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
      const problem = describeLiquidationLevelsStatus({ enabled: true, status: status() })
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
        ...Object.values(area), price, revision(), label.tone, problem, at?.x, at?.y,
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
      setNote(
        problem ?? (profile.visibleCount === 0 ? nearestLevels(price) : null),
      )
    })
  }, [addPainter, pointer])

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
      {hovered && <LevelReadout level={hovered} />}
    </>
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

function nearestLevels(price: number): string | null {
  const index = liquidationLevelsFeed.index()
  const sides = [
    ['long', index.nearestLongBelowSpot(price, price)],
    ['short', index.nearestShortAboveSpot(price, price)],
  ] as const
  const texts = sides.flatMap(([side, level]) =>
    level ? [`${side} ${signed((level.price / price - 1) * 100, 2)}%`] : [],
  )
  return texts.length > 0 ? `Nearest liq levels · ${texts.join(' · ')}` : null
}
