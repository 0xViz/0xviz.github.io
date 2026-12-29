import type {
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  Time,
} from 'lightweight-charts'

const FONT_SIZE_PX = 10
const EDGE_PX = 4
/** Distance between a level line and its number. */
const LEVEL_GAP_PX = 2
const OUTLINE_WIDTH_PX = 3

/** Room around the text of the last-value plate, which the library paints at the right edge. */
const PLATE_PADDING_PX = 12

export type LevelPaneLabels = {
  name: string
  upper: { value: number; text: string }
  lower: { value: number; text: string }
  /** Both levels in a few characters, for a pane too low to write them at their lines. */
  range: string
  /** Text of the line's last-value plate; the numbers stay left of it. */
  plate?: string
}

/**
 * The words of a pane with two level lines (RSI, Rolling VWAP Distance): its name in the top-left
 * corner and the two levels at the right end of their lines, the upper one above its line and the
 * lower one below, so neither stands in the band where the line usually runs. A pane too low for
 * the numbers there gets them after the name: `RSI 14 · 30–70`.
 *
 * Settings, scale and theme are read while the library paints. Everything that changes them also
 * repaints the pane, so the primitive never requests a redraw.
 */
export class LevelPaneLabelsPrimitive implements ISeriesPrimitive<Time> {
  private _attached: SeriesAttachedParameter<Time> | null = null
  private readonly _views: readonly IPrimitivePaneView[]

  constructor(
    getLabels: () => LevelPaneLabels,
    /** What the pane shows behind the chart; the canvas itself is transparent on dark themes. */
    getBackgroundColor: () => string | undefined,
  ) {
    const renderer: IPrimitivePaneRenderer = {
      draw: (target) => {
        const attached = this._attached
        if (!attached) return
        const { chart, series } = attached
        const { textColor, fontFamily, fontSize } = chart.options().layout
        const { name, upper, lower, range, plate } = getLabels()
        const upperY = series.priceToCoordinate(upper.value)
        const lowerY = series.priceToCoordinate(lower.value)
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

          const upperTop = (upperY ?? 0) - LEVEL_GAP_PX - FONT_SIZE_PX
          const lowerTop = (lowerY ?? mediaSize.height) + LEVEL_GAP_PX
          const numbersFit = upperTop >= 0 && lowerTop + FONT_SIZE_PX <= mediaSize.height

          context.textAlign = 'left'
          paint(
            numbersFit ? name : `${name} · ${range}`,
            EDGE_PX,
            numbersFit ? EDGE_PX : 0,
          )
          if (!numbersFit) return
          context.textAlign = 'right'
          const right =
            mediaSize.width -
            EDGE_PX -
            // Measured in the font of these labels, painted by the library in the chart's own.
            (plate
              ? (context.measureText(plate).width * fontSize) / FONT_SIZE_PX + PLATE_PADDING_PX
              : 0)
          paint(upper.text, right, upperTop)
          paint(lower.text, right, lowerTop)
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
