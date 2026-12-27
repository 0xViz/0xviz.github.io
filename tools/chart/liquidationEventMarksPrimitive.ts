/**
 * Custom Lightweight Charts series primitive for Liquidation Event Marks (LL-4C).
 *
 * Paints live events as horizontal marks at their raw execution price, centered in
 * the candle column from the current time-scale coordinates and bar spacing, with
 * LL-4B length/thickness/opacity, fixed semantic colors and optional amount labels.
 * Marks are never aggregated, merged, stacked, clamped, scaled or rebased. Marks
 * paint above candles at `'top'`; the DOM drawing overlay stays above the canvas.
 * Type-only chart-library imports; no React, DOM app state, storage or global state.
 */
import type { IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesPrimitive, Time, UTCTimestamp } from 'lightweight-charts'
import {
  DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS, sanitizeLiquidationEventMarksSettings,
  type LiquidationEventMark, type LiquidationEventMarksSettings,
} from '../layers/liquidations/eventMarks.ts'
import { liquidationEventMarksGeometry, type LiquidationEventMarkGeometry } from '../layers/liquidations/eventMarksGeometry.ts'

/** LWC pane-view z-order above the candle series; drawings render in a DOM overlay above the canvas. */
export const LIQUIDATION_EVENT_MARKS_PRIMITIVE_Z_ORDER = 'top' as const
export const LIQUIDATION_EVENT_MARKS_LABEL_GAP_PX = 4
export const LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX = 11

/** Context read through the getter on every draw so updates never paint stale marks or settings. */
export interface LiquidationEventMarksPrimitiveContext {
  /** Live marks in input order; each event stays one independent mark in its candle column. */
  readonly marks: readonly LiquidationEventMark[]
  /** Persisted Event Marks settings (sanitized defensively); direct fields may override thresholds. */
  readonly settings?: unknown
  readonly minNotionalUsd?: number
  readonly labelThresholdUsd?: number
}
export interface LiquidationEventMarksTimeScale {
  timeToCoordinate(time: Time): number | null
  options(): { readonly barSpacing?: number }
}
export interface LiquidationEventMarksChart { timeScale(): LiquidationEventMarksTimeScale }
export interface LiquidationEventMarksSeries {
  priceToCoordinate(price: number): number | null
  attachPrimitive(primitive: ISeriesPrimitive<Time>): void
  detachPrimitive(primitive: ISeriesPrimitive<Time>): void
}
export interface LiquidationEventMarksPrimitiveHandle { update(): void; dispose(): void }

type DrawTarget = Parameters<IPrimitivePaneRenderer['draw']>[0]
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

function resolveSettings(context: LiquidationEventMarksPrimitiveContext): LiquidationEventMarksSettings {
  const base = context.settings === undefined ? { ...DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS } : sanitizeLiquidationEventMarksSettings(context.settings)
  if (context.minNotionalUsd === undefined && context.labelThresholdUsd === undefined) return base
  return sanitizeLiquidationEventMarksSettings({
    ...base,
    ...(context.minNotionalUsd === undefined ? {} : { minNotionalUsd: context.minNotionalUsd }),
    ...(context.labelThresholdUsd === undefined ? {} : { labelThresholdUsd: context.labelThresholdUsd }),
  })
}

function isDrawableMark(mark: unknown): mark is LiquidationEventMark {
  if (!mark || typeof mark !== 'object') return false
  const candidate = mark as Partial<LiquidationEventMark>
  return (candidate.side === 'long' || candidate.side === 'short')
    && isFiniteNumber(candidate.time) && isFiniteNumber(candidate.price) && candidate.price > 0
}

