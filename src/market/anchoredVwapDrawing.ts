import type { MarketCandle } from './types.ts'
import { bandPrice, createVwapSums, orderCandles } from './vwapSums.ts'

export type AnchoredVwapDrawingMultipliers = {
  multiplier1: number
  multiplier2: number
  multiplier3: number
}

export type AnchoredVwapDrawingPoint = {
  time: number
  vwap: number | null
  upper1: number | null
  lower1: number | null
  upper2: number | null
  lower2: number | null
  upper3: number | null
  lower3: number | null
}

export const DEFAULT_ANCHORED_VWAP_DRAWING_MULTIPLIERS: AnchoredVwapDrawingMultipliers = {
  multiplier1: 1,
  multiplier2: 2,
  multiplier3: 3,
}

function latestOpening(candles: readonly MarketCandle[], time: number): number | null {
  const limit = Math.floor(time)
  let latest: number | null = null
  for (const candle of candles) {
    if (candle.time <= limit && (latest === null || candle.time > latest)) latest = candle.time
  }
  return latest
}

export function computeAnchoredVwapDrawing(
  candles: readonly MarketCandle[],
  anchorTime: number,
  multipliers: AnchoredVwapDrawingMultipliers = DEFAULT_ANCHORED_VWAP_DRAWING_MULTIPLIERS,
): AnchoredVwapDrawingPoint[] {
  const start = latestOpening(candles, anchorTime)
  if (start === null) return []

  const { multiplier1, multiplier2, multiplier3 } = multipliers
  const addCandle = createVwapSums()
  return orderCandles(candles.filter(({ time }) => time >= start)).map((candle) => {
    const isUsable = Number.isFinite(candle.volume) && candle.volume >= 0
    const spread = isUsable ? addCandle(candle) : null
    return {
      time: candle.time,
      vwap: spread?.average ?? null,
      upper1: bandPrice(spread, multiplier1),
      lower1: bandPrice(spread, -multiplier1),
      upper2: bandPrice(spread, multiplier2),
      lower2: bandPrice(spread, -multiplier2),
      upper3: bandPrice(spread, multiplier3),
      lower3: bandPrice(spread, -multiplier3),
    }
  })
}

/** The opening time of the candle under the pointer, or of the latest one before it. */
export function resolveAnchoredVwapAnchorTimeFromPointer(
  candles: readonly MarketCandle[],
  pointerTime: number,
): number | null {
  return Number.isFinite(pointerTime) ? latestOpening(candles, pointerTime) : null
}
