/**
 * Source wording of the Liquidation Event Marks overlay (Issue #301).
 *
 * The marks are **Binance USD-M** execution events on whichever candle exchange
 * the chart shows. The menu row takes `· Binance data` from the venue table in
 * `indicators.ts`; this module owns the settings dialog and hover copy.
 */

/**
 * Short lowercase source wording used in the hover readout and the settings
 * dialog, e.g. `Binance liquidations`.
 */
export const LIQUIDATION_EVENT_MARKS_SOURCE_LABEL = 'Binance liquidations'

/**
 * Placement note shown in the settings dialog: the object draws on both candle
 * exchanges from one Binance store, at the raw event price, and that is accepted.
 */
export const LIQUIDATION_EVENT_MARKS_SOURCE_NOTE =
  'Sourced from Binance USD-M executions on either candle exchange. Every mark is ' +
  'drawn at its raw Binance execution price, so on a Hyperliquid chart a mark can ' +
  'sit outside the candle’s high–low band because of basis; that is expected and ' +
  'the price is never clamped, scaled or rebased.'

/**
 * Source line of the hover readout. One string for every chart exchange, so the
 * readout can never imply the marks came from the chart's own venue.
 */
export function liquidationEventMarksHoverSourceLine(): string {
  return `${LIQUIDATION_EVENT_MARKS_SOURCE_LABEL} · drawn at its raw Binance execution price`
}
