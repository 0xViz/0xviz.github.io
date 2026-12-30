/** RSI of one-minute closes, followed inside every minute instead of once at its end. */
import { fiveSecondEnds, type FeedPoint } from './binaryRound.ts'

const MINUTE = 60

type Averages = { gain: number; loss: number; close: number }

/** Wilder's averages as they stood when each minute began, by the start of that minute. */
function averagesByMinute(minutes: readonly { time: number; close: number }[], period: number) {
  const byMinute = new Map<number, Averages>()
  let gain = 0
  let loss = 0
  for (let index = 1; index < minutes.length; index += 1) {
    const { time, close } = minutes[index]
    const previous = minutes[index - 1].close
    if (index > period) byMinute.set(time, { gain, loss, close: previous })
    const next = withChange({ gain, loss, close: previous }, close, index > period ? period : null)
    // The first averages are the plain mean of the first `period` changes.
    gain = index === period ? next.gain / period : next.gain
    loss = index === period ? next.loss / period : next.loss
  }
  return byMinute
}

/** Smooths the change to `price` in, or only adds it up while there is no `period` yet. */
function withChange({ gain, loss, close }: Averages, price: number, period: number | null) {
  const up = Math.max(0, price - close)
  const down = Math.max(0, close - price)
  if (period === null) return { gain: gain + up, loss: loss + down }
  return {
    gain: (gain * (period - 1) + up) / period,
    loss: (loss * (period - 1) + down) / period,
  }
}

/** One value per five seconds; each is what RSI showed at that moment. */
export function liveRsi(
  minutes: readonly { time: number; close: number }[],
  prices: readonly FeedPoint[],
  period: number,
): FeedPoint[] {
  const averages = averagesByMinute(minutes, period)
  const values: FeedPoint[] = []
  for (const price of fiveSecondEnds(prices)) {
    // A price exactly at the end of a minute is its close.
    const before = averages.get((Math.ceil(price.time / MINUTE) - 1) * MINUTE)
    if (!before) continue
    const { gain, loss } = withChange(before, price.value, period)
    const total = gain + loss
    values.push({ time: price.time, value: total === 0 ? 50 : (100 * gain) / total })
  }
  return values
}
