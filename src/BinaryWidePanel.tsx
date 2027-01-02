import { Liveline, type LivelineLayout } from 'liveline'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { BinaryWideDialogs } from '@/BinaryWideDialogs'
import { BinaryVolumeProfile } from '@/BinaryVolumeProfile'
import { BinaryYesPrice } from '@/BinaryYesPrice'
import { BinaryStripPane } from '@/BinaryStripPane'
import { BinaryIndicatorStrip } from '@/BinaryIndicatorStrip'
import { BinaryBadge } from '@/BinaryBadge'
import { BinaryLiquidationStrip } from '@/BinaryLiquidationStrip'
import { BinaryLevelLanes } from '@/BinaryLevelLanes'
import { BinaryLiquidationLevels, type LevelPointer } from '@/BinaryLiquidationLevels'
import { BinaryEndCountdown, BinaryRoundBand, BinaryRoundCountdown } from '@/BinaryRoundCountdown'
import { binaryWideSettingsStore } from '@/binaryWidgetSettings'
import { useBinaryChartColors, type BinaryChartColors } from '@/hooks/useBinaryChartColors'
import { useBinaryLiquidations } from '@/hooks/useBinaryLiquidations'
import { useLiquidationCoverage } from '@/hooks/useLiquidationCoverage'
import { useBinaryRound } from '@/hooks/useBinaryRound'
import { useBinaryWideIndicators, type BinaryWideIndicators } from '@/hooks/useBinaryWideIndicators'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import {
  bandPlaces, candleXAt, DOT_BADGE_GAP, paintBinaryChart, liveCandleBadgePlace, takenByChart, type BinaryChartStyle,
} from '@/lib/binaryChartPaint'
import {
  pastRoundCandles,
  currentReference,
  fillGaps,
  LEAD_SECONDS,
  WIDE_PAST_SECONDS,
  type FeedPoint,
  type RoundFeed,
} from '@/lib/binaryRound'
import { ROUND_SECONDS, roundStart } from '@/lib/polymarketRound'
import { crosshairAt, valueAt, type ChartCrosshair, type StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
import { panelHeaderSlotId } from '@/lib/panelHeaderSlot'
import { cn } from '@/lib/utils'
import { WidgetDataStateView } from '@/widgets/components/WidgetDataStateView'
import type { AggregatedLiquidationEvent } from '@/market/aggregatedLiquidations'
import { chartPaneHeightsStore, type ChartPaneHeights } from '@/market/chartPaneHeights'
import { formatLiquidationEventMarkNotional } from '@/market/liquidationEventMarks'
import { liquidationEventMarkSideVisible } from '@/market/liquidationEventMarksSettings'
import { liquidationLevelsMaxBarWidthPx } from '@/market/liquidationLevelsProfileGeometry'
import { describeLiquidationCoverage } from '@/market/liveLiquidations'
import { tickerExchangeName } from '@/market/perpTicker'
import type { WidgetInstanceProps } from '@/widgets/registry/types'

const priceFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const formatPrice = (value: number) => priceFormat.format(value)
const wholeFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const formatWhole = (value: number) => wholeFormat.format(value)

/** Close to the opening price two digits would only say −0.00%. */
const formatDistance = (percent: number) =>
  `${signed(percent, Math.abs(percent) < 0.01 ? 3 : 2)}%`
const minuteFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const secondFormat = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium' })
const formatMinute = (time: number) => minuteFormat.format(time * 1000)
const formatSecond = (time: number) => secondFormat.format(time * 1000)
/** So much of the line's own height is left empty above and below it: it gets the middle third. */
const RANGE_MARGIN = 1
/** The price axis shows whole dollars, unless everything in view is closer together than this. */
const WHOLE_FROM_SPAN = 10
/** How close the pointer has to be to the middle of a liquidation mark. */
const MARK_REACH = { x: 12, y: 5 }
/** Where the badges on the start and end line begin: a part of the chart's height, in pixels. */
const BADGE_TOP = { part: 0.08, min: 8, max: 36 }
/** The price and time at the line stand above those badges; a narrower chart has no room for them. */
const READOUT = { top: 4, height: 18, minWidth: 300, gap: 6 }
/** Moves Liveline's own readout out of the chart: it is there only while the pointer is. */
const NO_TOOLTIP_Y = -100
/** Between two badges, one above the other. */
const BADGE_GAP = 2
const AXIS_WIDTH = { whole: 66, decimal: 80 }

type BinaryView = {
  /** Seconds before and after the live price. */
  past: number
  ahead: number
  /** In a chart at least this wide the live price stands so many seconds further to the right. */
  shift?: { seconds: number; minWidth: number }
  /** The candle of the round stands at the live price, not on the end line. */
  isCandleLive: boolean
  /** Free space before the curve, for the volume profile, as a part of the chart's width without the price axis. */
  leftGap?: number
  /** Lanes beside the price axis show the order book and the levels at their prices. */
  hasBands: boolean
  /** No row above the chart: only the change in this round stands in the panel's header. */
  hasHeaderRow?: boolean
  /** A band below everything shows how much of the round has passed. */
  hasRoundBand?: boolean
  /** Above the line at the live price stands only the time. */
  hidesLivePrice?: boolean
  /** Polymarket's price of Yes stands at the live price. */
  hasYesPrice?: boolean
  /** Instead of `RANGE_MARGIN`. */
  rangeMargin?: number
}

/** The live price stays in the middle; 15m has a longer past. */
function wideView(windowSecs: number): BinaryView {
  const common = { isCandleLive: false, hasBands: false }
  if (windowSecs !== ROUND_SECONDS) return { past: windowSecs, ahead: windowSecs, ...common }
  return { past: WIDE_PAST_SECONDS, ahead: LEAD_SECONDS + ROUND_SECONDS, ...common }
}

const ZOOM_VIEW: BinaryView = {
  // A narrow chart needs the room right of the live price for the lanes.
  past: 12 * 60,
  leftGap: 0.15,
  ahead: 12 * 60,
  // Otherwise 16 minutes back, so the start of the round is always in view, and 8 ahead.
  shift: { seconds: 4 * 60, minWidth: 446 },
  isCandleLive: true,
  hasBands: true,
  hasHeaderRow: true,
  hasRoundBand: true,
  hidesLivePrice: true,
  hasYesPrice: true,
  // The line gets 16 % of the height, with 42 % free above and below it.
  rangeMargin: 42 / 16,
}

export function BinaryWidePanel(props: WidgetInstanceProps) {
  const { windowSecs } = usePanelSetting(binaryWideSettingsStore, props.panelId)
  return <BinaryRoundPanel {...props} view={wideView(windowSecs)} />
}

/** 15min Binary Wide with one fixed time window, close to the live price. */
export function BinaryZoomPanel(props: WidgetInstanceProps) {
  return <BinaryRoundPanel {...props} view={ZOOM_VIEW} />
}

function BinaryRoundPanel({
  panelId,
  headerSettings,
  view,
}: WidgetInstanceProps & { view: BinaryView }) {
  const { exchange, windowSecs } = usePanelSetting(binaryWideSettingsStore, panelId)
  const { feed, connection } = useBinaryRound(exchange)
  const indicators = useBinaryWideIndicators({
    panelId,
    fields: headerSettings,
    exchange,
    windowSecs,
    hasVolumeProfile: view.leftGap !== undefined,
  })
  const colors = useBinaryChartColors()
  // The countdown stands at the end of the round, or in the first row while that is out of view.
  const [isAtEnd, setIsAtEnd] = useState(false)
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const findHeaderSlot = useCallback(
    (body: HTMLDivElement | null) =>
      setHeaderSlot(body && document.getElementById(panelHeaderSlotId(panelId))),
    [panelId],
  )

  const band = useRef<HTMLDivElement>(null)
  /** Runs every frame. */
  const moveBand = useCallback((x: number) => {
    if (!band.current) return
    band.current.style.marginLeft = `${Math.round(x) - 1}px`
    band.current.style.visibility = 'visible'
  }, [])

  const { price, tradeTime } = feed
  const points = useMemo(() => fillGaps(feed.points), [feed.points])
  const reference = currentReference(feed)

  if (price === null || tradeTime === null) {
    return (
      <WidgetDataStateView
        state={
          connection === 'reconnecting'
            ? { status: 'error', message: `${tickerExchangeName(exchange)} cannot be reached. Trying again…` }
            : { status: 'loading' }
        }
      />
    )
  }

  const start = roundStart(tradeTime)
  const live = connection === 'open'
  const change = reference ? price - reference.price : null
  const falling = change !== null && change < 0
  const row = (
    <div className="flex w-full shrink-0 items-baseline gap-2 overflow-hidden whitespace-nowrap tabular-nums">
      <span
        role="img"
        aria-label={live ? 'Live' : 'Reconnecting'}
        className={cn('size-1.5 shrink-0 self-center rounded-full', live ? 'bg-up' : 'bg-down')}
      />
      {!view.hasHeaderRow && (
        <span className={cn('text-lg font-semibold text-foreground', !live && 'opacity-50')}>
          ${formatPrice(price)}
        </span>
      )}
      {change !== null && (
        <span
          title="Difference from the opening price of this round"
          className={cn('text-xs', falling ? 'text-down' : 'text-win', !live && 'opacity-50')}
        >
          {falling ? '−' : '+'}${formatPrice(Math.abs(change))}
        </span>
      )}
      {reference && !isAtEnd && !view.hasHeaderRow && <BinaryRoundCountdown start={reference.start} />}
    </div>
  )
  return (
    <div ref={findHeaderSlot} className="flex h-full min-h-0 flex-col gap-1">
      {view.hasHeaderRow ? headerSlot && createPortal(row, headerSlot) : row}
      <BinaryChart
        // Never animates from the price of one exchange to the other.
        key={exchange}
        points={points}
        price={price}
        view={view}
        start={start}
        referencePrice={reference?.price}
        range={feed.range?.start === start ? feed.range : null}
        panelId={panelId}
        indicators={indicators}
        onEndLabel={setIsAtEnd}
        onLiveX={moveBand}
        minutes={feed.minutes}
        colors={colors}
      />
      {view.hasRoundBand && <BinaryRoundBand ref={band} start={start} />}
      <BinaryWideDialogs
        panelId={panelId}
        editing={indicators.editing}
        onClose={() => indicators.setEditing(null)}
      />
    </div>
  )
}

/** Liveline with the round's start, end, opening price and two colors. */
function BinaryChart({
  panelId,
  points,
  price,
  view,
  start,
  referencePrice,
  range,
  indicators,
  minutes,
  onEndLabel,
  onLiveX,
  colors,
}: {
  panelId: string
  points: FeedPoint[]
  price: number
  view: BinaryView
  /** Start of the round being traded. */
  start: number
  referencePrice: number | undefined
  /** Highest and lowest price of the round. */
  range: RoundFeed['range']
  /** Which ones are on, with their settings. */
  indicators: BinaryWideIndicators
  /** One-minute candles for the indicator strips. */
  minutes: RoundFeed['minutes']
  /** Asks for the countdown at the end of the round, and is told whether it is shown there. */
  onEndLabel: (isShown: boolean) => void
  /** The place of the live price, from the left edge. */
  onLiveX: (x: number) => void
  colors: BinaryChartColors
}) {
  const { strips, marks, levels, volumeProfile, candleCount, liquidations: bars, setEditing } =
    indicators
  const recent = useBinaryLiquidations(marks?.minNotionalUsd ?? null)
  const liquidations = useMemo(
    () => (marks ? recent.filter(({ side }) => liquidationEventMarkSideVisible(side, marks)) : []),
    [recent, marks],
  )
  const coverage = useLiquidationCoverage(marks !== null || bars !== null)
  const coverageNote = describeLiquidationCoverage(
    coverage,
    (ms) => secondFormat.format(ms),
    (start - WIDE_PAST_SECONDS) * 1000,
  )
  const [hoveredMark, setHoveredMark] = useState<HoveredMark | null>(null)
  const savedHeights = usePanelSetting(chartPaneHeightsStore, panelId)
  /** While a border is dragged. */
  const [draggedHeights, setDraggedHeights] = useState<ChartPaneHeights | null>(null)
  const heights = { ...savedHeights, ...draggedHeights }
  const resize = (next: ChartPaneHeights, isDone: boolean) => {
    setDraggedHeights(isDone ? null : next)
    // A strip that is off keeps the height it had.
    if (isDone) chartPaneHeightsStore.set(panelId, { ...savedHeights, ...next })
  }
  /** Of the chart with its price axis. */
  const [width, setWidth] = useState(0)
  const { shift, isCandleLive, leftGap, hasBands, hidesLivePrice = false, hasYesPrice, rangeMargin = RANGE_MARGIN } = view
  const shiftSeconds = shift && width >= shift.minWidth ? shift.seconds : 0
  const past = view.past + shiftSeconds
  const ahead = view.ahead - shiftSeconds
  const area = useRef<HTMLDivElement>(null)
  const dotBadge = useRef<HTMLDivElement>(null)
  const openBadge = useRef<HTMLDivElement>(null)
  const endBadge = useRef<HTMLDivElement>(null)
  /** With its word. */
  const endBadgeWidth = useRef(0)
  const layout = useRef<LivelineLayout | null>(null)
  const pointer = useRef<LevelPointer>(null)
  /** Pointer on the chart or a strip, from their left edge. */
  const pointerX = useRef<number | null>(null)
  const line = useRef<HTMLDivElement>(null)
  /** Height of the candle at the live price, from the chart's top. */
  const candleSpan = useRef<{ top: number; bottom: number } | null>(null)
  const readout = useRef<HTMLDivElement>(null)
  const stripPainters = useRef(new Set<StripPainter>())
  const addStripPainter = useCallback((paint: StripPainter) => {
    const painters = stripPainters.current
    painters.add(paint)
    return () => {
      painters.delete(paint)
    }
  }, [])
  const pastCandles = useMemo(
    // The one at the live price counts too.
    () => (isCandleLive ? pastRoundCandles(minutes, start, candleCount - 1) : []),
    [isCandleLive, minutes, start, candleCount],
  )
  const style = {
    ...colors,
    roundStart: start, roundEnd: start + ROUND_SECONDS,
    isCandleLive,
    candle: range ? { price, high: range.high, low: range.low } : null,
    pastCandles,
    liquidations,
    liquidationAnchor: marks?.minNotionalUsd ?? 0,
    liquidationLabelFrom: marks?.labelThresholdUsd ?? Infinity,
    hasReference: referencePrice !== undefined,
    // The strips continue the chart, so nothing separates them from it.
    continuesBelow: Boolean(strips.rsi || strips.vwapDistance || bars),
    hasLongPriceLine: leftGap !== undefined,
  }
  const latestStyle = useRef<BinaryChartStyle>(style)
  const placeBadges = useCallback(
    ({ toX, w, h, pad }: LivelineLayout) => {
      // Below the readout.
      const hasReadout = w >= READOUT.minWidth
      const top = !hasReadout ? BADGE_TOP.min : pad.top + READOUT.top + READOUT.height
      const y = Math.max(top, Math.min(BADGE_TOP.max, h * BADGE_TOP.part))
      const place = (element: HTMLElement, side: 'left' | 'right' | 'none', x: number) => {
        element.dataset.side = side
        element.style.visibility = 'visible'
        element.style.transform = `translate(${side === 'left' ? x - element.offsetWidth : x}px, ${y}px)`
      }
      const open = openBadge.current
      if (open) {
        const start = toX(latestStyle.current.roundStart)
        const isOut = start < pad.left
        // Outside the round, unless the curve ends there.
        const edge = leftGap === undefined ? 0 : pad.left
        const side = isOut ? 'none' : start - edge < open.offsetWidth ? 'right' : 'left'
        place(open, side, isOut ? edge : start)
      }
      const end = endBadge.current
      if (!end) return
      const x = toX(latestStyle.current.roundEnd)
      // Not over the bands beside the price axis.
      const limit = hasBands ? bandPlaces(w - pad.right)[0].left : w
      const isShown = x <= Math.min(limit, w - pad.right)
      onEndLabel(isShown)
      if (!isShown) {
        end.style.visibility = 'hidden'
        return
      }
      // Right of the line, over the price axis and without its word if need be.
      if (end.dataset.short !== 'true') endBadgeWidth.current = end.offsetWidth
      end.dataset.short = String(x + endBadgeWidth.current > limit)
      place(end, x + end.offsetWidth > limit ? 'left' : 'right', x)
    },
    [onEndLabel, hasBands, leftGap],
  )
  const shownFrom = (points.at(-1)?.time ?? 0) - past
  const shownPrices = [price, referencePrice ?? price]
  for (const point of points) if (point.time >= shownFrom) shownPrices.push(point.value)
  const isWhole = Math.max(...shownPrices) - Math.min(...shownPrices) >= WHOLE_FROM_SPAN
  const axisWidth = isWhole ? AXIS_WIDTH.whole : AXIS_WIDTH.decimal
  const formatValue = isWhole ? formatWhole : formatPrice
  const formatTime = past > 5 * 60 ? formatMinute : formatSecond
  const latestReadout = useRef<ReadoutSource>({ points, formatValue, formatTime, hidesLivePrice })
  const keepLayout = useCallback((next: LivelineLayout) => {
    layout.current = next
    setWidth(next.w)
    placeBadges(next)
    onLiveX(next.toX(Date.now() / 1000))
    const crosshair = crosshairAt(pointerX.current, next)
    if (line.current) {
      line.current.style.visibility = crosshair ? 'visible' : 'hidden'
      if (crosshair) line.current.style.transform = `translateX(${crosshair.x - 0.5}px)`
      const span = crosshair?.isLive ? candleSpan.current : null
      line.current.style.maskImage = span
        ? `linear-gradient(#000 ${span.top}px, transparent 0 ${span.bottom}px, #000 0)`
        : ''
    }
    if (readout.current) placeReadout(readout.current, next, crosshair, latestReadout.current, latestStyle.current)
    for (const paint of stripPainters.current) {
      paint(next, area.current?.offsetTop ?? 0, crosshair)
    }
  }, [placeBadges, onLiveX])
  useEffect(() => {
    latestStyle.current = style
    latestReadout.current = { points, formatValue, formatTime, hidesLivePrice }
  })
  useEffect(() => {
    const canvas = area.current?.querySelector<HTMLCanvasElement>('canvas:not([data-levels])')
    if (!canvas) return
    return paintBinaryChart(
      canvas,
      () => latestStyle.current,
      () => layout.current,
      (dot) => {
        const element = dotBadge.current
        if (!element || !layout.current) return
        const { w, pad } = layout.current
        const { offsetWidth: width, offsetHeight: height } = element
        const right = w - pad.right
        let x = dot.x + DOT_BADGE_GAP
        let y = dot.y - height / 2
        let side = 'right'
        // Beside the dot, or behind the candle when that is in the way.
        const isLive = dot.candle && latestStyle.current.isCandleLive
        // The line leaves the candle at the live price free: its wick stands in the same place.
        candleSpan.current = isLive ? dot.candle : null
        if (isLive) {
          const size = { width, height, hang: element.scrollHeight - height }
          // Below the time at the line.
          const top = pad.top + READOUT.top + READOUT.height
          const chart = { right: bandPlaces(right)[0].left, top }
          const { points } = latestReadout.current
          const { pastCandles } = latestStyle.current
          const frame = layout.current
          ;({ x, y } = liveCandleBadgePlace(dot.x, dot.candle!, size, chart, (from, to) =>
            takenByChart(frame, dot.x, pastCandles, points, from, to)))
          side = 'none'
          // The line would run through the price of Yes.
          candleSpan.current = {
            top: Math.min(dot.candle!.top, y),
            bottom: Math.max(dot.candle!.bottom, y + height + size.hang),
          }
        } else if (dot.candle && x + width > dot.candle.left) x = Math.max(x, dot.candle.right)
        if (x + width > right) {
          // No room for either: before the candle, on the side away from the opening price.
          x = (dot.candle?.left ?? right) - width
          y += dot.isBelow ? height : -height
          side = 'none'
        }
        // Never over the badges on the start and end line: below them, without its tail.
        for (const badge of [openBadge.current, endBadge.current]) {
          if (!badge || badge.style.visibility === 'hidden') continue
          const { m41: badgeX, m42: badgeY } = new DOMMatrix(badge.style.transform)
          const below = badgeY + badge.offsetHeight + BADGE_GAP
          if (x < badgeX + badge.offsetWidth && x + width > badgeX && y < below) {
            y = below
            side = 'none'
          }
        }
        element.dataset.side = side
        element.style.visibility = 'visible'
        element.style.transform = `translate(${x}px, ${y}px)`
      },
    )
  }, [])

  const referenceLine = useMemo(
    () => (referencePrice === undefined ? undefined : { value: referencePrice }),
    [referencePrice],
  )
  /** Free space before the curve and the strips, in pixels. */
  const left = leftGap && width > 0 ? leftGap * (width - axisWidth) : undefined
  /** Liveline only follows the pointer on its own chart; this tells it about the strips. */
  const tellLiveline = (type: 'mousemove' | 'mouseleave', clientX = 0) => {
    area.current
      ?.querySelector('canvas:not([data-levels])')
      ?.parentElement?.dispatchEvent(new MouseEvent(type, { clientX }))
  }
  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col gap-1"
      style={{ '--strip-left': `${left ?? 0}px` } as CSSProperties}
      onPointerMove={({ currentTarget, clientX }) => {
        pointerX.current = clientX - currentTarget.getBoundingClientRect().left
      }}
      onMouseMove={({ target, clientX }) => {
        if (!area.current?.contains(target as Node)) tellLiveline('mousemove', clientX)
      }}
      onPointerLeave={() => {
        pointerX.current = null
        tellLiveline('mouseleave')
      }}
    >
      {/* First, so that the badges and labels stay above it. */}
      <div
        ref={line}
        data-pointer-line
        className="pointer-events-none absolute inset-y-0 left-0 invisible w-px bg-foreground/70"
      />
      {/* Behind the chart and the strips, whose lines start right of it. */}
      {volumeProfile && (
        <BinaryVolumeProfile
          addPainter={addStripPainter}
          minutes={minutes}
          start={start}
          price={price}
          candles={volumeProfile.candles}
          colors={colors}
        />
      )}
      <div
        ref={area}
        data-pane="candle"
        className="@container relative min-h-0 flex-1 overflow-hidden"
        data-reference-price={referencePrice}
        data-candles={isCandleLive ? pastCandles.length + 1 : undefined}
        onPointerMove={({ currentTarget, clientX, clientY }) => {
          const { left, top } = currentTarget.getBoundingClientRect()
          pointer.current = { x: clientX - left, y: clientY - top }
          setHoveredMark(
            markAt(liquidations, layout.current, pointer.current, style),
          )
        }}
        onDoubleClick={() => {
          // The column of the levels, at the price axis.
          if (!levels || !pointer.current || !layout.current) return
          const right = layout.current.w - layout.current.pad.right
          const column = liquidationLevelsMaxBarWidthPx(right, levels.maxWidthPercent)
          const { x } = pointer.current
          if (x <= right && x >= right - column) setEditing('liquidation-levels')
        }}
        onPointerLeave={() => {
          pointer.current = null
          setHoveredMark(null)
        }}
      >
        {levels &&
          (hasBands ? (
            <BinaryLevelLanes
              addPainter={addStripPainter}
              pointer={pointer}
              price={price}
              settings={levels}
            />
          ) : (
            <BinaryLiquidationLevels
              addPainter={addStripPainter}
              pointer={pointer}
              price={price}
              settings={levels}
            />
          ))}
        <Liveline
          data={points}
          value={price}
          window={past + ahead}
          padding={{
            right: axisWidth,
            ...(left !== undefined && { left }),
          }}
          tailSecs={ahead}
          rangeMargin={rangeMargin}
          onLayout={keepLayout}
          referenceLine={referenceLine}
          theme={colors.theme}
          color={referencePrice !== undefined && price < referencePrice ? colors.down : colors.up}
          formatValue={formatValue}
          formatTime={formatTime}
          badgeVariant="minimal"
          tooltipY={NO_TOOLTIP_Y}
          // Its arrows and glow have fixed colors that ignore the theme.
          momentum={false}
        />
        {referencePrice !== undefined && (
          <BinaryBadge ref={openBadge} word="Open" title="Opening price of this round">
            {formatPrice(referencePrice)}
          </BinaryBadge>
        )}
        <div
          ref={readout}
          data-line-readout
          aria-hidden
          className="pointer-events-none invisible absolute top-0 left-0 font-mono text-[13px]/4 whitespace-pre text-foreground [-webkit-text-stroke:3px_var(--card)] [paint-order:stroke_fill]"
        >
          <span />
          <span className="text-muted-foreground" />
        </div>
        {/*
          Above the two lines the liquidation levels may need to say that they are connecting. Always
          there, so a screen reader hears its first text; the delay keeps a normal start silent.
        */}
        <span
          role="status"
          data-testid="liquidation-coverage"
          className="pointer-events-none absolute bottom-13 left-1 z-10 max-w-1/2 animate-in text-[10px]/3 font-medium text-muted-foreground tabular-nums delay-1500 duration-200 fade-in fill-mode-backwards"
        >
          {coverageNote}
        </span>
        {hoveredMark && <MarkReadout mark={hoveredMark} />}
        <BinaryEndCountdown ref={endBadge} start={start} />
        {referencePrice !== undefined && (
          <BinaryBadge
            ref={dotBadge}
            title="Distance from the opening price of this round"
            tone={price < referencePrice ? 'text-down' : 'text-win'}
            isCompact={hasYesPrice}
            below={hasYesPrice && <BinaryYesPrice start={start} />}
          >
            {formatDistance((price / referencePrice - 1) * 100)}
          </BinaryBadge>
        )}
      </div>
      {strips.rsi && (
        <BinaryStripPane
          role="rsi"
          name="RSI"
          height={heights.rsi}
          onResize={resize}
          onSettings={() => setEditing('rsi')}
        >
          <BinaryIndicatorStrip
            indicator={strips.rsi}
            addPainter={addStripPainter}
            minutes={minutes}
            prices={points}
            start={start}
            colors={colors}
          />
        </BinaryStripPane>
      )}
      {strips.vwapDistance && (
        <BinaryStripPane
          role="rolling-vwap-distance"
          name="Rolling VWAP Distance"
          height={heights['rolling-vwap-distance']}
          onResize={resize}
          onSettings={() => setEditing('rolling-vwap-distance')}
        >
          <BinaryIndicatorStrip
            indicator={strips.vwapDistance}
            addPainter={addStripPainter}
            minutes={minutes}
            prices={points}
            start={start}
            colors={colors}
          />
        </BinaryStripPane>
      )}
      {bars && (
        <BinaryStripPane
          role="aggregated-liquidations"
          name="Aggregated Liquidations"
          height={heights['aggregated-liquidations']}
          onResize={resize}
          onSettings={() => setEditing('aggregated-liquidations')}
        >
          <BinaryLiquidationStrip
            addPainter={addStripPainter}
            start={start}
            settings={bars}
            colors={colors}
          />
        </BinaryStripPane>
      )}
    </div>
  )
}

