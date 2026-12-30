/**
 * Round markings and two-colored paint for the Liveline chart of the 15min Binary Wide and 15min Binary Zoom widgets.
 *
 * Liveline draws one color and has no hook for more. So the calls it makes on its own canvas
 * context are adjusted as they happen: its reference line is replaced by the opening price
 * and the start and end of the round, the curve is stroked in two colors and the area
 * between both is filled. Time before the round is drawn pale, without colors.
 *
 * It relies on the drawing order of the pinned `liveline` version. When a call is not
 * recognized the chart keeps Liveline's own look.
 */
import type { RoundCandle } from './binaryRound.ts'
import type { LivelineLayout } from 'liveline'
import {
  formatLiquidationEventMarkNotional,
  liquidationEventMarkLogDecades,
  liquidationEventMarkOpacity,
  liquidationEventMarkThicknessPx,
} from '../market/liquidationEventMarks.ts'
import type { AggregatedLiquidationEvent } from '../market/aggregatedLiquidations.ts'
import { rgbaFromResolvedCssColor } from './resolveCssColor.ts'

export type BinaryChartStyle = {
  up: string
  down: string
  text: string
  /** Epoch seconds. */
  roundStart: number
  roundEnd: number
  /** The candle stands at the live price, not on the end line. */
  isCandleLive: boolean
  /** The round as a hollow candle; it opens at the reference line. */
  candle: { price: number; high: number; low: number } | null
  /** Rounds before it, the newest first, left of a candle at the live price. */
  pastCandles: readonly RoundCandle[]
  /** Marks at their real time and price, and on the candle; sized like the ones of the BTC Perpetual chart. */
  liquidations: readonly AggregatedLiquidationEvent[]
  /** Size a mark starts to grow from, in USD. */
  liquidationAnchor: number
  /** Marks of at least this many USD have their value beside them. */
  liquidationLabelFrom: number
  /** The opening price is known. Until then Liveline has no reference line, and nothing of the round is drawn. */
  hasReference: boolean
  /** Another chart follows below: no axis line, and start and end run on down to it. */
  continuesBelow: boolean
  /** The line at the live price is stronger and starts at the panel's edge, not at the curve. */
  hasLongPriceLine: boolean
}

export const CANDLE_WIDTH = 22
/** Between the candles of two rounds. */
const CANDLE_GAP = 6
/** Of the past ones, which stay behind the curve. */
const PAST_CANDLE_OPACITY = { outline: 0.35, body: 0.12 }
/** The marks are half as strong as on the Perp Chart. */
const MARK_ALPHA = 0.5
/** The candle's half width with the longest liquidation mark on it. */
export const CANDLE_REACH = 17
const BAND_GAP = 3
/**
 * Bands of levels beside the price axis, by the chart's width. One of 27 pixels just holds a price
 * of five digits. A narrow chart has no room for the fourth, the order book. They leave the candle at
 * the live price free, right of which 15min Binary Zoom has 28 % of the width, or 42 % below 380.
 */
const BANDS = [
  { from: 725, count: 4, width: 2 * CANDLE_WIDTH },
  { from: 640, count: 4, width: 38 },
  { from: 490, count: 4, width: 27 },
  { from: 280, count: 3, width: 27 },
  { from: 0, count: 3, width: 20 },
]

/** Places of the bands from the left, in a chart that is `right` pixels wide without its price axis. */
export function bandPlaces(right: number): { left: number; width: number }[] {
  const { count, width } = BANDS.find(({ from }) => right >= from) ?? BANDS[BANDS.length - 1]
  return Array.from({ length: count }, (_, index) => ({
    left: right - (count - index) * (width + BAND_GAP),
    width,
  }))
}