class LiquidationEventMarksRenderer implements IPrimitivePaneRenderer {
  private readonly getSeries: () => LiquidationEventMarksSeries | null
  private readonly getChart: () => LiquidationEventMarksChart | null
  private readonly getContext: () => LiquidationEventMarksPrimitiveContext
  constructor(getSeries: () => LiquidationEventMarksSeries | null, getChart: () => LiquidationEventMarksChart | null, getContext: () => LiquidationEventMarksPrimitiveContext) {
    this.getSeries = getSeries; this.getChart = getChart; this.getContext = getContext
  }
  draw(target: DrawTarget): void {
    const series = this.getSeries(), chart = this.getChart(), context = this.getContext()
    if (!series || !chart || !context || !Array.isArray(context.marks) || context.marks.length === 0) return
    const timeScale = chart.timeScale(), barSpacing = timeScale.options().barSpacing
    if (!isFiniteNumber(barSpacing) || barSpacing <= 0) return
    const geometries = liquidationEventMarksGeometry(context.marks.filter(isDrawableMark), resolveSettings(context))
    if (geometries.length === 0) return
    target.useBitmapCoordinateSpace((scope) => {
      const canvas = scope.context, width = scope.mediaSize.width, height = scope.mediaSize.height
      const bitmapWidth = scope.bitmapSize?.width, bitmapHeight = scope.bitmapSize?.height
      const hRatio = scope.horizontalPixelRatio, vRatio = scope.verticalPixelRatio
      if (!isFiniteNumber(width) || !isFiniteNumber(height) || width <= 0 || height <= 0 || !isFiniteNumber(bitmapWidth) || !isFiniteNumber(bitmapHeight) || bitmapWidth <= 0 || bitmapHeight <= 0 || !isFiniteNumber(hRatio) || !isFiniteNumber(vRatio) || hRatio <= 0 || vRatio <= 0) return
      type PlacedMark = { geometry: LiquidationEventMarkGeometry; x: number; y: number; left: number; top: number; width: number; height: number }
      const placed: PlacedMark[] = []
      for (const geometry of geometries) {
        const x = timeScale.timeToCoordinate((geometry.time / 1000) as UTCTimestamp), y = series.priceToCoordinate(geometry.price)
        if (!isFiniteNumber(x) || !isFiniteNumber(y) || x < 0 || x > width || y < 0 || y > height) continue
        const markWidth = geometry.lengthFactor * barSpacing * hRatio, markHeight = Math.max(1, geometry.thicknessPx * vRatio)
        placed.push({ geometry, x, y, left: x * hRatio - markWidth / 2, top: y * vRatio - markHeight / 2, width: markWidth, height: markHeight })
      }
      if (placed.length === 0) return
      canvas.save()
      canvas.beginPath(); canvas.rect(0, 0, bitmapWidth, bitmapHeight); canvas.clip()
      for (const mark of placed) {
        canvas.globalAlpha = mark.geometry.opacity
        canvas.fillStyle = mark.geometry.color
        canvas.fillRect(mark.left, mark.top, mark.width, mark.height)
      }
      const fontSize = Math.max(10, Math.round(LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX * vRatio))
      const gap = LIQUIDATION_EVENT_MARKS_LABEL_GAP_PX * hRatio
      const occupied: { x: number; y: number; width: number; height: number }[] = []
      canvas.font = `${fontSize}px sans-serif`; canvas.textBaseline = 'middle'; canvas.globalAlpha = 1
      for (const mark of placed) {
        const label = mark.geometry.label
        if (label === null || label === undefined || label === '') continue
        const text = String(label)
        const measured = typeof canvas.measureText === 'function' ? canvas.measureText(text).width : text.length * fontSize * 0.6
        const textWidth = isFiniteNumber(measured) && measured > 0 ? measured : text.length * fontSize * 0.6
        const right = mark.left + mark.width + gap, left = mark.left - gap - textWidth
        const labelX = right + textWidth <= bitmapWidth ? right : left >= 0 ? left : Math.max(0, bitmapWidth - textWidth)
        const labelY = Math.min(bitmapHeight - fontSize / 2, Math.max(fontSize / 2, mark.y * vRatio))
        const rect = { x: labelX, y: labelY - fontSize / 2, width: textWidth, height: fontSize }
        if (occupied.some((other) => rect.x < other.x + other.width && rect.x + rect.width > other.x && rect.y < other.y + other.height && rect.y + rect.height > other.y)) continue
        occupied.push(rect)
        canvas.fillStyle = mark.geometry.color
        canvas.fillText(text, labelX, labelY)
      }
      canvas.globalAlpha = 1
      canvas.restore()
    })
  }
}

class LiquidationEventMarksPrimitive implements ISeriesPrimitive<Time> {
  private chart: LiquidationEventMarksChart | null = null
  private series: LiquidationEventMarksSeries | null = null
  private requestUpdate: (() => void) | null = null
  private readonly getContext: () => LiquidationEventMarksPrimitiveContext
  private readonly view: IPrimitivePaneView
  constructor(getContext: () => LiquidationEventMarksPrimitiveContext) {
    this.getContext = getContext
    this.view = { zOrder: () => LIQUIDATION_EVENT_MARKS_PRIMITIVE_Z_ORDER, renderer: () => new LiquidationEventMarksRenderer(() => this.series, () => this.chart, this.getContext) }
  }
  paneViews(): readonly IPrimitivePaneView[] { return [this.view] }
  updateAllViews(): void {}
  attached(param: { chart: LiquidationEventMarksChart; series: LiquidationEventMarksSeries; requestUpdate: () => void }): void {
    this.chart = param.chart; this.series = param.series; this.requestUpdate = param.requestUpdate
  }
  detached(): void { this.dispose() }
  update(): void { this.requestUpdate?.() }
  dispose(): void { this.chart = null; this.series = null; this.requestUpdate = null }
}

/** Attaches the primitive to the candle series and returns an idempotent update/dispose handle. */
export function attachLiquidationEventMarksPrimitive(series: LiquidationEventMarksSeries, getContext: () => LiquidationEventMarksPrimitiveContext): LiquidationEventMarksPrimitiveHandle {
  const primitive = new LiquidationEventMarksPrimitive(getContext)
  series.attachPrimitive(primitive)
  let disposed = false
  return {
    update: () => { if (!disposed) primitive.update() },
    dispose: () => { if (disposed) return; disposed = true; series.detachPrimitive(primitive); primitive.dispose() },
  }
}
