/**
 * Prices of the 15min Binary widgets, kept in this browser so that a reload does not lose the detail
 * of the line: Hyperliquid has no past trades, and on Binance they use up the request limit.
 */
import { FEED_SECONDS, type FeedPoint } from '../lib/binaryRound.ts'
import { writeStorage } from '../lib/browserStorage.ts'

export const HYPERLIQUID_ROUND_POINTS_KEY = '0xdeck-hyperliquid-round-points'
export const BINANCE_ROUND_POINTS_KEY = '0xdeck-binance-round-points'

/** Only those the chart can still show, oldest first. `now` is in epoch seconds. */
export function loadRoundPoints(key: string, now: number): FeedPoint[] {
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem(key) ?? '[]') as unknown
    if (!Array.isArray(saved)) return []
    return saved
      .flatMap((entry) => {
        const [time, value] = Array.isArray(entry) ? (entry as unknown[]) : []
        const isPoint = typeof time === 'number' && typeof value === 'number' && value > 0
        // A time ahead of the clock would put the line right of the live price.
        return isPoint && time >= now - FEED_SECONDS && time <= now ? [{ time, value }] : []
      })
      .sort((a, b) => a.time - b.time)
  } catch {
    return []
  }
}

/** One `[time, price]` pair each, which keeps a full line at about 30 KB. */
export function saveRoundPoints(key: string, points: readonly FeedPoint[]): void {
  writeStorage(
    key,
    JSON.stringify(points.map(({ time, value }) => [Math.round(time * 1000) / 1000, value])),
  )
}
