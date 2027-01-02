/**
 * Binance liquidations this page received itself, for a browser that reads Binance directly.
 *
 * Binance offers no past liquidations to read, and the app reads none from another server. What
 * is shown therefore starts when the page connects. The stream starts with the
 * first panel that needs it and then stays open until the page is closed, so switching a
 * workspace or an indicator loses nothing. `coverage` says what is missing: everything before
 * `since`, and what happened while the connection was down.
 */
import type { AggregatedLiquidationEvent } from './aggregatedLiquidations.ts'

/** Days of BTCUSDT liquidations; beyond it the oldest go and `since` moves on. */
const MAX_EVENTS = 20_000

export type LiquidationGap = {
  /** Epoch milliseconds. */
  from: number
  /** `null` while the connection is still down. */
  to: number | null
}

export type LiquidationCoverage = {
  /** Epoch milliseconds of the first connection, `null` before it. */
  since: number | null
  gaps: readonly LiquidationGap[]
}

export type LiveLiquidationsDeps = {
  /** Joins the live stream. */
  connect: (handlers: {
    onOpenChange: (open: boolean) => void
    onEvent: (event: AggregatedLiquidationEvent) => void
  }) => void
  /**
   * When the exchange last sent anything. A connection that broke during sleep is noticed only
   * afterwards, so the gap starts here and not when it is noticed.
   */
  lastHeardMs: () => number
  now?: () => number
  maxEvents?: number
}

export function createLiveLiquidations({
  connect,
  lastHeardMs,
  now = Date.now,
  maxEvents = MAX_EVENTS,
}: LiveLiquidationsDeps) {
  let events: readonly AggregatedLiquidationEvent[] = []
  let ids = new Set<string>()
  let coverage: LiquidationCoverage = { since: null, gaps: [] }
  let isOpen = false
  let isStarted = false
  const listeners = new Set<(added: readonly AggregatedLiquidationEvent[]) => void>()

  function tell(added: readonly AggregatedLiquidationEvent[]): void {
    for (const listener of [...listeners]) listener(added)
  }

  function onOpenChange(open: boolean): void {
    if (open === isOpen) return
    isOpen = open
    const { since, gaps } = coverage
    if (open) {
      const last = gaps.at(-1)
      coverage =
        since === null || !last
          ? { since: now(), gaps: [] }
          : { since, gaps: [...gaps.slice(0, -1), { ...last, to: now() }] }
    } else if (since !== null) {
      const previousEnd = gaps.at(-1)?.to ?? since
      const from = Math.min(now(), Math.max(previousEnd, lastHeardMs()))
      coverage = { since, gaps: [...gaps, { from, to: null }] }
    }
    tell([])
  }

  function onEvent(event: AggregatedLiquidationEvent): void {
    if (ids.has(event.id)) return
    ids.add(event.id)
    events = [...events, event]
    if (events.length > maxEvents) {
      // Half at once, so a long session does not do this for every event.
      events = events.slice(-Math.ceil(maxEvents / 2))
      ids = new Set(events.map(({ id }) => id))
      // The oldest one kept can share its time with one that is gone.
      const since = Math.min(...events.map(({ tradeTime }) => tradeTime)) + 1
      coverage = { since, gaps: coverage.gaps.filter(({ to }) => to === null || to > since) }
    }
    tell([event])
  }

  return {
    /** Told about each new event, and with an empty list when the coverage changed. */
    subscribe(listener: (added: readonly AggregatedLiquidationEvent[]) => void): () => void {
      listeners.add(listener)
      if (!isStarted) {
        isStarted = true
        connect({ onOpenChange, onEvent })
      }
      return () => {
        listeners.delete(listener)
      }
    },
    /** A new array after each event. */
    events: () => events,
    coverage: () => coverage,
    isOpen: () => isOpen,
  }
}

/** In UTC, like the time axis of the Perp Chart. To the second: a gap can be short. */
export function formatLiquidationCoverageTime(epochMs: number): string {
  const iso = new Date(epochMs).toISOString()
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`
}

/**
 * From when on liquidations are shown, or `null` when nothing of the shown time is missing.
 * `formatTime` decides on the time zone, which is that of the chart's axis. Without a connection
 * an empty chart would look like a market without liquidations.
 */
export function describeLiquidationCoverage(
  coverage: LiquidationCoverage | null,
  formatTime: (epochMs: number) => string,
  oldestShownMs = Number.NEGATIVE_INFINITY,
): string | null {
  if (!coverage) return null
  const { since, gaps } = coverage
  if (since === null) return 'Binance liquidations: not connected yet, none received'
  const shown = gaps.filter(({ to }) => to === null || to > oldestShownMs)
  const start = since > oldestShownMs ? `Binance liquidations shown from ${formatTime(since)}` : null
  const last = shown.at(-1)
  if (!last) return start
  const missing =
    last.to === null
      ? `none received since ${formatTime(last.from)}`
      : `none received ${formatTime(last.from)} – ${formatTime(last.to)}`
  const others = shown.length - 1
  return [
    start ?? 'Binance liquidations',
    others === 0 ? missing : `${missing} and in ${others} earlier ${others === 1 ? 'gap' : 'gaps'}`,
  ].join(start ? ', ' : ': ')
}
