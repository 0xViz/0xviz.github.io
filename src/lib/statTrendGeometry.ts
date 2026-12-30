import { STAT_TREND_SECONDS, type TrendPoint } from './statTrend.ts'

export type PlacedPoint = { x: number; y: number; point: TrendPoint }

/** Room for the dot at the live end. */
const INSET = 6

/** Fixed edges of a line, for values whose limits are known. */
export type TrendFrame = { from: number; to: number; min: number; max: number }

/**
 * Without a `frame` the last point sits at the right edge, the left edge is one trend window
 * earlier, and the values fill the height.
 */
export function placeTrend(
  points: TrendPoint[],
  width: number,
  height: number,
  frame?: TrendFrame,
): PlacedPoint[] {
  const last = points.at(-1)
  if (!last || width <= INSET || height <= 2 * INSET) return []
  const values = points.map((point) => point.value)
  const min = frame?.min ?? Math.min(...values)
  const range = (frame?.max ?? Math.max(...values)) - min
  const to = frame?.to ?? last.time
  const seconds = frame ? frame.to - frame.from : STAT_TREND_SECONDS
  const right = width - INSET
  return points.map((point) => ({
    x: right - ((to - point.time) / seconds) * right,
    y:
      range > 0
        ? INSET + (1 - (point.value - min) / range) * (height - 2 * INSET)
        : height / 2,
    point,
  }))
}

const round = (value: number) => Math.round(value * 10) / 10

/** Smooth SVG path that never rises above or falls below the prices it connects. */
export function trendPath(placed: PlacedPoint[]): string {
  if (placed.length < 2) return ''
  const slopes = placed.slice(1).map((to, i) => (to.y - placed[i].y) / (to.x - placed[i].x))
  // Monotone cubic (Fritsch–Butland): flat at every turn, a weighted mean elsewhere.
  const tangents = placed.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i]
    const after = slopes[i] ?? before
    return before * after > 0 ? (2 * before * after) / (before + after) : 0
  })
  let path = `M${round(placed[0].x)},${round(placed[0].y)}`
  for (let i = 1; i < placed.length; i++) {
    const from = placed[i - 1]
    const to = placed[i]
    const third = (to.x - from.x) / 3
    path +=
      `C${round(from.x + third)},${round(from.y + tangents[i - 1] * third)}` +
      ` ${round(to.x - third)},${round(to.y - tangents[i] * third)}` +
      ` ${round(to.x)},${round(to.y)}`
  }
  return path
}

export function nearestPlaced(placed: PlacedPoint[], x: number): PlacedPoint | null {
  let nearest: PlacedPoint | null = null
  for (const candidate of placed) {
    if (!nearest || Math.abs(candidate.x - x) < Math.abs(nearest.x - x)) nearest = candidate
  }
  return nearest
}
