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
