/** What the strips under the 15min Binary Wide chart share: their size, scale text and round lines. */
import type { LivelineLayout } from 'liveline'
import type { BinaryChartColors } from '@/hooks/useBinaryChartColors'
import { ROUND_SECONDS } from './polymarketRound.ts'
import { rgbaFromResolvedCssColor } from './resolveCssColor.ts'

/** The moment whose values are shown. */
export type ChartCrosshair = { x: number; time: number; isLive: boolean }

/** Draws a frame from the layout and the top of the chart above. */
export type StripPainter = (
  layout: LivelineLayout,
  chartTop: number,
  crosshair: ChartCrosshair | null,
) => void

/** This close to the live price the pointer is on it. */
const LIVE_REACH = 5

/**
 * The moment the line through the chart stands at: the pointer's, or the live price without a
 * pointer on the past. `null` while that is out of view.
 */
export function crosshairAt(
  pointerX: number | null,
  { toX, w, pad }: LivelineLayout,
  now = Date.now() / 1000,
): ChartCrosshair | null {
  const right = w - pad.right
  const liveX = toX(now)
  const isPast = pointerX !== null && pointerX >= pad.left && pointerX < liveX - LIVE_REACH
  if (!isPast || pointerX > right) {
    return liveX >= pad.left && liveX <= right ? { x: liveX, time: now, isLive: true } : null
  }
  const pixelsPerSecond = (liveX - toX(now - ROUND_SECONDS)) / ROUND_SECONDS
  return { x: pointerX, time: now - (liveX - pointerX) / pixelsPerSecond, isLive: false }
}

/** The value of a line at a time, between its points too. */
export function valueAt(
  points: readonly { time: number; value: number }[],
  time: number,
): number | null {
  const next = points.findIndex((point) => point.time >= time)
  if (next < 0) return points.at(-1)?.value ?? null
  const after = points[next]
  if (after.time === time) return after.value
  if (next === 0) return null
  const before = points[next - 1]
  const part = (time - before.time) / (after.time - before.time)
  return before.value + (after.value - before.value) * part
}

/** Between a strip's edge and its highest and lowest value. */
export const STRIP_EDGE = 3

/** Middle of the readout at the line, below the strip's label. */
const READOUT_Y = 21
const READOUT_GAP = 7

const LEVEL_OPACITY = 0.3
/** Fainter than the line at the live price, which is the one to read. */
const MARKER_OPACITY = 0.3

/** Clears the strip and draws the start and end of the round. */
export function stripFrame(
  canvas: HTMLCanvasElement,
  layout: LivelineLayout,
  chartTop: number,
  start: number,
  colors: BinaryChartColors,
) {
  const context = canvas.getContext('2d')
  const height = canvas.clientHeight
  if (!context || height === 0) return null
  const ratio = window.devicePixelRatio || 1
  const pixels = { width: Math.round(layout.w * ratio), height: Math.round(height * ratio) }
  if (canvas.width !== pixels.width) canvas.width = pixels.width
  if (canvas.height !== pixels.height) canvas.height = pixels.height
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.clearRect(0, 0, layout.w, height)

  const left = layout.pad.left
  const right = layout.w - layout.pad.right
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    context.beginPath()
    context.moveTo(x1, y1)
    context.lineTo(x2, y2)
    context.stroke()
  }
  context.lineWidth = 1
  context.setLineDash([2, 3])
  // Goes on with the start and end lines of the chart above.
  context.lineDashOffset = (canvas.parentElement?.offsetTop ?? 0) - chartTop
  context.strokeStyle = rgbaFromResolvedCssColor(colors.text, MARKER_OPACITY)
  for (const time of [start, start + ROUND_SECONDS]) {
    const x = layout.toX(time)
    if (x >= left && x <= right) line(x, 0, x, height)
  }
  context.setLineDash([])
  context.lineDashOffset = 0

  /** A value on the scale. */
  const scaleValue = (y: number, text: string) => {
    context.save()
    context.fillStyle = rgbaFromResolvedCssColor(colors.muted, 0.8)
    context.font = '10px "SF Mono", Menlo, monospace'
    context.textBaseline = 'middle'
    context.fillText(text, right + 8, y)
    context.restore()
  }
  /** A dashed level with its value on the scale. */
  const level = (y: number, text: string) => {
    context.save()
    context.setLineDash([2, 3])
    context.strokeStyle = rgbaFromResolvedCssColor(colors.text, LEVEL_OPACITY)
    line(left, y, right, y)
    context.restore()
    scaleValue(y, text)
  }
  /** Values at the line: right of it, or left of it where there is no room. */
  const readout = ({ x }: ChartCrosshair, parts: { text: string; color: string }[]) => {
    context.save()
    context.font = '11px "SF Mono", Menlo, monospace'
    context.textBaseline = 'middle'
    context.lineJoin = 'round'
    context.lineWidth = 4
    context.strokeStyle = colors.card
    const widths = parts.map(({ text }) => context.measureText(text).width)
    const total = widths.reduce((sum, width) => sum + width, 0)
    // Never cut off at the left edge of a narrow panel.
    let at =
      x + READOUT_GAP + total > right ? Math.max(0, x - READOUT_GAP - total) : x + READOUT_GAP
    parts.forEach(({ text, color }, index) => {
      context.strokeText(text, at, READOUT_Y)
      context.fillStyle = color
      context.fillText(text, at, READOUT_Y)
      at += widths[index]
    })
    context.restore()
  }
  return { context, height, left, right, level, scaleValue, readout }
}
