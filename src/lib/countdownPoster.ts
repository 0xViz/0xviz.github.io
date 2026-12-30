/** What the 15min Countdown poster shows at a moment of the round. */
import { formatRoundCountdown, ROUND_SECONDS, roundStart } from './polymarketRound.ts'

export type CountdownFace = {
  /** `12:34`, and only the seconds in the last minute. */
  text: string
  /** Part of the round that is left, from 1 to 0. */
  share: number
  isLastMinute: boolean
}

/** `now` in epoch seconds. */
export function readCountdownFace(now: number): CountdownFace {
  const start = roundStart(now)
  const text = formatRoundCountdown(start, now)
  const isLastMinute = text.startsWith('0:')
  return {
    text: isLastMinute ? String(Number(text.slice(2))) : text,
    share: Math.ceil(start + ROUND_SECONDS - now) / ROUND_SECONDS,
    isLastMinute,
  }
}
