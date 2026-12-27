import type { IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesType, Time } from 'lightweight-charts'
import type { AnalysisPoint, AnalysisSeries, AnalysisSeriesDescriptor, ChartPlacement, Drawing, DrawingPoint, DrawingSelection, DrawingTool, Indicator, LayerAttachment, ModuleIdentity, ModuleMetadata } from '../../contracts/index.ts'

export interface ChartSelectionProgress { readonly connector: boolean; readonly instrument: boolean; readonly timeframe: boolean }
export interface ChartMenuAvailability { readonly exchange: boolean; readonly symbol: boolean; readonly timeframe: boolean; readonly indicators: boolean; readonly tools: boolean }
/** Plan section 7.2.1: Indicators/Tools enable once data selection is complete. */
export function chartMenuAvailability(progress: ChartSelectionProgress): ChartMenuAvailability {
  const dataReady = progress.connector && progress.instrument && progress.timeframe
  return { exchange: true, symbol: progress.connector, timeframe: progress.connector && progress.instrument, indicators: dataReady, tools: dataReady }
}
export interface ChartLayerModule { readonly identity: ModuleIdentity; readonly placement: ChartPlacement }
export interface ChartAnalysisModules { readonly indicators: readonly Indicator[]; readonly drawingTools: readonly DrawingTool[]; readonly layers?: readonly ChartLayerModule[] }
export interface AnalysisMenuOption { readonly id: string; readonly label: string; readonly disabled: boolean; readonly reason?: string }
/** Registry metadata supplies labels; an item stays disabled without data selection or an installed implementation. */
export function analysisMenuOptions(type: 'indicator' | 'drawing-tool' | 'layer', metadata: readonly ModuleMetadata[], modules: ChartAnalysisModules, dataReady: boolean): AnalysisMenuOption[] {
  const installed = type === 'indicator' ? modules.indicators : type === 'drawing-tool' ? modules.drawingTools : modules.layers ?? []
  const implemented = new Set(installed.map((module) => module.identity.id))
  return metadata.filter((record) => record.type === type).map((record) => ({
    id: record.id, label: record.displayName, disabled: !dataReady || !implemented.has(record.id),
    reason: !dataReady ? 'Select Exchange, Symbol and Timeframe first.' : implemented.has(record.id) ? undefined : 'Implementation is not installed.',
  }))
}
export function indicatorDefaultSettings(indicator: Indicator): Readonly<Record<string, string | number | boolean>> {
  return Object.fromEntries(indicator.parameters.map((parameter) => [parameter.key, parameter.defaultValue]))
}
export type ChartMarkerPosition = 'aboveBar' | 'belowBar' | 'inBar' | 'atPriceTop' | 'atPriceMiddle' | 'atPriceBottom'
export type ChartMarkerShape = 'circle' | 'square' | 'arrowUp' | 'arrowDown'
/** Generic price-anchored marker declaration mapped onto the native series markers plugin. */
export interface ChartMarker { readonly time: number; readonly price: number; readonly position: ChartMarkerPosition; readonly shape: ChartMarkerShape; readonly color: string; readonly size?: number }
/** Pre-filtered Event Marks context rendered by the custom series primitive instead of native marker arrows. */
export interface ChartEventMark { readonly time: number; readonly price: number; readonly side: 'long' | 'short'; readonly notional: number }
export interface ChartEventMarksContext { readonly marks: readonly ChartEventMark[]; readonly minNotionalUsd: number; readonly labelThresholdUsd: number }
export interface ChartLayerSeries { readonly attachment: LayerAttachment; readonly descriptors: readonly AnalysisSeriesDescriptor[]; readonly series: readonly AnalysisSeries[]; readonly markers?: readonly ChartMarker[]; readonly eventMarks?: ChartEventMarksContext }
const paneOrder = (layer: ChartLayerSeries): number => layer.attachment.paneOrder ?? 1
export function orderedPaneLayers(layers: readonly ChartLayerSeries[]): ChartLayerSeries[] {
  return layers.filter((layer) => layer.attachment.placement === 'pane').sort((a, b) => paneOrder(a) - paneOrder(b) || a.attachment.id.localeCompare(b.attachment.id))
}
/** Price pane at order 0; lower pane orders render above price, higher render below. */
export type PaneSlot = { readonly price: true } | { readonly price: false; readonly id: string }
export function orderedPaneSlots(layers: readonly ChartLayerSeries[]): PaneSlot[] {
  const visible = orderedPaneLayers(layers).filter((layer) => layer.attachment.visible)
  const slots = (above: boolean) => visible.filter((layer) => (paneOrder(layer) < 0) === above).map((layer): PaneSlot => ({ price: false, id: layer.attachment.id }))
  return [...slots(true), { price: true }, ...slots(false)]
}
export function paneIndexFor(layers: readonly ChartLayerSeries[], layerId: string): number {
  return orderedPaneSlots(layers).findIndex((slot) => !slot.price && slot.id === layerId)
}
/** Moves a visible pane layer one position above/below its neighbour, including across the price pane. */
export function movePaneLayer(layers: readonly ChartLayerSeries[], layerId: string, direction: 'up' | 'down'): readonly ChartLayerSeries[] {
  const slots = orderedPaneSlots(layers).map((slot) => (slot.price ? '' : slot.id))
  const index = slots.indexOf(layerId), target = index + (direction === 'up' ? -1 : 1)
  if (index === -1 || target < 0 || target >= slots.length) return layers
  ;[slots[index], slots[target]] = [slots[target], slots[index]]
  const priceIndex = slots.indexOf(''), orders = new Map(slots.map((id, position) => [id, position - priceIndex]))
  return layers.map((layer) => { const order = orders.get(layer.attachment.id); return order === undefined ? layer : { ...layer, attachment: { ...layer.attachment, paneOrder: order } } })
}
/** Analysis points are UTC milliseconds; Lightweight Charts uses UTC seconds; samples sharing one second keep the latest value. */
export function toAnalysisChartData(points: readonly AnalysisPoint[]): { time: number; value: number }[] {
  const data: { time: number; value: number }[] = []
  for (const { time, value } of points) {
    const seconds = Math.floor(time / 1000), last = data.at(-1)
    if (last?.time === seconds) last.value = value
    else if (!last || last.time < seconds) data.push({ time: seconds, value })
  }
  return data
}
export function seriesForDescriptor(layer: ChartLayerSeries, key: string): readonly AnalysisPoint[] {
  return layer.series.find((series) => series.key === key)?.points ?? []
}
export function appendDrawingAnchor(tool: DrawingTool, anchors: readonly DrawingPoint[], point: DrawingPoint): { anchors: readonly DrawingPoint[]; complete: boolean } {
  const next = [...anchors, point]; return { anchors: next, complete: next.length >= tool.anchorCount }
}
export function hitTestDrawings(drawings: readonly Drawing[], tools: readonly DrawingTool[], point: DrawingPoint, tolerance: number): DrawingSelection | undefined {
  const hit = [...drawings].reverse().find((drawing) => drawing.visible && tools.some((tool) => tool.identity.id === drawing.toolId && tool.hitTest(drawing, point, tolerance)))
  return hit ? { drawingId: hit.id } : undefined
}
export function editDrawingHandle(drawings: readonly Drawing[], tools: readonly DrawingTool[], drawingId: string, handleId: string, point: DrawingPoint): readonly Drawing[] {
  const drawing = drawings.find((item) => item.id === drawingId), tool = drawing && tools.find((candidate) => candidate.identity.id === drawing.toolId)
  if (!drawing || !tool || drawing.locked) return drawings
  return drawings.map((item) => (item.id === drawingId ? tool.edit(item, handleId, point) : item))
}
/** Animation-frame scheduler used to coalesce vertical price-scale redraws and cancel pending work on cleanup. */
export interface ChartViewRedrawFrame { request(callback: () => void): number; cancel(handle: number): void }
/** Minimal chart view surface needed to keep drawing overlays aligned with horizontal and vertical scale changes. */
export interface ChartViewRedrawTarget {
  readonly timeScale: {
    subscribeVisibleLogicalRangeChange(listener: () => void): void
    unsubscribeVisibleLogicalRangeChange(listener: () => void): void
    subscribeSizeChange(listener: () => void): void
    unsubscribeSizeChange(listener: () => void): void
  }
  readonly series: {
    coordinateToPrice(coordinate: number): number | null
    attachPrimitive(primitive: { updateAllViews(): void }): void
    detachPrimitive(primitive: { updateAllViews(): void }): void
  }
}
const defaultRedrawFrame: ChartViewRedrawFrame = {
  request: (callback) => requestAnimationFrame(callback), cancel: (handle) => cancelAnimationFrame(handle),
}
/**
 * Subscribes one drawing-view redraw listener to horizontal range/size changes and to vertical price-scale changes.
 * Installed lightweight-charts exposes no price-scale subscription: a primitive attached to the candle series is
 * notified through updateAllViews on price-axis drag, double-click reset, autoscale and scale-range changes. Price-scale
 * notifications are coalesced into one animation frame by comparing the series price mapping and are released on cleanup.
 */
