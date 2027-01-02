import type { LivelineLayout } from 'liveline'
import { useEffect, useMemo, useRef } from 'react'
import { BinaryStripLabel } from '@/BinaryStripLabel'
import type { BinaryChartColors } from '@/hooks/useBinaryChartColors'
import { useBinaryLiquidations } from '@/hooks/useBinaryLiquidations'
import { useLiquidationCoverage } from '@/hooks/useLiquidationCoverage'
import { ROUND_SECONDS } from '@/lib/polymarketRound'
import { stripFrame, type ChartCrosshair, type StripPainter } from '@/lib/binaryStripFrame'
import {
  bucketAggregatedLiquidationEvents,
  type AggregatedLiquidationBucket,
} from '@/market/aggregatedLiquidations'
import { LIQUIDATION_BELOW_THRESHOLD_COLOR } from '@/market/aggregatedLiquidationsColors'
import {
  buildAggregatedLiquidationBarModels,
  minHighlightedLiquidationUsd,
} from '@/market/aggregatedLiquidationsRenderGeometry'
import type { AggregatedLiquidationsSettings } from '@/market/aggregatedLiquidationsSettings'
import { formatLiquidationLevelsCumulativeUsd as formatUsd } from '@/market/liquidationLevelsCumulative'
import { withThemeDefaults } from '@/market/themeDefaultColors'

const MINUTE = 60
/** As faint as the liquidation marks on the curve. */
const BAR_ALPHA = 0.5
/** The bars stay below the label. */
const BARS_TOP = 13

const thresholdFormat = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/**
 * Aggregated Liquidations of the Perp Chart per minute, on the chart's own time axis. Bars
 * below the highlight threshold are gray; the label has the totals of the round.
 */
export function BinaryLiquidationStrip({
  addPainter,
  start,
  settings,
  colors,
}: {
  /** Takes the function that draws a frame, which the chart calls with its layout and top. */
  addPainter: (paint: StripPainter) => () => void
  /** Start of the round being traded. */
  start: number
  settings: AggregatedLiquidationsSettings
  colors: BinaryChartColors
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const events = useBinaryLiquidations(0)
  const buckets = useMemo(() => bucketAggregatedLiquidationEvents(events, '1m'), [events])
  const coverage = useLiquidationCoverage(true)
  /** In seconds; before it nothing is known, which is not the same as no liquidation. */
  const knownFrom = coverage ? (coverage.since ?? Infinity) / 1000 : 0
  const latest = useRef({ buckets, start, settings, colors, knownFrom })
  useEffect(() => {
    latest.current = { buckets, start, settings, colors, knownFrom }
  })
  useEffect(
    () =>
      addPainter((layout, chartTop, crosshair) => {
        if (canvas.current) paintBars(canvas.current, layout, chartTop, crosshair, latest.current)
      }),
    [addPainter],
  )

  const { thresholdMode, thresholdUsd } = settings
  const threshold = {
    off: '',
    auto: ' · Auto',
    manual: ` ≥ $${thresholdFormat.format(thresholdUsd)}`,
  }[thresholdMode]
  const total = { long: 0, short: 0 }
  for (const { time, long, short } of buckets) {
    if (time < start || time >= start + ROUND_SECONDS) continue
    total.long += long
    total.short += short
  }
  return (
    <>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <BinaryStripLabel
        title="Aggregated Liquidations per minute (Binance data), with the total of this round"
        name={`Agg liq${threshold} · Round`}
      >
        <span className="text-down">Long {knownFrom === Infinity ? '–' : formatUsd(total.long)}</span>
        {' · '}
        <span className="text-win">Short {knownFrom === Infinity ? '–' : formatUsd(total.short)}</span>
      </BinaryStripLabel>
    </>
  )
}

function paintBars(
  canvas: HTMLCanvasElement,
  layout: LivelineLayout,
  chartTop: number,
  crosshair: ChartCrosshair | null,
  {
    buckets,
    start,
    settings,
    colors,
    knownFrom,
  }: {
    buckets: AggregatedLiquidationBucket[]
    start: number
    settings: AggregatedLiquidationsSettings
    colors: BinaryChartColors
    knownFrom: number
  },
) {
  const frame = stripFrame(canvas, layout, chartTop, start, colors)
  if (!frame) return
  const { context, height, left, right, scaleValue, readout } = frame
  const drawReadout = () => {
    if (!crosshair) return
    const minute = buckets.find(
      ({ time }) => crosshair.time >= time && crosshair.time < time + MINUTE,
    )
    const value = (usd = 0) => (crosshair.time < knownFrom ? '–' : formatUsd(usd))
    readout(crosshair, [
      { text: `Long ${value(minute?.long)}`, color: colors.down },
      { text: ' · ', color: colors.muted },
      { text: `Short ${value(minute?.short)}`, color: colors.up },
    ])
  }
  const { toX } = layout
  const shown = buckets.filter(({ time }) => toX(time + MINUTE) > left && toX(time) < right)
  const highest = Math.max(0, ...shown.flatMap(({ long, short }) => [long, short]))
  if (highest === 0) {
    drawReadout()
    return
  }
  const isTop = settings.position === 'top'
  const base = isTop ? BARS_TOP : height
  const tip = isTop ? height - 5 : BARS_TOP
  scaleValue(tip, formatUsd(highest))
  const bars = buildAggregatedLiquidationBarModels({
    buckets: shown,
    barSpacing: toX(start + MINUTE) - toX(start),
    // A bar stands in the middle of its minute.
    timeToCoordinate: (time) => toX(time + MINUTE / 2),
    valueToCoordinate: (value) => base + (value / highest) * (tip - base),
    minHighlightedUsd: minHighlightedLiquidationUsd(shown, settings),
  })
  const gray = withThemeDefaults(LIQUIDATION_BELOW_THRESHOLD_COLOR)
  context.save()
  context.beginPath()
  context.rect(left, 0, right - left, height)
  context.clip()
  for (const { long, short } of bars) {
    for (const [bar, color] of [
      [long, colors.down],
      [short, colors.up],
    ] as const) {
      if (!bar) continue
      // The gray is faint by itself.
      context.globalAlpha = bar.belowThreshold ? 1 : BAR_ALPHA
      context.fillStyle = bar.belowThreshold ? gray : color
      // The smallest one still shows.
      const barHeight = Math.max(1, bar.bottom - bar.top)
      context.fillRect(bar.x, isTop ? bar.top : bar.bottom - barHeight, bar.width, barHeight)
    }
  }
  context.restore()
  drawReadout()
}
