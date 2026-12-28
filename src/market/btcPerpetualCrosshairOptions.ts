import {
  CrosshairMode,
  LineStyle,
  type CrosshairLineOptions,
  type CrosshairOptions,
  type DeepPartial,
} from 'lightweight-charts'
import { rgbaFromResolvedCssColor } from '../lib/resolveCssColor.ts'
import {
  BTC_PERPETUAL_CURRENT_PRICE_LINE_OPACITY,
  BTC_PERPETUAL_CURRENT_PRICE_LINE_WIDTH,
} from './btcPerpetualCurrentPriceLineOptions.ts'

/** The crosshair shares the current price line's hairline width and opacity. */
export const BTC_PERPETUAL_CROSSHAIR_LINE_OPACITY = BTC_PERPETUAL_CURRENT_PRICE_LINE_OPACITY
export const BTC_PERPETUAL_CROSSHAIR_LINE_WIDTH = BTC_PERPETUAL_CURRENT_PRICE_LINE_WIDTH
export const BTC_PERPETUAL_CROSSHAIR_LINE_STYLE = LineStyle.LargeDashed

/**
 * Crosshair options for the BTC Perpetual chart.
 *
 * `CrosshairMode.Normal` keeps the horizontal line and price label on the exact
 * pointer Y instead of magnet-snapping to the hovered candle's OHLC value.
 * Line colors are derived from the theme-resolved foreground so the widget does
 * not hardcode palette colors.
 */
export function btcPerpetualCrosshairOptions(
  resolvedThemeForeground: string,
): DeepPartial<CrosshairOptions> {
  const color = rgbaFromResolvedCssColor(
    resolvedThemeForeground,
    BTC_PERPETUAL_CROSSHAIR_LINE_OPACITY,
  )
  const line = (): DeepPartial<CrosshairLineOptions> => ({
    color,
    width: BTC_PERPETUAL_CROSSHAIR_LINE_WIDTH,
    style: BTC_PERPETUAL_CROSSHAIR_LINE_STYLE,
    visible: true,
    labelVisible: true,
  })

  return {
    mode: CrosshairMode.Normal,
    vertLine: line(),
    horzLine: line(),
  }
}
