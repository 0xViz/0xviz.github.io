import type {
  ISeriesApi,
  ISeriesPrimitive,
  ISeriesPrimitiveAxisView,
  Time,
} from 'lightweight-charts'
import { rgbaFromResolvedCssColor } from '../lib/resolveCssColor.ts'

/** Half of the label height, so a label at the edge of the axis is not cut off. */
const LABEL_HALF_HEIGHT_PX = 11

/** Black or white, by the same rule the library uses for its own labels. */
function contrastTextColor(background: string): string {
  const match = /^rgba\((\d+), (\d+), (\d+),/.exec(background)
  if (!match) return '#000000'
  const [, r, g, b] = match.map(Number)
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#000000' : '#ffffff'
}

/**
 * The highlighted price on the candle axis: always the close of the newest candle.
 *
 * It replaces the library's last-value label, which switches to the last *visible* candle when
 * the user scrolls back and then reads like the current price. When the live price is outside
 * the visible price range the label waits at the nearest edge of the axis.
 *
 * Everything is read from the series while the library paints, so a new candle, a theme change
 * or a scroll needs no call here and the primitive never requests a redraw.
 */
export class LivePriceLabelPrimitive implements ISeriesPrimitive<Time> {
  private readonly _views: readonly ISeriesPrimitiveAxisView[]

  constructor(series: ISeriesApi<'Candlestick', Time>) {
    const price = () => {
      const last = series.lastValueData(true)
      return last.noData ? null : last.price
    }
    const y = () => {
      const value = price()
      return value === null ? null : series.priceToCoordinate(value)
    }
    const backColor = () => rgbaFromResolvedCssColor(series.options().priceLineColor, 1)
    this._views = [
      {
        visible: () => y() !== null,
        coordinate: () => {
          const lowest = series.getPane().getHeight() - LABEL_HALF_HEIGHT_PX
          return Math.max(LABEL_HALF_HEIGHT_PX, Math.min(lowest, y() ?? 0))
        },
        text: () => {
          const value = price()
          return value === null ? '' : series.priceFormatter().format(value)
        },
        textColor: () => contrastTextColor(backColor()),
        backColor,
      },
    ]
  }

  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    return this._views
  }
}
