/** Which past trades of the 15min Binary line are still missing, kept over reloads. */
import { writeStorage } from '../lib/browserStorage.ts'

/** Trades between two times, in epoch seconds. They are read backwards, from `to`. */
export type TradeHole = {
  from: number
  to: number
  /** Id of the oldest trade read so far; `null` while none is. */
  beforeId: number | null
}

/** `lastTrade`: when the newest trade was received live. */
export type TradeProgress = { lastTrade: number | null; holes: TradeHole[] }

export const NO_PROGRESS: TradeProgress = { lastTrade: null, holes: [] }

/** After a (re)connection: everything since the last trade is missing, or all since `earliest`. */
export function openHole(
  { lastTrade, holes }: TradeProgress,
  earliest: number,
  now: number,
): TradeHole[] {
  // One that was never started has no id to go on from, so the new one takes its place.
  const from = Math.min(lastTrade ?? earliest, ...holes.filter(isUnread).map((hole) => hole.from))
  return withoutPast(
    [{ from, to: now, beforeId: null }, ...holes.filter((hole) => !isUnread(hole))],
    earliest,
  )
}

const isUnread = (hole: TradeHole) => hole.beforeId === null

/** Leaves out what the chart no longer shows. */
export function withoutPast(holes: readonly TradeHole[], earliest: number): TradeHole[] {
  return holes
    .filter(({ to }) => to > earliest)
    .map((hole) => ({ ...hole, from: Math.max(hole.from, earliest) }))
}

export function loadTradeProgress(key: string, now: number): TradeProgress {
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem(key) ?? 'null') as TradeProgress | null
    if (typeof saved?.lastTrade !== 'number' || saved.lastTrade > now) return NO_PROGRESS
    const isWhole = (hole: TradeHole) =>
      typeof hole.from === 'number' && typeof hole.to === 'number' && hole.to >= hole.from &&
      hole.to <= now && (hole.beforeId === null || Number.isInteger(hole.beforeId))
    // A damaged hole would stay open unseen: then everything is read again.
    if (!Array.isArray(saved.holes) || !saved.holes.every(isWhole)) return NO_PROGRESS
    return { lastTrade: saved.lastTrade, holes: saved.holes }
  } catch {
    return NO_PROGRESS
  }
}

export function saveTradeProgress(key: string, progress: TradeProgress): void {
  writeStorage(key, JSON.stringify(progress))
}
