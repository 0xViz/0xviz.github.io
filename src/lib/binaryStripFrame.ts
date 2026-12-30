/** What the strips under the 15min Binary Wide chart share: their size, scale text and round lines. */
import type { LivelineLayout } from 'liveline'
import type { BinaryChartColors } from '@/hooks/useBinaryChartColors'
import { ROUND_SECONDS } from './polymarketRound.ts'
import { rgbaFromResolvedCssColor } from './resolveCssColor.ts'

/** Draws a frame from the layout and the top of the chart above. */
export type StripPainter = (layout: LivelineLayout, chartTop: number) => void

/** Between a strip's edge and its highest and lowest value. */
export const STRIP_EDGE = 3

const LEVEL_OPACITY = 0.3
const MARKER_OPACITY = 0.5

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
  return { context, height, left, right, level, scaleValue }
}
