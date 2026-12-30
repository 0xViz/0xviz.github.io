/**
 * The three lanes of levels in 15min Binary Zoom: every price step is a row, the brighter the more
 * dollars stand there.
 *
 * Look, colors and the brightness rule follow LiquidityMapperFast
 * (https://github.com/Karlheinzniebuhr/LiquidityMapperFast), Copyright (c) 2026 Karl,
 * LiquidityMapperFast, MIT: docs/licenses/LiquidityMapperFast-MIT.txt.
 */
import { rgbaFromResolvedCssColor } from './resolveCssColor.ts'

/** Dollars of price in one row, while that is at least `MIN_ROW_HEIGHT` pixels high. */
const ROW_STEP = 10
const MIN_ROW_HEIGHT = 3
/** Rows worth less are left out. */
export const LANE_FLOOR_USD = 10_000
/** Take profits are dashed, and never so faint that the dashes are lost. */
const DASH = [4, 3]
const DASH_MIN_OPACITY = 0.3
/** From this strength a row has a crisp edge on the side of the price. */
const EDGE_FROM = 0.45

export type LaneRow = {
  low: number
  high: number
  /** Worth of the orders above and below the current price. */
  above: number
  below: number
}

/** Dollars of price in one row, for a chart that shows `pixelsPerDollar`. */
export function laneStep(pixelsPerDollar: number): number {
  for (let scale = 1; scale < 1e6; scale *= 10) {
    for (const part of [1, 2, 5]) {
      const step = ROW_STEP * scale * part
      if (step * pixelsPerDollar >= MIN_ROW_HEIGHT) return step
    }
  }
  return ROW_STEP * 1e6
}

/** Rows on a fixed grid, so they do not change while the chart moves. The place of an order counts, not its sign. */
export function laneRows(
  orders: Iterable<{ price: number; size: number }>,
  price: number,
  step: number,
): LaneRow[] {
  const rows = new Map<number, LaneRow>()
  for (const { price: at, size } of orders) {
    const index = Math.floor(at / step)
    let row = rows.get(index)
    if (!row) rows.set(index, (row = { low: index * step, high: (index + 1) * step, above: 0, below: 0 }))
    row[at < price ? 'below' : 'above'] += Math.abs(size) * at
  }
  return [...rows.values()]
}

/**
 * Strength of a row by its dollars, from 0 to 0.88: on a logarithm against the median row, bent so
 * that small rows stay faint and only the largest stand out.
 */
export function laneStrength(rows: readonly LaneRow[]): (usd: number) => number {
  const values = rows.flatMap(({ above, below }) => [above, below]).filter((usd) => usd > 0)
  values.sort((a, b) => a - b)
  const median = values[values.length >> 1]
  const range = median ? Math.log1p(values[values.length - 1] / median) : 0
  return (usd) =>
    usd < LANE_FLOOR_USD || range === 0
      ? 0
      : 0.04 + 0.84 * Math.min(1, Math.log1p(usd / median) / range) ** 1.4
}

/** Paints one lane. `toY` gives a price's distance from the lane's top. */
export function paintLane(
  context: CanvasRenderingContext2D,
  rows: readonly LaneRow[],
  strength: (usd: number) => number,
  place: { left: number; width: number; height: number; toY: (price: number) => number },
  colors: { above: string; below: string },
  { isDashed, opacity }: { isDashed: boolean; opacity: number },
) {
  const { left, width, height, toY } = place
  context.save()
  context.globalAlpha = opacity
  if (isDashed) context.setLineDash(DASH)
  for (const row of rows) {
    const top = toY(row.high)
    const full = toY(row.low) - top
    if (top > height || top + full < 0) continue
    const rowHeight = Math.max(1, full > 3 ? full - 0.5 : full)
    for (const side of ['above', 'below'] as const) {
      const alpha = strength(row[side])
      if (alpha === 0) continue
      if (isDashed) {
        context.strokeStyle = rgbaFromResolvedCssColor(colors[side], Math.min(1, DASH_MIN_OPACITY + alpha))
        context.lineWidth = rowHeight
        context.beginPath()
        context.moveTo(left, top + rowHeight / 2)
        context.lineTo(left + width, top + rowHeight / 2)
        context.stroke()
        continue
      }
      context.fillStyle = rgbaFromResolvedCssColor(colors[side], alpha)
      context.fillRect(left, top, width, rowHeight)
      if (alpha < EDGE_FROM) continue
      context.fillStyle = rgbaFromResolvedCssColor(colors[side], Math.min(1, alpha + 0.15))
      context.fillRect(left, side === 'above' ? top + rowHeight - 1 : top, width, 1)
    }
  }
  context.restore()
}
