import {
  LineStyle,
  type CandlestickSeriesPartialOptions,
  type LineWidth,
} from 'lightweight-charts'
import { rgbaFromResolvedCssColor } from '../lib/resolveCssColor.ts'

/**
 * The library strips alpha when it derives the price-axis label background and
 * auto-contrast text from the line color, so the current-price label stays
 * opaque and readable however faint the line is.
 */
export const BTC_PERPETUAL_CURRENT_PRICE_LINE_OPACITY = 0.25
/**
 * Half a CSS pixel: a hairline of one device pixel on a 2x screen. The library
 * floors `width * pixelRatio`, and at 1x the resulting 0 is ignored by the canvas,
 * which keeps its default of one pixel, so the line never disappears. The public
 * `LineWidth` type only lists whole numbers, hence the cast.
 */
export const BTC_PERPETUAL_CURRENT_PRICE_LINE_WIDTH = 0.5 as LineWidth
/**
 * The Lightweight Charts default for `priceLineStyle` is `LineStyle.Dashed`.
 * Setting it explicitly preserves the line's pre-existing pattern; the dashes
 * shrink with the line width.
 */
export const BTC_PERPETUAL_CURRENT_PRICE_LINE_STYLE = LineStyle.Dashed

/**
 * Current-price line options for the BTC Perpetual candlestick series.
 *
 * The color is derived from the theme-resolved foreground so the widget does
 * not hardcode palette colors; hairline width and low alpha keep the line behind
 * the candles.
 */
export function btcPerpetualCurrentPriceLineOptions(
  resolvedThemeForeground: string,
): CandlestickSeriesPartialOptions {
  return {
    priceLineVisible: true,
    priceLineStyle: BTC_PERPETUAL_CURRENT_PRICE_LINE_STYLE,
    priceLineWidth: BTC_PERPETUAL_CURRENT_PRICE_LINE_WIDTH,
    priceLineColor: rgbaFromResolvedCssColor(
      resolvedThemeForeground,
      BTC_PERPETUAL_CURRENT_PRICE_LINE_OPACITY,
    ),
  }
}