export function subscribeChartViewRedraw(target: ChartViewRedrawTarget, listener: () => void, frame: ChartViewRedrawFrame = defaultRedrawFrame): () => void {
  const { timeScale, series } = target
  const scaleKey = (): string => `${series.coordinateToPrice(0) ?? ''}|${series.coordinateToPrice(1) ?? ''}`
  let previousScaleKey = scaleKey(), frameHandle: number | null = null, released = false
  const primitive = {
    updateAllViews(): void {
      if (released) return
      const nextKey = scaleKey()
      if (nextKey === previousScaleKey) return
      previousScaleKey = nextKey
      if (frameHandle !== null) return
      frameHandle = frame.request(() => { frameHandle = null; if (!released) listener() })
    },
  }
  timeScale.subscribeVisibleLogicalRangeChange(listener)
  timeScale.subscribeSizeChange(listener)
  series.attachPrimitive(primitive)
  return () => {
    if (released) return
    released = true
    timeScale.unsubscribeVisibleLogicalRangeChange(listener)
    timeScale.unsubscribeSizeChange(listener)
    series.detachPrimitive(primitive)
    if (frameHandle !== null) { frame.cancel(frameHandle); frameHandle = null }
  }
}

export type ChartProfileSide = 'long' | 'short'
export interface ChartProfileLevel { readonly side: ChartProfileSide; readonly price: number; readonly quantity: number }
export interface ChartProfileRow { readonly row: number; readonly priceHigh: number; readonly priceLow: number; readonly long: number; readonly short: number; readonly longUsd: number; readonly shortUsd: number; readonly longFraction: number; readonly shortFraction: number }
export interface ChartProfile { readonly rowHeight: number; readonly rowCount: number; readonly rows: readonly ChartProfileRow[]; readonly domain: number; readonly totalLong: number; readonly totalShort: number; readonly visibleCount: number }
export interface ChartProfileCumulativePoint { readonly side: ChartProfileSide; readonly row: number; readonly price: number; readonly cumulativeUsd: number; readonly fraction: number }
export interface ChartProfileCumulative { readonly spot: number; readonly spotRow: number; readonly longDomainUsd: number; readonly shortDomainUsd: number; readonly long: readonly ChartProfileCumulativePoint[]; readonly short: readonly ChartProfileCumulativePoint[] }
export interface ChartProfileReadSide { readonly side: ChartProfileSide; readonly price: number; readonly signedPercent: number; readonly cumulativeUsd: number }
export interface ChartProfileReadout { readonly read: ChartProfileReadSide; readonly pair: ChartProfileReadSide | null }
export interface ChartProfileSource { readonly levels: readonly ChartProfileLevel[]; readonly cumulative: boolean }
export interface ChartProfileColors { readonly long: string; readonly short: string }
export interface ChartProfileContext { readonly levels: readonly ChartProfileLevel[]; readonly colors: ChartProfileColors; readonly cumulative: boolean; readonly hoverY?: () => number | null }