type ReadoutSource = {
  points: FeedPoint[]
  formatValue: (value: number) => string
  formatTime: (time: number) => string
  /** Leaves out the price while the line is at the live one. */
  hidesLivePrice: boolean
}

/** Writes the price and time at the line above it, inside the chart. */
function placeReadout(
  element: HTMLDivElement,
  layout: LivelineLayout,
  crosshair: ChartCrosshair | null,
  { points, formatValue, formatTime, hidesLivePrice }: ReadoutSource,
  style: BinaryChartStyle,
) {
  const { w, pad } = layout
  const value = crosshair && valueAt(points, crosshair.time)
  if (!crosshair || value === null || w < READOUT.minWidth) {
    element.style.visibility = 'hidden'
    return
  }
  const time = formatTime(crosshair.time)
  const isTimeOnly = crosshair.isLive && hidesLivePrice
  const texts = isTimeOnly ? ['', time] : [formatValue(value), `  ·  ${time}`]
  texts.forEach((text, index) => {
    const part = element.children[index]
    // Runs every frame: most of them change nothing.
    if (part.textContent !== text) part.textContent = text
  })
  const width = element.offsetWidth
  // Not over the bands, which a chart with the candle at the live price has.
  const right = style.isCandleLive ? bandPlaces(w - pad.right)[0].left - 4 : w - pad.right
  let x = Math.max(pad.left + 4, Math.min(right - width, crosshair.x - width / 2))
  // The line would run through its digits.
  if (isTimeOnly) {
    const beside = crosshair.x + READOUT.gap
    x = beside + width <= right ? beside : crosshair.x - READOUT.gap - width
  }
  element.style.visibility = 'visible'
  element.style.transform = `translate(${x}px, ${pad.top + READOUT.top}px)`
}