/** Only the live dot is drawn with this radius. */
const DOT_RADIUS = 6.5
/** Part of the way to the live price per frame, close to how Liveline moves its dot. */
const CANDLE_EASING = 0.15
/** Length of a mark at the anchor, and what every tenfold adds, up to a hundredfold. */
const MARK_LENGTH = 10
const MARK_LENGTH_GAIN = 10
/** Empty edge that keeps a mark apart from the curve, which has the same colors. */
const MARK_GAP = 1.5
/** Of the reference line, and of the line at the live price, which Liveline draws after it. */
const REFERENCE_DASH = '4,4'
const PRICE_LINE = { opacity: 0.8, width: 1.5, dash: [4, 4] }
/** Liveline fades out everything left of the curve and its first pixels. */
const FADE_WIDTH = 40
const FAR_OPACITY = 0.3
const NEAR_OPACITY = 0.05
/** Fainter than the line at the live price, which is the one to read. */
const MARKER_OPACITY = 0.3
/** Strength of the curve before the round. */
const PAST_OPACITY = 0.6
const TIME_LEFT_OPACITY = 0.7

/** Middle of the round's candle; `null` while that is out of view. */
export function candleXAt(
  { w, pad, toX }: Pick<LivelineLayout, 'w' | 'pad' | 'toX'>,
  { roundEnd, isCandleLive }: Pick<BinaryChartStyle, 'roundEnd' | 'isCandleLive'>,
  now = Date.now() / 1000,
): number | null {
  const x = toX(isCandleLive ? now : roundEnd)
  return x >= pad.left && x <= w - pad.right ? x : null
}

/** Between the live dot and its badge. */
export const DOT_BADGE_GAP = 9

type Span = { top: number; bottom: number }
export type LiveBadgePlace = { x: number; y: number; side: 'right' | 'above' | 'below' }

/** Between the badge and what it stands clear of. */
const BADGE_CLEARANCE = 6
/** The badge changes sides only when that brings it so much closer to the dot. */
const SIDE_CHANGE = 24

/** The first top edge from `y` on, going up or down, where nothing is in the way. */
function clearPlace(y: number, height: number, taken: readonly Span[], isDown: boolean): number {
  const sorted = [...taken].sort((a, b) => (isDown ? a.top - b.top : b.bottom - a.bottom))
  for (const { top, bottom } of sorted) {
    if (y >= bottom + BADGE_CLEARANCE || y + height + BADGE_CLEARANCE <= top) continue
    y = isDown ? bottom + BADGE_CLEARANCE : top - BADGE_CLEARANCE - height
  }
  return y
}

/**
 * Place of the badge at the live dot with the candle around it: right of the candle, or without room
 * before `right` below or above it, where neither the curve nor a past candle is. What hangs below
 * the badge counts as a part of it.
 */
export function liveCandleBadgePlace(
  dot: { x: number; y: number; isBelow: boolean },
  candle: Span,
  badge: { width: number; height: number; hang: number },
  chart: { right: number; top: number; bottom: number },
  /** What is drawn between two places on the x axis. */
  takenBetween: (from: number, to: number) => readonly Span[],
  /** Of the frame before. */
  previous?: LiveBadgePlace['side'],
): LiveBadgePlace {
  const { width, height, hang } = badge
  const full = height + hang
  const inside = (y: number) => Math.max(chart.top, Math.min(chart.bottom - full, y))
  const beside = dot.x + CANDLE_REACH
  if (beside + width <= chart.right) return { x: beside, y: inside(dot.y - height / 2), side: 'right' }
  // In the middle of the candle, unless the lanes are in the way.
  const x = Math.max(0, Math.min(dot.x - width / 2, chart.right - width))
  const taken = [candle, ...takenBetween(x, x + width)]
  const below = clearPlace(candle.bottom + BADGE_CLEARANCE, full, taken, true)
  const above = clearPlace(candle.top - BADGE_CLEARANCE - full, full, taken, false)
  const fitsBelow = below + full <= chart.bottom
  const fitsAbove = above >= chart.top
  // How much closer to the dot the place below is.
  const gain = dot.y - (above + full) - (below - dot.y)
  const bonus = previous === 'below' ? SIDE_CHANGE : previous === 'above' ? -SIDE_CHANGE : 0
  const isDown = fitsBelow !== fitsAbove ? fitsBelow : gain + bonus === 0 ? dot.isBelow : gain + bonus > 0
  return { x, y: inside(isDown ? below : above), side: isDown ? 'below' : 'above' }
}

