import { useEffect, useRef, useState } from 'react'
import type { BinaryChartColors } from '@/hooks/useBinaryChartColors'
import type { RoundMinute } from '@/lib/binaryRound'
import type { StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
import { binaryVolumeProfile } from '@/lib/binaryVolumeProfile'
import { rgbaFromResolvedCssColor } from '@/lib/resolveCssColor'
import type { FixedRangeVolumeProfileResult } from '@/market/fixedRangeVolumeProfile'

/** Neither of the two directions' colors. */
const POC_COLOR = 'rgb(217, 146, 47)'
const OPACITY = { valueArea: 0.45, outside: 0.2, poc: 0.85, line: 0.6 }
const COMPUTE_MS = 1000
/** Between the longest bar and the curve. */
const GAP = 4
/** Width of the text at the point of control. */
const POC_LABEL_WIDTH = 70

/** The price with the most volume: at its height, or at the edge it lies beyond. */
type Poc = {
  price: number
  y: number
  place: 'inside' | 'top' | 'bottom'
  /** No room for more than the price. */
  isNarrow: boolean
}

/**
 * Volume profile of the last 15-minute candles in the free space left of the curve, on the chart's
 * own price axis, which it never changes. The longest bar is the whole profile's, also while that
 * is out of view.
 */
export function BinaryVolumeProfile({
  addPainter,
  minutes,
  start,
  price,
  candles,
  colors,
}: {
  /** Takes the function that draws a frame, which the chart calls with its layout. */
  addPainter: (paint: StripPainter) => () => void
  minutes: RoundMinute[]
  /** Start of the round being traded. */
  start: number
  price: number
  /** How many 15-minute candles, the one of the round included. */
  candles: number
  colors: BinaryChartColors
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ minutes, start, candles, colors })
  const [poc, setPoc] = useState<Poc | null>(null)
  useEffect(() => {
    latest.current = { minutes, start, candles, colors }
  })
  useEffect(() => {
    let profile: FixedRangeVolumeProfileResult | null = null
    let computed = { at: 0, start: 0, candles: 0 }
    let painted = ''
    return addPainter(({ w, h, pad, toY }) => {
      const element = canvas.current
      if (!element) return
      const { minutes, start, candles, colors } = latest.current
      const now = Date.now()
      if (
        !profile ||
        now - computed.at >= COMPUTE_MS ||
        computed.start !== start ||
        computed.candles !== candles
      ) {
        profile = binaryVolumeProfile(minutes, start, candles)
        computed = { at: now, start, candles }
      }
      const ratio = window.devicePixelRatio || 1
      const right = w - pad.right
      const bottom = h - pad.bottom
      const next = [
        computed.at, w, h, pad.left, right, toY(0), toY(1000), ratio, colors.text, colors.muted,
      ].join()
      // The price axis stands still most of the time.
      if (next === painted) return
      painted = next

      const size = { width: Math.round(right * ratio), height: Math.round(h * ratio) }
      if (element.width !== size.width) element.width = size.width
      if (element.height !== size.height) element.height = size.height
      Object.assign(element.style, { width: `${right}px`, height: `${h}px` })
      const context = element.getContext('2d')
      if (!context) return
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, right, h)
      const { rows, pocRowIndex, pocPrice, pocVolume } = profile
      if (pocPrice === null || !pocVolume) {
        setPoc(null)
        return
      }
      context.save()
      context.beginPath()
      context.rect(0, pad.top, right, bottom - pad.top)
      context.clip()
      rows.forEach(({ priceLow, priceHigh, totalVolume, inValueArea }, index) => {
        const top = toY(priceHigh)
        const height = toY(priceLow) - top
        if (top > bottom || top + height < pad.top) return
        context.fillStyle =
          index === pocRowIndex
            ? rgbaFromResolvedCssColor(POC_COLOR, OPACITY.poc)
            : rgbaFromResolvedCssColor(
                colors.muted,
                inValueArea ? OPACITY.valueArea : OPACITY.outside,
              )
        const length = (totalVolume / pocVolume) * (pad.left - GAP)
        context.fillRect(0, top, length, Math.max(1, height - 1))
      })
      const y = toY(pocPrice)
      context.strokeStyle = rgbaFromResolvedCssColor(POC_COLOR, OPACITY.line)
      context.setLineDash([4, 4])
      context.beginPath()
      context.moveTo(pad.left, y)
      context.lineTo(right, y)
      context.stroke()
      context.restore()
      setPoc({
        price: pocPrice,
        y: Math.min(bottom, Math.max(pad.top, y)),
        place: y < pad.top ? 'top' : y > bottom ? 'bottom' : 'inside',
        isNarrow: pad.left < POC_LABEL_WIDTH,
      })
    })
  }, [addPainter])

  return (
    <>
      <canvas
        ref={canvas}
        data-levels
        data-volume-profile
        className="pointer-events-none absolute top-0 left-0"
      />
      <span
        title={`Volume profile of the last ${candles} 15-minute candles`}
        className="pointer-events-none absolute top-0 left-0 text-[9px]/3 font-medium whitespace-nowrap text-muted-foreground tabular-nums"
      >
        VP {candles} × 15m
      </span>
      {poc && (
        <span
          data-poc={poc.place}
          title="Price with the most volume"
          style={{
            top: poc.y,
            color: POC_COLOR,
            // Above its line, unless it hangs from the top edge.
            transform: poc.place === 'top' ? 'translateY(2px)' : 'translateY(calc(-100% - 5px))',
          }}
          className="pointer-events-none absolute left-1 z-10 text-[10px]/3 font-medium whitespace-nowrap tabular-nums [-webkit-text-stroke:3px_var(--card)] [paint-order:stroke_fill]"
        >
          {!poc.isNarrow && (
            <>
              POC {signed((poc.price / price - 1) * 100, 2)}%
              <br />
            </>
          )}
          ${poc.price.toLocaleString('en-US', { maximumFractionDigits: 0 })}
        </span>
      )}
    </>
  )
}
