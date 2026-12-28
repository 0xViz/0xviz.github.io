/**
 * Shared feed-status dot of the chart panes.
 *
 * A pane with a live feed paints one small dot in its top-right corner: green
 * while the feed is live, grey until its first data, red once it is stale or
 * offline. No text is drawn on the chart; the menu row and the settings dialog
 * name the data source. Every pane uses this one painter.
 */
import {
  MARKET_SEMANTIC_NEGATIVE_COLOR,
  MARKET_SEMANTIC_POSITIVE_COLOR,
} from './marketSemanticColors.ts'
import {
  MARKET_STYLE_PALETTE,
  marketStyleColorWithOpacity,
} from './marketStylePalette.ts'
import type { MarketSourceToken } from './indicators.ts'
import { withThemeDefaults } from './themeDefaultColors.ts'

const PANE_STATUS_DOT_RADIUS_CSS = 2.5
/** Vertical step between the dots of several profiles in one pane. */
const PANE_STATUS_DOT_STEP_CSS = 12
/** Dot centre, measured from the pane's top and right plot edges. */
const PANE_STATUS_DOT_TOP_CSS = 9
const PANE_STATUS_DOT_RIGHT_CSS = 8
/**
 * Staleness window of a polled pane, in ms: three 5 s live-refresh periods
 * (`AGGREGATED_LIQUIDATIONS_BUCKETS_LIVE_REFRESH_MS`). Past it the pane stops
 * claiming a fresh read, which also covers a failing read because the age keeps
 * growing without one.
 */
export const PANE_STATUS_LABEL_STALE_AFTER_MS = 15_000
/**
 * Repaint cadence of a polled pane. The status is resolved per paint, so without
 * it a failing read (which changes no data) would never turn the dot red.
 */
export const PANE_STATUS_LABEL_REFRESH_MS = 1_000

export type PaneStatusTone = 'live' | 'stale' | 'pending'

const PANE_STATUS_DOT_COLOR: Record<PaneStatusTone, string> = {
  live: MARKET_SEMANTIC_POSITIVE_COLOR,
  stale: MARKET_SEMANTIC_NEGATIVE_COLOR,
  pending: MARKET_STYLE_PALETTE.medium,
}

export type PaneStatusLabel = {
  /** Readable status, e.g. `LEV LIQ · HYPERLIQUID · LIVE 2s ago`. Never painted. */
  text: string
  /** The painted part: the colour of the dot. */
  tone: PaneStatusTone
}

/** Compose one pane status from its title, data source and status wording. */
export function composePaneStatusLabel(params: {
  /** Pane title, e.g. `SL`, `LEV LIQ` or `AGG LIQ`. */
  title: string
  /** Data-source token, or `null` when the pane reads the chart's own candles. */
  source: MarketSourceToken | null
  /** Status wording, e.g. `LIVE 2s ago`, `STALE 42s`, `SYNCING`. */
  status: string
  tone: PaneStatusTone
}): PaneStatusLabel {
  return {
    text: [params.title, params.source?.label, params.status].filter(Boolean).join(' · '),
    tone: params.tone,
  }
}

/**
 * Status word + tone for a pane whose feed is polled rather than streamed
 * (Aggregated Liquidations reads one bucket window per live-refresh period).
 *
 * It uses the L4 profiles' own vocabulary: `SYNCING` until the first response
 * for the current chart state applied, then `LIVE <age>s ago`, and `STALE
 * <age>s` once the last successful read is older than `staleAfterMs`.
 */
export function polledPaneStatus(params: {
  /** Wall-clock time of the last applied response, `null` = none yet. */
  lastAppliedAt: number | null
  nowMs: number
  staleAfterMs?: number
}): { status: string; tone: PaneStatusTone } {
  if (params.lastAppliedAt === null) return { status: 'SYNCING', tone: 'pending' }
  const ageMs = Math.max(0, params.nowMs - params.lastAppliedAt)
  const ageSeconds = Math.round(ageMs / 1000)
  const staleAfterMs = params.staleAfterMs ?? PANE_STATUS_LABEL_STALE_AFTER_MS
  if (ageMs > staleAfterMs) return { status: `STALE ${ageSeconds}s`, tone: 'stale' }
  return { status: `LIVE ${ageSeconds}s ago`, tone: 'live' }
}

/** Paint one pane's status dot into a bitmap-space pane canvas. */
export function paintPaneStatusDot(params: {
  context: CanvasRenderingContext2D
  horizontalPixelRatio: number
  verticalPixelRatio: number
  /** Pane plot width in bitmap pixels (the price scale is excluded). */
  bitmapWidth: number
  tone: PaneStatusTone
  /** Stacked position, 0 = the top one. */
  row?: number
}): void {
  const { context, horizontalPixelRatio, verticalPixelRatio, bitmapWidth, tone } = params
  if (!(bitmapWidth > 0)) return
  context.fillStyle = marketStyleColorWithOpacity(
    withThemeDefaults(PANE_STATUS_DOT_COLOR[tone]),
    90,
  )
  context.beginPath()
  context.arc(
    bitmapWidth - PANE_STATUS_DOT_RIGHT_CSS * horizontalPixelRatio,
    (PANE_STATUS_DOT_TOP_CSS + (params.row ?? 0) * PANE_STATUS_DOT_STEP_CSS) *
      verticalPixelRatio,
    PANE_STATUS_DOT_RADIUS_CSS * verticalPixelRatio,
    0,
    2 * Math.PI,
  )
  context.fill()
}
