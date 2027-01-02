/** The browser tab icon: the last 24 one-hour closes of BTC as one thick, soft line. */
export type FaviconCandle = { /** Opening time, epoch seconds. */ time: number; close: number; closed: boolean }

export const FAVICON_CANDLES = 24
const HOUR_SECONDS = 3600

const LEFT = 9
const RIGHT = 55
const MIDDLE = 32
const HEIGHT = 32
/** A quiet day stays nearly flat: a full-height line stands for at least this part of the price. */
const MIN_RANGE = 0.005
/** In candles. Enough to round off single hours at 16 pixels, little enough to keep the waves. */
const SMOOTHING = 0.9

/** The candles of the 24 hours up to the newest one, oldest first; `candles` may overlap. */
export function mergeFaviconCandles(
  current: readonly FaviconCandle[],
  candles: readonly FaviconCandle[],
): FaviconCandle[] {
  const byTime = new Map(current.map((candle) => [candle.time, candle]))
  for (const candle of candles) {
    // A late answer must not replace a finished hour with an unfinished one.
    if (byTime.get(candle.time)?.closed && !candle.closed) continue
    byTime.set(candle.time, candle)
  }
  const newest = Math.max(...byTime.keys())
  return [...byTime.values()]
    .filter((candle) => candle.time > newest - FAVICON_CANDLES * HOUR_SECONDS)
    .sort((a, b) => a.time - b.time)
}

function smooth(values: readonly number[]): number[] {
  return values.map((_, at) => {
    const weights = values.map((_, index) => Math.exp(-(((at - index) / SMOOTHING) ** 2) / 2))
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    return values.reduce((sum, value, index) => sum + value * weights[index], 0) / total
  })
}

/** A curve through the closes in a 64 × 64 square. */
export function faviconLinePath(closes: readonly number[]): string {
  const values = smooth(closes)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const middle = (low + high) / 2
  const range = Math.max(high - low, middle * MIN_RANGE)
  const points = values.map((value, index) => ({
    x: LEFT + ((RIGHT - LEFT) * index) / (values.length - 1),
    // Whole units are a quarter of a pixel in a tab, so smaller moves need no new icon.
    y: Math.round(MIDDLE - ((value - middle) / range) * HEIGHT),
  }))
  const at = (index: number) => points[Math.min(Math.max(index, 0), points.length - 1)]
  const show = (...numbers: number[]) => numbers.map((number) => Number(number.toFixed(1))).join(' ')

  let path = `M${show(points[0].x, points[0].y)}`
  for (let index = 0; index < points.length - 1; index += 1) {
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)]
    path += `C${show(
      from.x + (to.x - before.x) / 6,
      from.y + (to.y - before.y) / 6,
      to.x - (after.x - from.x) / 6,
      to.y - (after.y - from.y) / 6,
      to.x,
      to.y,
    )}`
  }
  return path
}

/** Same look as `public/favicon.svg`, which the tab shows while there is no live line. */
export function faviconSvg(path: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect width="64" height="64" rx="15" fill="#141414"/>' +
    `<path d="${path}" fill="none" stroke="#F7931A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
    '</svg>'
  )
}
