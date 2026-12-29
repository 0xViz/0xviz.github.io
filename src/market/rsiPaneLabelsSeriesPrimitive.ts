import type {
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  Time,
} from 'lightweight-charts'
import type { RsiSettings } from './rsi.ts'

const FONT_SIZE_PX = 10
const EDGE_PX = 4
/** Distance between a level line and its number. */
const LEVEL_GAP_PX = 2
const OUTLINE_WIDTH_PX = 3

/**
 * The words of the RSI pane: `RSI 14` in the top-left corner and the two threshold numbers at the
 * right end of their lines, the upper one above its line and the lower one below, so neither
 * stands in the band where the RSI line usually runs. A pane too low for the numbers there gets
 * them after the name: `RSI 14 · 30–70`.
 *
 * Settings, scale and theme are read while the library paints. Everything that changes them also
 * repaints the pane, so the primitive never requests a redraw.
 */
export class RsiPaneLabelsPrimitive implements ISeriesPrimitive<Time> {
  private _attached: SeriesAttachedParameter<Time> | null = null
  private readonly _views: readonly IPrimitivePaneView[]

  constructor(
    getSettings: () => RsiSettings,
    /** What the pane shows behind the chart; the canvas itself is transparent on dark themes. */
    getBackgroundColor: () => string | undefined,
  ) {
    const renderer: IPrimitivePaneRenderer = {
      draw: (target) => {
        const attached = this._attached
        if (!attached) return
        const { chart, series } = attached
        const { textColor, fontFamily } = chart.options().layout
        const { period, overbought, oversold } = getSettings()
        const upper = series.priceToCoordinate(overbought)
        const lower = series.priceToCoordinate(oversold)
        target.useMediaCoordinateSpace(({ context, mediaSize }) => {
          context.font = `${FONT_SIZE_PX}px ${fontFamily}`
          context.fillStyle = textColor
          // An outline in the pane's own color keeps the text readable where a line runs behind it.
          context.strokeStyle = getBackgroundColor() ?? 'transparent'
          context.lineWidth = OUTLINE_WIDTH_PX
          context.lineJoin = 'round'
          context.textBaseline = 'top'
          const paint = (text: string, x: number, y: number) => {
            context.strokeText(text, x, y)
            context.fillText(text, x, y)
          }

          const upperTop = (upper ?? 0) - LEVEL_GAP_PX - FONT_SIZE_PX
          const lowerTop = (lower ?? mediaSize.height) + LEVEL_GAP_PX
          const numbersFit = upperTop >= 0 && lowerTop + FONT_SIZE_PX <= mediaSize.height

          context.textAlign = 'left'
          paint(
            numbersFit ? `RSI ${period}` : `RSI ${period} · ${oversold}–${overbought}`,
            EDGE_PX,
            numbersFit ? EDGE_PX : 0,
          )
          if (!numbersFit) return
          context.textAlign = 'right'
          paint(String(overbought), mediaSize.width - EDGE_PX, upperTop)
          paint(String(oversold), mediaSize.width - EDGE_PX, lowerTop)
        })
      },
    }
    this._views = [{ zOrder: () => 'top', renderer: () => renderer }]
  }

  attached(params: SeriesAttachedParameter<Time>): void {
    this._attached = params
  }

  detached(): void {
    this._attached = null
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._views
  }
}
