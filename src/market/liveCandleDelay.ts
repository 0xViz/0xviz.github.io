/**
 * How long the candles on a chart have gone without a new live update.
 *
 * The connection state cannot tell: a socket can stay open, or reconnect, while no new candle
 * arrives. So only a candle that changes what the chart shows counts as an update. A reconnect, or
 * the same candle sent again after it, leaves the delay as it is.
 */
import type { MarketCandle } from './types.ts'

/** Longer than the silence after which a direct feed reconnects and reads what it missed. */
export const LIVE_CANDLE_DELAY_MS = 45_000

/** True when `next` brings something the newest candle on the chart does not show yet. */
export function isNewCandleData(shown: MarketCandle | undefined, next: MarketCandle): boolean {
  if (!shown || next.time > shown.time) return true
  // `closed` is left out: a reread of the same candle can differ in it without any new trade.
  return (
    next.time === shown.time &&
    (next.open !== shown.open ||
      next.high !== shown.high ||
      next.low !== shown.low ||
      next.close !== shown.close ||
      next.volume !== shown.volume)
  )
}

function ageText(ageMs: number): string {
  const seconds = Math.floor(ageMs / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`
}

export type LiveCandleDelay = {
  /** A feed was opened: the time counts from now until its first update. */
  start: () => void
  /** New candle data arrived. */
  update: () => void
  stop: () => void
  /** The warning while the candles are late, otherwise null. */
  getNotice: () => string | null
  /** Called only when the text of the warning changes, never for each candle. */
  subscribe: (listener: () => void) => () => void
}

export function createLiveCandleDelay(): LiveCandleDelay {
  const listeners = new Set<() => void>()
  let sinceMs = 0
  let checkedAtMs = 0
  let hasUpdate = false
  let notice: string | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  const setNotice = (next: string | null) => {
    if (next === notice) return
    notice = next
    for (const listener of listeners) listener()
  }

  const resetAge = () => {
    sinceMs = Date.now()
    checkedAtMs = sinceMs
  }

  /**
   * One timer that looks at the age when it fires, so a candle costs no timer of its own. It fires
   * every second because a sleeping computer pauses timers: after waking, the age is right at once.
   */
  const check = () => {
    const now = Date.now()
    // The computer's clock was set back. The data did not get newer by that.
    if (now < checkedAtMs) sinceMs -= checkedAtMs - now
    checkedAtMs = now
    const ageMs = now - sinceMs
    if (ageMs < LIVE_CANDLE_DELAY_MS) {
      timer = setTimeout(check, Math.min(1000, LIVE_CANDLE_DELAY_MS - ageMs))
      return
    }
    const age = ageText(ageMs)
    setNotice(
      hasUpdate
        ? `Live data delayed · last update ${age} ago`
        : `Live data delayed · no update for ${age}`,
    )
    timer = setTimeout(check, 1000 - (ageMs % 1000))
  }

  const restart = () => {
    clearTimeout(timer)
    resetAge()
    setNotice(null)
    check()
  }

  return {
    start: () => {
      hasUpdate = false
      restart()
    },
    update: () => {
      // Late data of a stopped feed must not start the clock again.
      if (timer === undefined) return
      hasUpdate = true
      if (notice !== null) restart()
      else resetAge()
    },
    stop: () => {
      clearTimeout(timer)
      timer = undefined
      setNotice(null)
    },
    getNotice: () => notice,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