export const PROFILE_ROW_HEIGHT_CSS = 1
export const PROFILE_MAX_ROWS = 2000
export const PROFILE_MAX_WIDTH_FRACTION = 0.25
export const PROFILE_BAR_OPACITY = 0.6
export const PROFILE_CUMULATIVE_WIDTH_FRACTION = 1 / 15
export const PROFILE_CUMULATIVE_OPACITY = 0.5
const PROFILE_MIXED_ROW_OPACITY = 0.5
const EMPTY_PROFILE: ChartProfile = { rowHeight: PROFILE_ROW_HEIGHT_CSS, rowCount: 0, rows: [], domain: 0, totalLong: 0, totalShort: 0, visibleCount: 0 }

/** Extracts numeric level descriptors emitted by the Price Levels layer; placeholders are ignored. */
export function chartProfileSource(layer: ChartLayerSeries): ChartProfileSource | null {
  const levels: ChartProfileLevel[] = [], populated = new Set(layer.series.filter((series) => series.points.length > 0).map((series) => series.key))
  let cumulative = false
  for (const descriptor of layer.descriptors) {
    const item = descriptor as AnalysisSeriesDescriptor & { side?: unknown; price?: unknown; quantity?: unknown; cumulative?: unknown }
    if (item.cumulative === true) cumulative = true
    if ((item.side === 'long' || item.side === 'short') && populated.has(item.key) && typeof item.price === 'number' && Number.isFinite(item.price) && item.price > 0 && typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0)
      levels.push({ side: item.side, price: item.price, quantity: item.quantity })
  }
  if (levels.length === 0) return null
  levels.sort((a, b) => a.price - b.price || a.side.localeCompare(b.side))
  return { levels, cumulative }
}

