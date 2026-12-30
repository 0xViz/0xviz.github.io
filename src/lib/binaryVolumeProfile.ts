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

/** How many one-minute candles `candles` candles need: the one before them has the first opening price. */
export const profileMinutes = (candles: number) => (candles * ROUND_SECONDS) / 60 + 1

/** Whether the one-minute candles reach back to the first of `candles` candles, give or take one. */
export function hasProfileMinutes(
  minutes: readonly Pick<RoundMinute, 'time'>[],
  start: number,
  candles: number,
): boolean {
  return minutes.length > 0 && minutes[0].time <= start - (candles - 2) * ROUND_SECONDS
}

/** Top of the text at the point of control: above its line, or below it when that is at the top edge. */
export function pocLabelTop(y: number, height: number, chartTop: number): number {
  const above = y - 5 - height
  return above >= chartTop ? above : y + 3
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
