/**
 * Aggregated Liquidations buckets for a browser that reads Binance directly:
 * stored history up to a cut, live events after it.
 *
 * The cut is a trade time taken from the newest stored page, never from the
 * local clock: stored buckets cover `[from, cut)` and the page plus the live
 * socket cover everything from `cut` on. An event is therefore counted exactly
 * once, and a wrong computer clock cannot open a hole.
 *
 * While the socket is open the stored part is read once per window. While it is
 * down every read goes back to the server, which keeps recording.
 */
import {
  bucketAggregatedLiquidationEvents,
  type AggregatedLiquidationBucket,
  type AggregatedLiquidationEvent,
} from './aggregatedLiquidations.ts'
import type { AggregatedLiquidationsBuckets } from './aggregatedLiquidationsBuckets.ts'
import {
  mergeAggregatedLiquidationEvents,
  type AggregatedLiquidationsHistoryPage,
} from './aggregatedLiquidationsHistory.ts'
import type { CandleInterval } from './types.ts'

/** Enough to span the time an event needs to reach the server and be stored. */
const NEWEST_PAGE_LIMIT = 200
const MAX_LIVE_EVENTS = 5_000
/** Windows kept at once: a few panels on different intervals. */
const MAX_WINDOWS = 8

export type LiquidationBucketsWindow = {
  interval: CandleInterval
  /** Epoch milliseconds, inclusive. */
  from: number
  /** Epoch milliseconds, exclusive. */
  to: number
}

export type LiquidationBucketsRead = {
  buckets: AggregatedLiquidationBucket[]
  truncated: boolean
  /** Set when stored history failed and only live liquidations are current. */
  historyError?: unknown
}

export type LiquidationBucketsFeedDeps = {
  /** Joins the live stream; returns the unsubscribe. */
  subscribe: (handlers: {
    onOpenChange: (open: boolean) => void
    onEvent: (event: AggregatedLiquidationEvent) => void
  }) => () => void
  fetchBuckets: (window: LiquidationBucketsWindow) => Promise<AggregatedLiquidationsBuckets>
  fetchNewestPage: (limit: number) => Promise<AggregatedLiquidationsHistoryPage>
}

type StoredWindow = {
  /** Socket connection this was read under; another one may have missed events. */
  connection: number
  cut: number
  buckets: AggregatedLiquidationBucket[]
  events: AggregatedLiquidationEvent[]
  truncated: boolean
}

function addBuckets(
  stored: readonly AggregatedLiquidationBucket[],
  live: readonly AggregatedLiquidationBucket[],
): AggregatedLiquidationBucket[] {
  const byTime = new Map(stored.map((bucket) => [bucket.time, bucket]))
  for (const bucket of live) {
    const base = byTime.get(bucket.time)
    byTime.set(bucket.time, {
      time: bucket.time,
      long: (base?.long ?? 0) + bucket.long,
      short: (base?.short ?? 0) + bucket.short,
    })
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

export function createLiquidationBucketsFeed(deps: LiquidationBucketsFeedDeps) {
  const windows = new Map<string, StoredWindow>()
  const pending = new Map<string, Promise<StoredWindow>>()
  let live: AggregatedLiquidationEvent[] = []
  let isOpen = false
  let connection = 0
  let users = 0
  let unsubscribe: (() => void) | null = null

  function onOpenChange(open: boolean): void {
    if (open && !isOpen) connection += 1
    isOpen = open
  }

  function onEvent(event: AggregatedLiquidationEvent): void {
    live.push(event)
    if (live.length <= MAX_LIVE_EVENTS) return
    // Dropped events are on the server by now, so re-read the stored part.
    live = live.slice(-MAX_LIVE_EVENTS / 2)
    connection += 1
  }

  async function loadStored(window: LiquidationBucketsWindow): Promise<StoredWindow> {
    const readUnder = connection
    const page = await deps.fetchNewestPage(NEWEST_PAGE_LIMIT)
    // The oldest row's trade time can be shared with rows behind the page, so
    // the page is complete only after it.
    const cut = page.hasMore && page.nextBefore !== null ? page.nextBefore + 1 : 0
    const end = Math.min(cut, window.to)
    const stored =
      window.from < end ? await deps.fetchBuckets({ ...window, to: end }) : null
    return {
      connection: readUnder,
      cut,
      buckets: stored?.buckets ?? [],
      events: page.events,
      truncated: stored?.truncated ?? false,
    }
  }

  function readStored(key: string, window: LiquidationBucketsWindow): Promise<StoredWindow> {
    const joined = pending.get(key)
    if (joined) return joined
    const request = loadStored(window)
      .then((stored) => {
        windows.delete(key)
        windows.set(key, stored)
        if (windows.size > MAX_WINDOWS) windows.delete([...windows.keys()][0])
        return stored
      })
      .finally(() => pending.delete(key))
    pending.set(key, request)
    return request
  }

  return {
    /** Keeps the live stream open until the returned release is called. */
    retain(): () => void {
      users += 1
      unsubscribe ??= deps.subscribe({ onOpenChange, onEvent })
      let active = true
      return () => {
        if (!active) return
        active = false
        users -= 1
        if (users > 0) return
        unsubscribe?.()
        unsubscribe = null
        isOpen = false
        live = []
        windows.clear()
      }
    },

    async read(window: LiquidationBucketsWindow): Promise<LiquidationBucketsRead> {
      const key = `${window.interval}|${window.from}`
      let stored = windows.get(key)
      let historyError: unknown
      const current =
        stored !== undefined &&
        isOpen &&
        stored.connection === connection &&
        stored.cut <= window.to
      if (!current) {
        try {
          stored = await readStored(key, window)
        } catch (error) {
          // Without the socket nothing here is current: let the caller say so.
          if (!isOpen) throw error
          historyError = error
        }
      }
      const cut = stored?.cut ?? 0
      const recent = mergeAggregatedLiquidationEvents(stored?.events ?? [], live).filter(
        (event) =>
          event.tradeTime >= Math.max(cut, window.from) && event.tradeTime < window.to,
      )
      return {
        buckets: addBuckets(
          stored?.buckets ?? [],
          bucketAggregatedLiquidationEvents(recent, window.interval),
        ),
        truncated: stored?.truncated ?? false,
        ...(historyError === undefined ? {} : { historyError }),
      }
    },
  }
}