/** Heights of the curve and the past candles between two places on the x axis. */
export function takenByChart(
  { toX, toY }: Pick<LivelineLayout, 'toX' | 'toY'>,
  /** Middle of the live candle. */
  x: number,
  pastCandles: readonly RoundCandle[],
  points: readonly { time: number; value: number }[],
  from: number,
  to: number,
): Span[] {
  const taken: Span[] = []
  pastCandles.forEach(({ high, low }, index) => {
    const middle = x - (index + 1) * (CANDLE_WIDTH + CANDLE_GAP)
    if (middle + CANDLE_WIDTH / 2 <= from || middle - CANDLE_WIDTH / 2 >= to) return
    taken.push({ top: toY(high), bottom: toY(low) })
  })
  const curve = { top: Infinity, bottom: -Infinity }
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const at = toX(points[index].time)
    if (at > to) continue
    const y = toY(points[index].value)
    curve.top = Math.min(curve.top, y)
    curve.bottom = Math.max(curve.bottom, y)
    // With the point before `from`: the curve comes from there.
    if (at < from) break
  }
  if (curve.top <= curve.bottom) taken.push(curve)
  return taken
}

export function paintBinaryChart(
  canvas: HTMLCanvasElement,
  readStyle: () => BinaryChartStyle,
  /** Liveline's layout of the frame being drawn. */
  readLayout: () => LivelineLayout | null,
  /** Every frame, in CSS pixels. */
  onDot: (dot: {
    x: number
    y: number
    /** Whether it is below the opening price. */
    isBelow: boolean
    /** What the candle takes up, its wick included. */
    candle: { left: number; right: number; top: number; bottom: number } | null
  }) => void,
): () => void {
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  const native = CanvasRenderingContext2D.prototype
  let referenceY: number | null = null
  let startX = 0
  let candlePrice: number | null = null
  /** The candle in this frame; `null` while it is not drawn. */
  let candleBox: { x: number; top: number; bottom: number } | null = null
  /** Height of a long price line, until its faded part is drawn again. */
  let priceLineY: number | null = null
  let pathStart = { x: 0, y: 0 }
  let pathEndX = 0

  const line = (x1: number, y1: number, x2: number, y2: number) => {
    native.beginPath.call(context)
    native.moveTo.call(context, x1, y1)
    native.lineTo.call(context, x2, y2)
    native.stroke.apply(context, [] as never)
  }

  /** `closeY`: of the live dot, when the candle stands there. */
  const drawCandle = (x: number, openY: number, layout: LivelineLayout, closeY?: number) => {
    const { up, down, candle } = readStyle()
    if (!candle) return
    candlePrice =
      candlePrice === null
        ? candle.price
        : candlePrice + (candle.price - candlePrice) * CANDLE_EASING
    const priceY = closeY ?? layout.toY(candlePrice)
    const top = Math.min(openY, priceY)
    const height = Math.max(1, Math.abs(openY - priceY))
    // A short window may not reach the highest and lowest price of the round.
    const { pad, h } = layout
    const highY = Math.min(top, Math.max(pad.top, layout.toY(candle.high)))
    const lowY = Math.max(top + height, Math.min(h - pad.bottom, layout.toY(candle.low)))
    // Takes the place of the dotted lines, or of the end of the curve, which goes on beside the wick.
    const [clearTop, clearBottom] = closeY === undefined ? [highY - 2, lowY + 2] : [top, top + height]
    native.clearRect.call(
      context, x - CANDLE_WIDTH / 2, clearTop, CANDLE_WIDTH, clearBottom - clearTop,
    )
    context.strokeStyle = priceY <= openY ? up : down
    context.lineWidth = 1.5
    native.strokeRect.call(context, x - CANDLE_WIDTH / 2, top, CANDLE_WIDTH, height)
    line(x, highY, x, top)
    line(x, top + height, x, lowY)
    candleBox = { x, top: highY, bottom: lowY }
  }

  /** Gray, the falling ones filled. The price axis does not widen for them. */
  const drawPastCandles = (x: number, { pad, h, toY }: LivelineLayout) => {
    const { text, pastCandles } = readStyle()
    context.save()
    native.beginPath.call(context)
    native.rect.call(context, pad.left, pad.top, x - pad.left, h - pad.bottom - pad.top)
    native.clip.apply(context, [] as never)
    context.strokeStyle = rgbaFromResolvedCssColor(text, PAST_CANDLE_OPACITY.outline)
    context.fillStyle = rgbaFromResolvedCssColor(text, PAST_CANDLE_OPACITY.body)
    context.lineWidth = 1
    pastCandles.forEach(({ open, high, low, close }, index) => {
      const middle = x - (index + 1) * (CANDLE_WIDTH + CANDLE_GAP)
      const top = toY(Math.max(open, close))
      const height = Math.max(1, toY(Math.min(open, close)) - top)
      if (close < open) {
        native.fillRect.call(context, middle - CANDLE_WIDTH / 2, top, CANDLE_WIDTH, height)
      }
      native.strokeRect.call(context, middle - CANDLE_WIDTH / 2, top, CANDLE_WIDTH, height)
      line(middle, toY(high), middle, top)
      line(middle, top + height, middle, toY(low))
    })
    context.restore()
  }

  const drawLiquidations = (layout: LivelineLayout, places: 'curve' | 'candle' | 'both') => {
    const { up, down, liquidations, liquidationAnchor, liquidationLabelFrom, roundStart, roundEnd } =
      readStyle()
    const { pad, w, h, toX, toY } = layout
    const drawMark = (
      { price, notional, side }: AggregatedLiquidationEvent,
      x: number,
      hasGap: boolean,
    ) => {
      const decades = Math.min(2, liquidationEventMarkLogDecades(notional, liquidationAnchor))
      const width = MARK_LENGTH + MARK_LENGTH_GAIN * decades
      const height = liquidationEventMarkThicknessPx(notional, liquidationAnchor)
      const left = x - width / 2
      const top = toY(price) - height / 2
      if (hasGap) {
        native.clearRect.call(
          context,
          left - MARK_GAP,
          top - MARK_GAP,
          width + 2 * MARK_GAP,
          height + 2 * MARK_GAP,
        )
      }
      context.fillStyle = rgbaFromResolvedCssColor(
        side === 'long' ? down : up,
        liquidationEventMarkOpacity(notional, liquidationAnchor),
      )
      native.fillRect.call(context, left, top, width, height)
      if (!hasGap || notional < liquidationLabelFrom) return
      context.font = '500 10px system-ui, sans-serif'
      context.textBaseline = 'middle'
      context.textAlign = 'left'
      native.fillText.call(
        context,
        formatLiquidationEventMarkNotional(notional),
        left + width + 3,
        toY(price),
      )
    }
    context.save()
    // The part right of the pointer is dimmed; the marks are not.
    context.globalAlpha = MARK_ALPHA
    for (const event of places === 'candle' ? [] : liquidations) {
      const x = toX(event.tradeTime / 1000)
      if (x >= pad.left && x <= w - pad.right) drawMark(event, x, true)
    }
    if (candleBox !== null && places !== 'curve') {
      const { x } = candleBox
      for (const event of liquidations) {
        const time = event.tradeTime / 1000
        const y = toY(event.price)
        // The candle starts empty with each round. Its outline stays whole under the marks.
        if (time < roundStart || time >= roundEnd) continue
        if (y >= pad.top && y <= h - pad.bottom) drawMark(event, x, false)
      }
    }
    context.restore()
  }

  const drawRound = (y: number, layout: LivelineLayout) => {
    const { text, roundStart, roundEnd, continuesBelow, isCandleLive } = readStyle()
    const left = layout.pad.left
    const right = layout.w - layout.pad.right
    const endX = layout.toX(roundEnd)
    startX = layout.toX(roundStart)
    context.save()
    context.strokeStyle = rgbaFromResolvedCssColor(text, MARKER_OPACITY)
    context.lineWidth = 1
    native.setLineDash.call(context, [2, 3])
    const markerEnd = continuesBelow ? layout.h : layout.h - layout.pad.bottom
    for (const x of [startX, endX]) {
      if (x >= left && x <= right) line(x, 0, x, markerEnd)
    }
    native.setLineDash.call(context, [])
    context.lineWidth = 1.5
    const from = Math.max(left, startX)
    const x = candleXAt(layout, readStyle())
    if (x !== null && isCandleLive) drawPastCandles(x, layout)
    // Not through the bands, which a chart with the candle at the live price has.
    const to = Math.min(isCandleLive ? bandPlaces(right)[0].left : right, endX)
    // Solid until now, dotted until the end. Liveline's time axis follows the local clock too.
    const now = Math.min(to, Math.max(from, layout.toX(Date.now() / 1000)))
    context.strokeStyle = text
    line(from, y, now, y)
    if (now < to) {
      context.strokeStyle = rgbaFromResolvedCssColor(text, TIME_LEFT_OPACITY)
      native.setLineDash.call(context, [2, 3])
      line(now, y, to, y)
    }
    native.setLineDash.call(context, [])
    // At the live price it is drawn over the end of the curve.
    if (x !== null && !isCandleLive) drawCandle(x, y, layout)
    context.restore()
  }

  const drawPriceLine = (y: number, from: number, to: number) => {
    const { up, down } = readStyle()
    context.save()
    context.strokeStyle = rgbaFromResolvedCssColor(
      referenceY !== null && y > referenceY ? down : up,
      PRICE_LINE.opacity,
    )
    context.lineWidth = PRICE_LINE.width
    native.setLineDash.call(context, PRICE_LINE.dash)
    // The dashes of both parts fit together.
    context.lineDashOffset = from
    line(from, y, to, y)
    context.restore()
  }

  const overrides = {
    /** Liveline's first call of every frame. */
    setTransform(...args: unknown[]) {
      referenceY = null
      candleBox = null
      priceLineY = null
      native.setTransform.apply(context, args as [])
    },
    arc(...args: Parameters<CanvasRenderingContext2D['arc']>) {
      const [x, y, radius] = args
      if (radius === DOT_RADIUS) {
        const layout = readLayout()
        if (referenceY !== null && layout && readStyle().isCandleLive) {
          context.save()
          // Not dimmed with the part right of the pointer.
          context.globalAlpha = 1
          drawCandle(x, referenceY, layout, y)
          drawLiquidations(layout, 'candle')
          context.restore()
          // The dot's path starts here.
          native.beginPath.call(context)
        }
        const candle = candleBox && {
          left: candleBox.x - CANDLE_REACH,
          right: candleBox.x + CANDLE_REACH,
          top: candleBox.top,
          bottom: candleBox.bottom,
        }
        onDot({ x, y, isBelow: referenceY !== null && y > referenceY, candle })
      }
      native.arc.apply(context, args)
    },
    fillRect(...args: Parameters<CanvasRenderingContext2D['fillRect']>) {
      native.fillRect.apply(context, args)
      const layout = readLayout()
      // The fade is over: the price line runs through it.
      if (priceLineY === null || !layout) return
      if (context.globalCompositeOperation !== 'destination-out') return
      context.save()
      context.globalCompositeOperation = 'source-over'
      drawPriceLine(priceLineY, 0, layout.pad.left + FADE_WIDTH)
      context.restore()
      priceLineY = null
    },
    moveTo(x: number, y: number) {
      pathStart = { x, y }
      native.moveTo.call(context, x, y)
    },
    lineTo(x: number, y: number) {
      pathEndX = x
      native.lineTo.call(context, x, y)
    },
    stroke() {
      const dash = context.getLineDash().join()
      const layout = readLayout()
      if (referenceY === null && dash === REFERENCE_DASH && layout && readStyle().hasReference) {
        referenceY = pathStart.y
        drawRound(referenceY, layout)
        return
      }
      if (dash === REFERENCE_DASH && layout && readStyle().hasLongPriceLine) {
        priceLineY = pathStart.y
        drawPriceLine(priceLineY, layout.pad.left + FADE_WIDTH, layout.w - layout.pad.right)
        return
      }
      // The panel draws this line itself, down through the strips.
      const isPointerLine = !dash && layout && pathStart.x === pathEndX && pathStart.y === layout.pad.top
      if (isPointerLine) return
      const isAxis = !dash && layout && pathStart.y === layout.h - layout.pad.bottom
      if (isAxis && readStyle().continuesBelow) return
      const isCurve = !dash && context.lineJoin === 'round' && context.lineCap === 'round'
      if (referenceY === null || !isCurve || !layout) {
        native.stroke.apply(context, [] as never)
        return
      }
      const { up, down, text } = readStyle()
      const colors = native.createLinearGradient.call(context, 0, referenceY - 0.5, 0, referenceY + 0.5)
      colors.addColorStop(0, up)
      colors.addColorStop(1, down)
      const past = rgbaFromResolvedCssColor(text, PAST_OPACITY)
      // `Path2D` clips leave Liveline's current path, the curve, in place.
      for (const [from, to, color] of [[0, startX, past], [startX, layout.w, colors]] as const) {
        if (to <= from) continue
        const side = new Path2D()
        side.rect(from, 0, to - from, layout.h)
        context.save()
        native.clip.apply(context, [side] as never)
        context.strokeStyle = color
        native.stroke.apply(context, [] as never)
        context.restore()
      }
      // While the pointer is on the chart the curve is drawn in two parts, left and right of it,
      // and each call can only paint its own part.
      drawLiquidations(layout, readStyle().isCandleLive ? 'curve' : 'both')
    },
    fill(...args: unknown[]) {
      const isArea = args.length === 0 && context.fillStyle instanceof CanvasGradient
      if (referenceY === null || !isArea) {
        native.fill.apply(context, args as never)
        return
      }
      const { up, down } = readStyle()
      // The path covers everything below the curve, down to `bottom`.
      const bottom = pathStart.y
      const from = Math.max(pathStart.x, startX)
      const width = pathEndX - from
      if (width <= 0) return
      context.save()
      // Under the curve XOR under the opening price: the area between the two.
      native.rect.call(context, pathStart.x, referenceY, pathEndX - pathStart.x, bottom - referenceY)
      native.clip.apply(context, ['evenodd'] as never)
      for (const [color, far] of [[up, 0], [down, bottom]] as const) {
        const gradient = native.createLinearGradient.call(context, 0, far, 0, referenceY)
        gradient.addColorStop(0, rgbaFromResolvedCssColor(color, FAR_OPACITY))
        gradient.addColorStop(1, rgbaFromResolvedCssColor(color, NEAR_OPACITY))
        context.fillStyle = gradient
        native.fillRect.call(context, from, Math.min(far, referenceY), width, Math.abs(far - referenceY))
      }
      context.restore()
    },
  }
  Object.assign(context, overrides)
  return () => {
    for (const name of Object.keys(overrides)) Reflect.deleteProperty(context, name)
  }
}
