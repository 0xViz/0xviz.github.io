import { useEffect, useRef, useState, type RefObject } from 'react'
import type { BinaryChartColors } from '@/hooks/useBinaryChartColors'
import type { RoundMinute } from '@/lib/binaryRound'
import type { StripPainter } from '@/lib/binaryStripFrame'
import { signed } from '@/lib/binaryStrips'
import { binaryVolumeProfile, hasProfileMinutes, pocLabelTop } from '@/lib/binaryVolumeProfile'
import { rgbaFromResolvedCssColor } from '@/lib/resolveCssColor'
import type { FixedRangeVolumeProfileResult } from '@/market/fixedRangeVolumeProfile'

/** Neither of the two directions' colors. */
const POC_COLOR = 'rgb(217, 146, 47)'
const OPACITY = { valueArea: 0.45, outside: 0.2, poc: 0.85 }
const COMPUTE_MS = 1000
/** Between the longest bar and the curve. */
const GAP = 4
/** The text at the point of control: its place from the left, and its size with and without the distance. */
const POC_LABEL = { left: 4, wide: { width: 70, height: 24 }, narrow: { width: 46, height: 12 } }

/** Where the opening price stands on the chart, in its pixels. */
export type BadgeBox = { left: number; right: number; top: number; bottom: number }

/** The price with the most volume: at its height, or at the edge it lies beyond. */
type Poc = {
  price: number
  /** Top of its text. */
  top: number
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
  openBox,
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
  openBox: RefObject<BadgeBox | null>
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
    return addPainter(({ pad, toY }) => {
      const element = canvas.current
      const height = element?.parentElement?.clientHeight
      if (!element || !height) return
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
      const right = pad.left
      const next = [
        computed.at, height, right, toY(0), toY(1000), ratio, colors.text, colors.muted,
        ...Object.values(openBox.current ?? {}).map(Math.round),
      ].join()
      // The price axis stands still most of the time.
      if (next === painted) return
      painted = next

      const size = { width: Math.round(right * ratio), height: Math.round(height * ratio) }
      if (element.width !== size.width) element.width = size.width
      if (element.height !== size.height) element.height = size.height
      Object.assign(element.style, { width: `${right}px`, height: `${height}px` })
      const context = element.getContext('2d')
      if (!context) return
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, right, height)
      const { rows, pocRowIndex, pocPrice, pocVolume } = profile
      // A part of it would show another point of control.
      if (pocPrice === null || !pocVolume || !hasProfileMinutes(minutes, start, candles)) {
        setPoc(null)
        return
      }
      context.save()
      context.beginPath()
      // On the chart's price scale, down beside the strips too.
      context.rect(0, pad.top, right, height - pad.top)
      context.clip()
      rows.forEach(({ priceLow, priceHigh, totalVolume, inValueArea }, index) => {
        const top = toY(priceHigh)
        const rowHeight = toY(priceLow) - top
        if (top > height || top + rowHeight < pad.top) return
        context.fillStyle =
          index === pocRowIndex
            ? rgbaFromResolvedCssColor(POC_COLOR, OPACITY.poc)
            : rgbaFromResolvedCssColor(
                colors.muted,
                inValueArea ? OPACITY.valueArea : OPACITY.outside,
              )
        const length = (totalVolume / pocVolume) * (pad.left - GAP)
        context.fillRect(0, top, length, Math.max(1, rowHeight - 1))
      })
      const y = toY(pocPrice)
      context.restore()
      const isNarrow = pad.left < POC_LABEL.wide.width
      const label = isNarrow ? POC_LABEL.narrow : POC_LABEL.wide
      setPoc({
        price: pocPrice,
        top: pocLabelTop(
          Math.min(height, Math.max(pad.top, y)),
          { left: POC_LABEL.left, right: POC_LABEL.left + label.width, height: label.height },
          pad.top,
          openBox.current,
        ),
        place: y < pad.top ? 'top' : y > height ? 'bottom' : 'inside',
        isNarrow,
      })
    })
  }, [addPainter, openBox])

  return (
    <>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Volume profile of the last ${candles} 15-minute candles`}
        data-levels
        data-volume-profile
        className="pointer-events-none absolute top-0 left-0"
      />
      {poc && (
        <span
          data-poc={poc.place}
          title="Price with the most volume"
          style={{ top: poc.top, left: POC_LABEL.left, color: POC_COLOR }}
          className="pointer-events-none absolute z-10 text-[10px]/3 font-medium whitespace-nowrap tabular-nums [-webkit-text-stroke:3px_var(--card)] [paint-order:stroke_fill]"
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