type HoveredMark = AggregatedLiquidationEvent & { x: number; y: number; width: number }

/** The liquidation mark nearest to the pointer, on the curve or on the candle of the round. */
function markAt(
  liquidations: readonly AggregatedLiquidationEvent[],
  layout: LivelineLayout | null,
  pointer: { x: number; y: number },
  style: BinaryChartStyle,
): HoveredMark | null {
  if (!layout) return null
  const candleX = style.candle && candleXAt(layout, style)
  let nearest: HoveredMark | null = null
  let shortest = Infinity
  for (const event of liquidations) {
    const time = event.tradeTime / 1000
    const y = layout.toY(event.price)
    const places = [layout.toX(time)]
    if (candleX !== null && time >= style.roundStart && time < style.roundEnd) {
      places.push(candleX)
    }
    for (const x of places) {
      const away = { x: Math.abs(x - pointer.x), y: Math.abs(y - pointer.y) }
      if (away.x > MARK_REACH.x || away.y > MARK_REACH.y) continue
      const distance = away.x + away.y
      if (distance >= shortest) continue
      shortest = distance
      nearest = { ...event, x, y, width: layout.w }
    }
  }
  return nearest
}

function MarkReadout({ mark }: { mark: HoveredMark }) {
  const isLeft = mark.x > mark.width / 2
  return (
    <div
      role="status"
      style={{
        top: mark.y,
        ...(isLeft ? { right: mark.width - mark.x + 20 } : { left: mark.x + 20 }),
      }}
      className="pointer-events-none absolute z-20 flex -translate-y-1/2 flex-col gap-0.5 rounded-md border border-border bg-card/95 px-2 py-1 text-[10px] whitespace-nowrap text-foreground tabular-nums shadow-sm"
    >
      <span className={mark.side === 'long' ? 'text-down' : 'text-win'}>
        {mark.side === 'long' ? 'Long' : 'Short'} liquidation{' '}
        {formatLiquidationEventMarkNotional(mark.notional)}
      </span>
      <span>
        ${formatPrice(mark.price)} · {formatSecond(mark.tradeTime / 1000)}
      </span>
      <span className="text-muted-foreground">Binance liquidations</span>
    </div>
  )
}
