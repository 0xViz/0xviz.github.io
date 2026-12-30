/** Volume profile of the last 15-minute candles, for 15min Binary Zoom. */
import {
  computeFixedRangeVolumeProfile,
  type FixedRangeVolumeProfileResult,
} from '../market/fixedRangeVolumeProfile.ts'
import type { RoundMinute } from './binaryRound.ts'
import { ROUND_SECONDS } from './polymarketRound.ts'

/** One day: the one-minute candles are not kept longer. */
export const PROFILE_CANDLES = { min: 1, max: 96, default: 16 }

/** Finer than on the Perp Chart, because only a part of the profile is in view. */
const ROW_COUNT = 120
const TICK_SIZE = 0.1

/** How many one-minute candles `candles` candles are made of. */
export const profileMinutes = (candles: number) => (candles * ROUND_SECONDS) / 60

/** Whether the one-minute candles reach back to the first of `candles` candles, give or take one. */
export function hasProfileMinutes(
  minutes: readonly Pick<RoundMinute, 'time'>[],
  start: number,
  candles: number,
): boolean {
  return minutes.length > 0 && minutes[0].time <= start - (candles - 2) * ROUND_SECONDS
}

type Box = { left: number; right: number; top: number; bottom: number }

/**
 * Top of the text at the point of control: above its line, or below it when the opening price is in
 * the way or the line is at the top edge, or else below the opening price.
 */
export function pocLabelTop(
  y: number,
  label: Omit<Box, 'top' | 'bottom'> & { height: number },
  chartTop: number,
  badge: Box | null,
): number {
  const { left, right, height } = label
  const isFree = (top: number) =>
    top >= chartTop &&
    (!badge ||
      badge.left >= right ||
      badge.right <= left ||
      top >= badge.bottom ||
      top + height <= badge.top)
  const above = y - 5 - height
  const below = y + 3
  if (isFree(above)) return above
  return isFree(below) || !badge ? below : badge.bottom + 2
}

/** Of the last `candles` candles, the one of the round that starts at `start` included. */
export function binaryVolumeProfile(
  minutes: readonly RoundMinute[],
  start: number,
  candles: number,
): FixedRangeVolumeProfileResult {
  const fromTime = start - (candles - 1) * ROUND_SECONDS
  return computeFixedRangeVolumeProfile({
    // Only the total of a row is shown, so the side of a minute does not matter.
    candles: minutes
      .filter(({ time }) => time >= fromTime)
      .map((minute) => ({ ...minute, open: minute.close })),
    fromTime,
    toTime: start + ROUND_SECONDS,
    rowCount: ROW_COUNT,
    tickSize: TICK_SIZE,
  })
}