/** Bins visible levels into right-edge rows sharing one leftward magnitude scale for both sides. */
export function buildChartProfile(params: { levels: readonly ChartProfileLevel[]; topPrice: number; bottomPrice: number; paneHeight: number }): ChartProfile {
  const high = Math.max(params.topPrice, params.bottomPrice), low = Math.min(params.topPrice, params.bottomPrice), span = high - low, paneHeight = params.paneHeight
  if (!Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(paneHeight) || paneHeight <= 0 || span <= 0) return EMPTY_PROFILE
  const rowCount = Math.min(PROFILE_MAX_ROWS, Math.max(1, Math.ceil(paneHeight / PROFILE_ROW_HEIGHT_CSS)))
  const rowHeight = paneHeight / rowCount
  const buckets = new Map<number, { long: number; short: number; longUsd: number; shortUsd: number; count: number }>()
  let domain = 0, totalLong = 0, totalShort = 0, visibleCount = 0
  for (const level of params.levels) {
    if (!Number.isFinite(level.price) || !Number.isFinite(level.quantity) || level.quantity <= 0 || level.price < low || level.price > high) continue
    const row = Math.min(rowCount - 1, Math.max(0, Math.floor(((high - level.price) / span) * rowCount)))
    const bucket = buckets.get(row) ?? { long: 0, short: 0, longUsd: 0, shortUsd: 0, count: 0 }
    const usd = level.price > 0 ? level.quantity * level.price : 0
    if (level.side === 'long') { bucket.long += level.quantity; bucket.longUsd += usd; totalLong += level.quantity } else { bucket.short += level.quantity; bucket.shortUsd += usd; totalShort += level.quantity }
    bucket.count += 1; visibleCount += 1
    domain = Math.max(domain, bucket.long, bucket.short)
    buckets.set(row, bucket)
  }
  const rows = [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([row, bucket]) => ({
    row, priceHigh: high - (row / rowCount) * span, priceLow: high - ((row + 1) / rowCount) * span,
    long: bucket.long, short: bucket.short, longUsd: bucket.longUsd, shortUsd: bucket.shortUsd,
    longFraction: domain > 0 ? bucket.long / domain : 0, shortFraction: domain > 0 ? bucket.short / domain : 0,
  }))
  return { rowHeight, rowCount, rows, domain, totalLong, totalShort, visibleCount }
}

