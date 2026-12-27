/**
 * Feed status of the Aggregated Liquidations pane, painted as its status dot.
 *
 * The source token comes from the pane's own `source` **setting**, never from the
 * chart's candle exchange, and the status comes from the applied bucket window.
 */
import { MARKET_EXCHANGE_SOURCE_TOKEN } from './indicators.ts'
import type { MarketSourceToken } from './indicators.ts'
import type { AggregatedLiquidationsSource } from './aggregatedLiquidationsSettings.ts'
import {
  composePaneStatusLabel,
  polledPaneStatus,
  type PaneStatusLabel,
} from './paneStatusLabel.ts'

/** Pane-label title of the Aggregated Liquidations pane. */
export const AGGREGATED_LIQUIDATIONS_PANE_TITLE = 'AGG LIQ'

/**
 * Venue token of one `source` setting value. `binance` is the only value the
 * bucket store can serve in V1 (the dialog disables the others and
 * `sanitizeAggregatedLiquidationsSettings` falls back to it), and `both` names no
 * single venue. The mapping exists so the label can never inherit the chart's
 * exchange.
 */
const AGGREGATED_LIQUIDATIONS_SOURCE_TOKEN: Record<
  AggregatedLiquidationsSource,
  MarketSourceToken | null
> = {
  binance: MARKET_EXCHANGE_SOURCE_TOKEN.binance,
  hyperliquid: MARKET_EXCHANGE_SOURCE_TOKEN.hyperliquid,
  both: null,
}

/** Pane-label source token of one settings value (`null` = no single venue). */
export function aggregatedLiquidationsSourceToken(
  source: AggregatedLiquidationsSource,
): MarketSourceToken | null {
  return AGGREGATED_LIQUIDATIONS_SOURCE_TOKEN[source]
}

/**
 * Label of the Aggregated Liquidations pane.
 *
 * `lastAppliedAt` is the wall-clock time of the bucket window the pane is
 * drawing for the current chart state, or `null` when no response for it has
 * applied yet — the label then reads `SYNCING`, so an empty pane is never
 * mistaken for a disabled indicator.
 */
export function aggregatedLiquidationsPaneLabel(params: {
  /** The pane's own `source` setting, never the candle exchange. */
  source: AggregatedLiquidationsSource
  lastAppliedAt: number | null
  nowMs: number
}): PaneStatusLabel {
  const status = polledPaneStatus({
    lastAppliedAt: params.lastAppliedAt,
    nowMs: params.nowMs,
  })
  return composePaneStatusLabel({
    title: AGGREGATED_LIQUIDATIONS_PANE_TITLE,
    source: aggregatedLiquidationsSourceToken(params.source),
    status: status.status,
    tone: status.tone,
  })
}
