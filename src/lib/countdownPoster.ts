/** What the 15min Countdown poster shows at a moment of the round. */
import { formatRoundCountdown, ROUND_SECONDS, roundStart } from './polymarketRound.ts'

export type CountdownFace = {
  /** `12:34`, and only the seconds in the last minute. */
  text: string
  /** Part of the round that is left, from 1 to 0. */
  share: number
  /** Paper and ink are swapped: all of the last minute, and every other second of the last ten. */
  isInverted: boolean
  /** The last ten seconds. */
  isFinal: boolean
}

/** `now` in epoch seconds. */
export function readCountdownFace(now: number): CountdownFace {
  const start = roundStart(now)
  const text = formatRoundCountdown(start, now)
  const isLastMinute = text.startsWith('0:')
  const seconds = Number(text.slice(2))
  const isFinal = isLastMinute && seconds <= 10
  return {
    text: isLastMinute ? String(seconds) : text,
    share: Math.ceil(start + ROUND_SECONDS - now) / ROUND_SECONDS,
    isInverted: isLastMinute && (!isFinal || seconds % 2 === 1),
    isFinal,
  }
}