export function chartProfileMaxBarWidthPx(plotWidth: number, maxWidthFraction = PROFILE_MAX_WIDTH_FRACTION): number {
  if (!Number.isFinite(plotWidth) || plotWidth <= 0) return 0
  const fraction = Number.isFinite(maxWidthFraction) ? Math.min(1, Math.max(0.01, maxWidthFraction)) : PROFILE_MAX_WIDTH_FRACTION
  return plotWidth * fraction
}

export function buildChartProfileCumulative(params: { profile: ChartProfile; levels: readonly ChartProfileLevel[]; spot: number; topPrice: number; bottomPrice: number }): ChartProfileCumulative | null {
  const high = Math.max(params.topPrice, params.bottomPrice), low = Math.min(params.topPrice, params.bottomPrice), span = high - low, spot = params.spot, profile = params.profile
  if (!Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(spot) || spot <= 0 || span <= 0 || profile.rowCount <= 0) return null
  const usd = (level: ChartProfileLevel) => level.price > 0 ? level.quantity * level.price : 0
  const longBelow = (price: number) => params.levels.reduce((sum, level) => level.side === 'long' && level.price > 0 && level.price < price ? sum + usd(level) : sum, 0)
  const shortAbove = (price: number) => params.levels.reduce((sum, level) => level.side === 'short' && level.price > 0 && level.price > price ? sum + usd(level) : sum, 0)
  const spotRow = spot >= high ? 0 : spot <= low ? profile.rowCount - 1 : Math.min(profile.rowCount - 1, Math.max(0, Math.floor(((high - spot) / span) * profile.rowCount)))
  const centre = (row: ChartProfileRow) => (row.priceHigh + row.priceLow) / 2
  const spotInsideBand = spot >= low && spot <= high
  const longRows = profile.rows.filter((row) => centre(row) <= spot)
  const shortRows = profile.rows.filter((row) => centre(row) > spot)
  const longDomainUsd = longRows.length > 0 ? Math.max(0, longBelow(spot) - longBelow(longRows[longRows.length - 1].priceLow)) : 0
  const shortDomainUsd = shortRows.length > 0 ? Math.max(0, shortAbove(spot) - shortAbove(shortRows[0].priceHigh)) : 0
  const fraction = (value: number, domain: number) => Math.min(1, Math.max(0, domain > 0 ? value / domain : 0))
  const long: ChartProfileCumulativePoint[] = []
  if (longDomainUsd > 0) {
    let cumulative = longDomainUsd
    for (let position = longRows.length - 1; position >= 0; position -= 1) {
      const row = longRows[position]
      if (position < longRows.length - 1) cumulative -= longRows[position + 1].longUsd
      const value = Math.max(0, cumulative)
      long.push({ side: 'long', row: row.row, price: centre(row), cumulativeUsd: value, fraction: fraction(value, longDomainUsd) })
    }
    long.reverse()
    if (long.length > 0 && spotInsideBand) long.unshift({ side: 'long', row: spotRow, price: spot, cumulativeUsd: 0, fraction: 0 })
  }
  const short: ChartProfileCumulativePoint[] = []
  if (shortDomainUsd > 0) {
    let cumulative = shortDomainUsd
    for (let position = 0; position < shortRows.length; position += 1) {
      const row = shortRows[position]
      if (position > 0) cumulative -= shortRows[position - 1].shortUsd
      const value = Math.max(0, cumulative)
      short.push({ side: 'short', row: row.row, price: centre(row), cumulativeUsd: value, fraction: fraction(value, shortDomainUsd) })
    }
    if (short.length > 0 && spotInsideBand) short.push({ side: 'short', row: spotRow, price: spot, cumulativeUsd: 0, fraction: 0 })
  }
  return { spot, spotRow, longDomainUsd, shortDomainUsd, long, short }
}

