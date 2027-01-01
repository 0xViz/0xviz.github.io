import type { LogicalRange } from 'lightweight-charts'

/** Minimum bars requested from daily/weekly context endpoints (backend mirrors this). */
export const MARKET_CHART_MIN_INITIAL_HISTORY_BARS = 750

/**
 * Bars *shown* on first open, and on a timeframe with no saved viewport (README:
 * "last 120 visible on open"). This is only the visible window: the history that
 * is *loaded* is separate and larger — the first request asks for at least
 * `MARKET_CHART_MIN_INITIAL_HISTORY_BARS` (750) bars, and each older page adds
 * `HISTORY_BATCH_BARS` (500) when the user scrolls back.
 */
export const MARKET_CHART_INITIAL_VISIBLE_BARS = 120

/**
 * Logical range for the last `visibleBars` candles when history exceeds that count;
 * otherwise show the full series. Returns null when there is no data.
 */
export function computeInitialVisibleLogicalRange(
  barCount: number,
  visibleBars: number = MARKET_CHART_INITIAL_VISIBLE_BARS,
): LogicalRange | null {
  if (barCount <= 0) return null
  if (barCount <= visibleBars) {
    return { from: 0, to: barCount - 1 } as LogicalRange
  }
  const from = barCount - visibleBars
  const to = barCount - 1
  return { from, to } as LogicalRange
}
