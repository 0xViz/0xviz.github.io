/** Distance from a Rolling VWAP of one-minute candles, followed inside every minute. */
import { fiveSecondEnds, type FeedPoint, type RoundMinute } from './binaryRound.ts'

const MINUTE = 60

/**
 * Signed percent between the price and the Rolling VWAP, one value per five seconds. At the end
 * of a minute it is the value of the Rolling VWAP Distance pane on one-minute candles; inside a
 * past minute the volume is taken to have arrived evenly.
 */
export function liveVwapDistance(
  minutes: readonly RoundMinute[],
  prices: readonly FeedPoint[],
  windowSeconds: number,
): FeedPoint[] {
  const latest = prices.at(-1)
  if (!latest) return []
  // Running totals before each minute, so every window is one subtraction.
  const totals = [{ turnover: 0, volume: 0 }]
  const indexes = new Map<number, number>()
  minutes.forEach(({ time, high, low, close, volume }, index) => {
    indexes.set(time, index)
    const before = totals[index]
    totals.push({
      turnover: before.turnover + ((high + low + close) / 3) * volume,
      volume: before.volume + volume,
    })
  })

  const values: FeedPoint[] = []
  let from = 0
  for (const { time, value } of fiveSecondEnds(prices)) {
    // A price exactly at the end of a minute is its close.
    const start = (Math.ceil(time / MINUTE) - 1) * MINUTE
    const index = indexes.get(start)
    if (index === undefined || minutes[0].time > start - windowSeconds) continue
    while (minutes[from].time < start - windowSeconds) from += 1
    const passed = (time - start) / Math.min(MINUTE, latest.time - start)
    const [first, before, after] = [totals[from], totals[index], totals[index + 1]]
    const volume = before.volume - first.volume + (after.volume - before.volume) * passed
    const turnover = before.turnover - first.turnover + (after.turnover - before.turnover) * passed
    if (volume > 0) values.push({ time, value: ((value * volume) / turnover - 1) * 100 })
  }
  return values
}