/** Pairs a hovered price band's cumulative readout with the nearest level on the other side of spot. */
export function resolveChartProfileSymmetricReadout(params: { levels: readonly ChartProfileLevel[]; spot: number; readPriceLow: number; readPriceHigh: number }): ChartProfileReadout | null {
  const spot = params.spot, low = Math.min(params.readPriceLow, params.readPriceHigh), high = Math.max(params.readPriceLow, params.readPriceHigh)
  if (!Number.isFinite(spot) || spot <= 0 || !Number.isFinite(low) || !Number.isFinite(high)) return null
  const centre = (low + high) / 2
  if (!Number.isFinite(centre) || centre === spot) return null
  const usd = (level: ChartProfileLevel) => level.price > 0 ? level.quantity * level.price : 0
  const longDomainUsd = params.levels.reduce((sum, level) => level.side === 'long' && level.price > 0 && level.price < spot ? sum + usd(level) : sum, 0)
  const shortDomainUsd = params.levels.reduce((sum, level) => level.side === 'short' && level.price > 0 && level.price > spot ? sum + usd(level) : sum, 0)
  const longBelow = (price: number) => params.levels.reduce((sum, level) => level.side === 'long' && level.price > 0 && level.price < price ? sum + usd(level) : sum, 0)
  const shortAbove = (price: number) => params.levels.reduce((sum, level) => level.side === 'short' && level.price > 0 && level.price > price ? sum + usd(level) : sum, 0)
  const pickNearest = (side: ChartProfileSide, target: number): number | null => {
    let best: number | null = null, distance = Infinity
    for (const level of params.levels) {
      if (level.side !== side || level.price <= 0 || !Number.isFinite(level.price)) continue
      if (side === 'long' && level.price >= spot) continue
      if (side === 'short' && level.price <= spot) continue
      const nextDistance = Math.abs(level.price - target)
      if (nextDistance < distance - 1e-9 || (Math.abs(nextDistance - distance) <= 1e-9 && best !== null && level.price < best)) { best = level.price; distance = nextDistance }
    }
    return best
  }
  const below = centre < spot
  const percent = Math.abs(centre - spot) / spot
  if (!Number.isFinite(percent) || percent <= 0) return null
  if (below) {
    if (longDomainUsd <= 0) return null
    const pairPrice = pickNearest('short', spot * (1 + percent))
    const pair = pairPrice === null ? null : { side: 'short' as const, price: pairPrice, signedPercent: percent, cumulativeUsd: Math.max(0, shortDomainUsd - shortAbove(pairPrice)) }
    return { read: { side: 'long', price: centre, signedPercent: -percent, cumulativeUsd: Math.max(0, longDomainUsd - longBelow(low)) }, pair }
  }
  if (shortDomainUsd <= 0) return null
  const mirror = spot * (1 - percent)
  const pairPrice = mirror > 0 ? pickNearest('long', mirror) : null
  const pair = pairPrice === null ? null : { side: 'long' as const, price: pairPrice, signedPercent: -percent, cumulativeUsd: Math.max(0, longDomainUsd - longBelow(pairPrice)) }
  return { read: { side: 'short', price: centre, signedPercent: percent, cumulativeUsd: Math.max(0, shortDomainUsd - shortAbove(high)) }, pair }
}

