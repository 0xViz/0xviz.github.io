import type { LivelineLayout } from 'liveline'
import { useEffect, useMemo, useRef } from 'react'
import { BinaryStripLabel } from '@/BinaryStripLabel'
import type { BinaryChartColors } from '@/hooks/useBinaryChartColors'
import type { FeedPoint, RoundMinute } from '@/lib/binaryRound'
import {
  STRIP_EDGE,
  stripFrame,
  valueAt,
  type ChartCrosshair,
  type StripPainter,
} from '@/lib/binaryStripFrame'
import type { StripIndicator } from '@/lib/binaryStrips'
import { rgbaFromResolvedCssColor } from '@/lib/resolveCssColor'
import { lineChartStrokeDashPattern } from '@/market/lineChartStroke'
import { marketStyleColorWithOpacity } from '@/market/marketStylePalette'
import { isDefaultOscillatorColor } from '@/market/oscillatorLineLook'
import { ROLLING_VWAP_DISTANCE_THRESHOLD_FILL_OPACITY_PERCENT } from '@/market/rollingVwapDistance'

const LINE_OPACITY = 0.9
const LINE_WIDTH = 1.5
const GLOW_OPACITY = ROLLING_VWAP_DISTANCE_THRESHOLD_FILL_OPACITY_PERCENT / 100

/** An indicator of one-minute candles under the chart, on the chart's own time axis. */
export function BinaryIndicatorStrip({
  indicator,
  addPainter,
  minutes,
  prices,
  start,
  colors,
}: {
  indicator: StripIndicator
  /** Takes the function that draws a frame, which the chart calls with its layout and top. */
  addPainter: (paint: StripPainter) => () => void
  minutes: RoundMinute[]
  prices: FeedPoint[]
  /** Start of the round being traded. */
  start: number
  colors: BinaryChartColors
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const points = useMemo(() => indicator.compute(minutes, prices), [indicator, minutes, prices])
  const latest = useRef({ indicator, points, start, colors })
  useEffect(() => {
    latest.current = { indicator, points, start, colors }
  })
  useEffect(
    () =>
      addPainter((layout, chartTop, crosshair) => {
        if (canvas.current) paintStrip(canvas.current, layout, chartTop, crosshair, latest.current)
      }),
    [addPainter],
  )

  const value = points.at(-1)?.value
  return (
    <>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <BinaryStripLabel title={indicator.title} name={indicator.label}>
        {value === undefined ? '–' : indicator.format(value)}
      </BinaryStripLabel>
    </>
  )
}

function paintStrip(
  canvas: HTMLCanvasElement,
  layout: LivelineLayout,
  chartTop: number,
  crosshair: ChartCrosshair | null,
  { indicator, points, start, colors }: {
    indicator: StripIndicator
    points: FeedPoint[]
    start: number
    colors: BinaryChartColors
  },
) {
  const frame = stripFrame(canvas, layout, chartTop, start, colors)
  if (!frame) return
  const { context, height, left, right, level, readout } = frame

  const { upper, lower, formatLevel, line, glow } = indicator
  // The whole line stays in view, however far it is beyond a level.
  let { min, max } = indicator
  for (const { value } of points) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  const toY = (value: number) => {
    const part = (value - min) / (max - min)
    return STRIP_EDGE + (1 - Math.min(1, Math.max(0, part))) * (height - 2 * STRIP_EDGE)
  }
  for (const value of [upper, lower]) level(toY(value), formatLevel(value))

  const now = Date.now() / 1000
  const last = points.at(-1)
  // The last value holds until now, where the live price is.
  const place = (point: FeedPoint) =>
    [layout.toX(point === last ? now : point.time), toY(point.value)] as const
  const path = new Path2D()
  points.forEach((point, index) => {
    const [x, y] = place(point)
    if (index === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  })
  if (glow && last) {
    // What is beyond a level, between it and the line.
    for (const [top, bottom, color, level] of [
      [0, toY(upper), colors.up, toY(upper)],
      [toY(lower), height, colors.down, toY(lower)],
    ] as const) {
      const fill = new Path2D(path)
      fill.lineTo(place(last)[0], level)
      fill.lineTo(place(points[0])[0], level)
      fill.closePath()
      context.save()
      context.beginPath()
      context.rect(left, top, right - left, bottom - top)
      context.clip()
      context.fillStyle = rgbaFromResolvedCssColor(color, GLOW_OPACITY)
      context.fill(fill)
      context.restore()
    }
  }
  // The default color follows the theme's muted text; a chosen look is drawn as chosen.
  const isDefault = isDefaultOscillatorColor(line.color)
  const lineColor = isDefault
    ? rgbaFromResolvedCssColor(colors.muted, (LINE_OPACITY * line.opacity) / 100)
    : marketStyleColorWithOpacity(line.color, line.opacity)
  context.lineWidth = isDefault && line.width === 1 ? LINE_WIDTH : line.width
  context.lineJoin = 'round'
  context.setLineDash([...lineChartStrokeDashPattern(line.style)])
  // Green above the upper level and red below the lower one, like on the Perp Chart.
  const bands = [
    [0, toY(upper), colors.up],
    [toY(upper), toY(lower), lineColor],
    [toY(lower), height, colors.down],
  ] as const
  for (const [top, bottom, color] of bands) {
    context.save()
    context.beginPath()
    context.rect(left, top, right - left, bottom - top)
    context.clip()
    context.strokeStyle = color
    context.stroke(path)
    context.restore()
  }
  context.setLineDash([])
  if (!last) return
  const drawDot = (x: number, value: number, radius: number) => {
    context.beginPath()
    context.arc(x, toY(value), radius, 0, 2 * Math.PI)
    context.fillStyle =
      value >= upper ? colors.up : value <= lower ? colors.down : isDefault ? colors.muted : lineColor
    context.fill()
  }
  drawDot(place(last)[0], last.value, 2.5)
  const value = crosshair && valueAt(points, crosshair.time)
  if (!crosshair || value === null) return
  context.save()
  context.globalAlpha = crosshair.opacity
  drawDot(crosshair.x, value, 3)
  context.restore()
  readout(crosshair, [{ text: indicator.format(value), color: colors.text }])
}
