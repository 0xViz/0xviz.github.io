import {
  LIQUIDATION_BAR_WIDTH_FRACTION,
} from './aggregatedLiquidationsColors.ts'
import type { AggregatedLiquidationBucket } from './aggregatedLiquidations.ts'
import type { AggregatedLiquidationsThreshold } from './aggregatedLiquidationsSettings.ts'

export type LiquidationBarRect = {
  x: number
  width: number
  top: number
  bottom: number
  /** Below the highlight threshold: drawn faded instead of in its side color. */
  belowThreshold: boolean
}

export type AggregatedLiquidationBarModel = {
  time: number
  long: LiquidationBarRect | null
  short: LiquidationBarRect | null
}

type BuildParams = {
  buckets: readonly AggregatedLiquidationBucket[]
  barSpacing: number
  timeToCoordinate: (time: number) => number | null
  valueToCoordinate: (value: number) => number | null
  /** Smallest USD value that keeps its side color; `0` colors every bar. */
  minHighlightedUsd?: number
}

/** `auto` keeps this share of the bars in view colored. */
export const LIQUIDATION_AUTO_HIGHLIGHT_FRACTION = 0.1

/** Inclusive time range in the bucket's unit (bucket open, seconds). */
export type LiquidationBucketTimeRange = {
  /** First visible bucket time, inclusive. */
  from: number
  /** Last visible bucket time, inclusive. */
  to: number
}

const NO_BUCKETS: readonly AggregatedLiquidationBucket[] = []

/** First index whose `time` is `>= time`; `buckets.length` when none. */
function lowerBound(
  buckets: readonly AggregatedLiquidationBucket[],
  time: number,
): number {
  let low = 0
  let high = buckets.length
  while (low < high) {
    const middle = (low + high) >>> 1
    if (buckets[middle].time < time) low = middle + 1
    else high = middle
  }
  return low
}

/** First index whose `time` is `> time`; `buckets.length` when none. */
function upperBound(
  buckets: readonly AggregatedLiquidationBucket[],
  time: number,
): number {
  let low = 0
  let high = buckets.length
  while (low < high) {
    const middle = (low + high) >>> 1
    if (buckets[middle].time <= time) low = middle + 1
    else high = middle
  }
  return low
}

/**
 * The part of an ascending bucket array the time scale actually shows.
 *
 * The bucket path can hold `AGGREGATED_LIQUIDATIONS_BUCKETS_MAX_BUCKETS`
 * (20 000) buckets, while a paint shows a few hundred bars. Projecting every
 * loaded bucket on each frame is O(N) work for O(visible) pixels, so the
 * overlay builds geometry for the visible slice only — found by binary search,
 * never by scanning or filtering into a new array per bucket.
 *
 * `range === null` means "the chart cannot report a visible range yet" (no data
 * loaded); the caller keeps the full array because nothing can be projected
 * anyway.
 */
export function bucketsWithinTimeRange(
  buckets: readonly AggregatedLiquidationBucket[],
  range: LiquidationBucketTimeRange | null,
): readonly AggregatedLiquidationBucket[] {
  if (buckets.length === 0) return NO_BUCKETS
  if (range === null) return buckets
  const { from, to } = range
  if (!Number.isFinite(from) || !Number.isFinite(to) || from > to) return NO_BUCKETS
  const start = lowerBound(buckets, from)
  const end = upperBound(buckets, to)
  return end <= start ? NO_BUCKETS : buckets.slice(start, end)
}

/**
 * Smallest USD value that keeps its side color. Long and short bars are ranked
 * together, each on its own value; `auto` always keeps at least the largest bar
 * of the given (visible) buckets.
 */
export function minHighlightedLiquidationUsd(
  buckets: readonly AggregatedLiquidationBucket[],
  { thresholdMode, thresholdUsd }: AggregatedLiquidationsThreshold,
): number {
  if (thresholdMode === 'manual') return thresholdUsd
  if (thresholdMode === 'off') return 0
  const values: number[] = []
  for (const { long, short } of buckets) {
    if (long > 0) values.push(long)
    if (short > 0) values.push(short)
  }
  if (values.length === 0) return 0
  values.sort((a, b) => b - a)
  return values[Math.ceil(values.length * LIQUIDATION_AUTO_HIGHLIGHT_FRACTION) - 1]
}

/**
 * Split one candle's bar slot into two side-by-side halves so a bucket that
 * contains both long and short liquidations renders both, never one on top of
 * the other.
 */
export function liquidationSideWidths(barSpacing: number): {
  totalWidth: number
  sideWidth: number
  gap: number
} {
  const safeSpacing = Number.isFinite(barSpacing) ? barSpacing : 0
  const totalWidth = Math.max(2, Math.min(safeSpacing * LIQUIDATION_BAR_WIDTH_FRACTION, 64))
  const gap = totalWidth >= 6 ? 1 : 0
  const sideWidth = Math.max(1, (totalWidth - gap) / 2)
  return { totalWidth, sideWidth, gap }
}

function verticalRect(
  x: number,
  width: number,
  baselineY: number,
  valueY: number,
  belowThreshold: boolean,
): LiquidationBarRect | null {
  const top = Math.min(baselineY, valueY)
  const bottom = Math.max(baselineY, valueY)
  if (!Number.isFinite(top) || !Number.isFinite(bottom) || bottom - top <= 0) {
    return null
  }
  return { x, width, top, bottom, belowThreshold }
}

export function buildAggregatedLiquidationBarModels({
  buckets,
  barSpacing,
  timeToCoordinate,
  valueToCoordinate,
  minHighlightedUsd = 0,
}: BuildParams): AggregatedLiquidationBarModel[] {
  const baselineY = valueToCoordinate(0)
  if (baselineY === null) return []

  const { sideWidth, gap } = liquidationSideWidths(barSpacing)
  const models: AggregatedLiquidationBarModel[] = []

  for (const bucket of buckets) {
    const centerX = timeToCoordinate(bucket.time)
    if (centerX === null) continue

    const longX = centerX - gap / 2 - sideWidth
    const shortX = centerX + gap / 2
    const longY = bucket.long > 0 ? valueToCoordinate(bucket.long) : null
    const shortY = bucket.short > 0 ? valueToCoordinate(bucket.short) : null

    const long =
      longY === null
        ? null
        : verticalRect(longX, sideWidth, baselineY, longY, bucket.long < minHighlightedUsd)
    const short =
      shortY === null
        ? null
        : verticalRect(shortX, sideWidth, baselineY, shortY, bucket.short < minHighlightedUsd)
    if (long === null && short === null) continue

    models.push({ time: bucket.time, long, short })
  }

  return models
}