export function formatChartProfileUsd(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '$0'
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`
  return `$${Math.round(value)}`
}
export function formatChartProfilePercent(signedFraction: number): string {
  if (!Number.isFinite(signedFraction)) return '—'
  return `${signedFraction < 0 ? '−' : '+'}${(Math.abs(signedFraction) * 100).toFixed(1)} %`
}

type ChartProfileDrawTarget = Parameters<IPrimitivePaneRenderer['draw']>[0]
type ChartSeries = ISeriesApi<SeriesType, Time>

class ChartProfileRenderer implements IPrimitivePaneRenderer {
  private readonly getSeries: () => ChartSeries | null
  private readonly getContext: () => ChartProfileContext
  constructor(getSeries: () => ChartSeries | null, getContext: () => ChartProfileContext) { this.getSeries = getSeries; this.getContext = getContext }
  draw(target: ChartProfileDrawTarget): void {
    const series = this.getSeries(), context = this.getContext()
    if (!series || context.levels.length === 0) return
    target.useBitmapCoordinateSpace((scope) => {
      const { context: canvas, bitmapSize, mediaSize, horizontalPixelRatio, verticalPixelRatio } = scope
      const plotWidth = mediaSize.width, paneHeight = mediaSize.height
      if (!(plotWidth > 0) || !(paneHeight > 0)) return
      const topPrice = series.coordinateToPrice(0), bottomPrice = series.coordinateToPrice(paneHeight)
      if (topPrice === null || bottomPrice === null || !Number.isFinite(topPrice) || !Number.isFinite(bottomPrice) || topPrice === bottomPrice) return
      const high = Math.max(topPrice, bottomPrice), low = Math.min(topPrice, bottomPrice), span = high - low
      const profile = buildChartProfile({ levels: context.levels, topPrice: high, bottomPrice: low, paneHeight })
      if (profile.rows.length === 0) return
      const priceToY = (price: number) => ((high - price) / span) * paneHeight * verticalPixelRatio
      const anchor = bitmapSize.width, maxBarWidth = chartProfileMaxBarWidthPx(plotWidth) * horizontalPixelRatio
      canvas.save()
      canvas.beginPath(); canvas.rect(0, 0, bitmapSize.width, bitmapSize.height); canvas.clip()
      for (const row of profile.rows) {
        const top = Math.floor(row.row * profile.rowHeight * verticalPixelRatio)
        const bottom = Math.max(top + 1, Math.ceil((row.row + 1) * profile.rowHeight * verticalPixelRatio))
        const height = bottom - top
        const longWidth = Math.round(row.longFraction * maxBarWidth)
        const shortWidth = Math.round(row.shortFraction * maxBarWidth)
        const fill = (width: number, color: string, alpha: number) => {
          if (width <= 0) return
          canvas.globalAlpha = alpha; canvas.fillStyle = color; canvas.fillRect(anchor - width, top, width, height)
        }
        if (longWidth > 0 && shortWidth > 0) {
          if (longWidth >= shortWidth) { fill(longWidth, context.colors.long, PROFILE_BAR_OPACITY); fill(shortWidth, context.colors.short, PROFILE_BAR_OPACITY * PROFILE_MIXED_ROW_OPACITY) }
          else { fill(shortWidth, context.colors.short, PROFILE_BAR_OPACITY); fill(longWidth, context.colors.long, PROFILE_BAR_OPACITY * PROFILE_MIXED_ROW_OPACITY) }
        } else if (longWidth > 0) fill(longWidth, context.colors.long, PROFILE_BAR_OPACITY)
        else if (shortWidth > 0) fill(shortWidth, context.colors.short, PROFILE_BAR_OPACITY)
      }
      canvas.globalAlpha = 1
      const lastCandle = context.cumulative ? (series.data() as readonly { close?: unknown }[]).at(-1) : undefined
      const spot = typeof lastCandle?.close === 'number' && Number.isFinite(lastCandle.close) && lastCandle.close > 0 ? lastCandle.close : null
      const cumulative = spot === null ? null : buildChartProfileCumulative({ profile, levels: context.levels, spot, topPrice: high, bottomPrice: low })
      if (cumulative) {
        const width = plotWidth * PROFILE_CUMULATIVE_WIDTH_FRACTION * horizontalPixelRatio
        const strokeSide = (points: readonly ChartProfileCumulativePoint[], color: string) => {
          if (points.length === 0) return
          canvas.beginPath(); canvas.globalAlpha = PROFILE_CUMULATIVE_OPACITY; canvas.strokeStyle = color
          canvas.lineWidth = Math.max(1, Math.round(horizontalPixelRatio)); canvas.lineJoin = 'round'; canvas.lineCap = 'round'
          points.forEach((point, index) => { const x = anchor - point.fraction * width, y = priceToY(point.price); if (index === 0) canvas.moveTo(x, y); else canvas.lineTo(x, y) })
          canvas.stroke()
        }
        strokeSide(cumulative.long, context.colors.long)
        strokeSide(cumulative.short, context.colors.short)
        const hoverY = context.hoverY?.()
        if (typeof hoverY === 'number' && Number.isFinite(hoverY) && hoverY >= 0 && hoverY <= paneHeight) {
          const row = profile.rows.find((candidate) => hoverY >= candidate.row * profile.rowHeight && hoverY < (candidate.row + 1) * profile.rowHeight)
          if (row && spot !== null) {
            const readout = resolveChartProfileSymmetricReadout({ levels: context.levels, spot, readPriceLow: row.priceLow, readPriceHigh: row.priceHigh })
            if (readout) {
              const describe = (side: ChartProfileReadSide) => `${side.side.toUpperCase()} ${Math.round(side.price)} · ${formatChartProfilePercent(side.signedPercent)} · ${formatChartProfileUsd(side.cumulativeUsd)}`
              canvas.globalAlpha = 1; canvas.fillStyle = context.colors[readout.read.side]
              canvas.font = `${Math.max(10, Math.round(11 * verticalPixelRatio))}px sans-serif`; canvas.textBaseline = 'top'
              canvas.fillText(readout.pair ? `${describe(readout.read)} ↔ ${describe(readout.pair)}` : describe(readout.read), Math.round(8 * horizontalPixelRatio), Math.round(8 * verticalPixelRatio))
            }
          }
        }
      }
      canvas.restore()
    })
  }
}

class ChartProfilePrimitive {
  private series: ChartSeries | null = null
  private requestUpdate: (() => void) | null = null
  private readonly getContext: () => ChartProfileContext
  private readonly view: IPrimitivePaneView
  constructor(getContext: () => ChartProfileContext) {
    this.getContext = getContext
    this.view = { zOrder: () => 'top', renderer: () => new ChartProfileRenderer(() => this.series, this.getContext) }
  }
  paneViews(): readonly IPrimitivePaneView[] { return [this.view] }
  updateAllViews(): void {}
  attached(param: { series: ChartSeries; requestUpdate: () => void }): void { this.series = param.series; this.requestUpdate = param.requestUpdate }
  detached(): void { this.dispose() }
  update(): void { this.requestUpdate?.() }
  dispose(): void { this.series = null; this.requestUpdate = null }
}

export function attachChartProfilePrimitive(series: ChartSeries, getContext: () => ChartProfileContext): { update(): void; dispose(): void } {
  const primitive = new ChartProfilePrimitive(getContext)
  series.attachPrimitive(primitive as unknown as ISeriesPrimitive<Time>)
  return { update: () => primitive.update(), dispose: () => { series.detachPrimitive(primitive as unknown as ISeriesPrimitive<Time>); primitive.dispose() } }
}
