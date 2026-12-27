import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CandlestickData, CandlestickSeriesPartialOptions, ChartOptions, DeepPartial, IChartApi, ISeriesApi, Time } from 'lightweight-charts'
import { TIMEFRAMES, candleSeriesKey, type Candle, type DataSelection, type Tool, type ToolViewProps } from '../../contracts/index.ts'
import { moduleRegistry } from '../../app/modules.ts'
import type { IndicatorSubscription } from '../../engine/index.ts'
import { ChartControlProvider, ChartIndicatorsMenu, ChartMenu, ChartWalletControl, DrawingSurface, type LayerSourceSelect, type LayerSurfaceItem } from '../../ui/chart/ChartAnalysisUi'
import { ChartObjectSettingsDialog } from '../../ui/chart/ChartObjectSettingsDialog'
import { WalletPicker } from '../../ui/wallet-picker/index.ts'
import { CHART_ANALYSIS_MODULES } from '../chart/analysisModules.ts'
import { analysisMenuOptions, subscribeChartViewRedraw, type ChartLayerSeries } from '../chart/chartHost.ts'
import { LIQUIDATION_EVENT_MARKS_ID } from '../layers/liquidations/layers.ts'
import { LIQUIDATION_EVENT_MARKS_PARAMETERS, sanitizeLiquidationEventMarksSettings } from '../layers/liquidations/eventMarks.ts'
import { classifyIndicatorOutput, chartIndicatorRuntime, INDICATOR_STATUS_LABELS, INDICATOR_STATUS_MESSAGES, type IndicatorLayerStatus } from '../chart/indicatorRuntime.ts'
import {
  attachAnalysisLayer, chartAnalysisState, createChartAnalysisHost, installChartTestHarness, registerDrawingHost, registerPaneReader, removeAnalysisLayer, reorderAnalysisLayer,
  setActiveDrawingTool, setAnalysisLayerData, setAnalysisLayerEventMarks, setAnalysisLayerMarkers, setAnalysisLayerSeries, setAnalysisLayerSetting, setAnalysisLayerVisible, useChartAnalysis, type ChartAnalysisHost,
} from '../chart/analysisHost.ts'
import {
  CHART_LAYER_MODULES, chartLayerAnalysisColors, chartLayerDefinition, chartLayerRuntime, createChartLayerAttachment, DEFAULT_LIQUIDATIONS_SOURCE, DEFAULT_PRICE_LEVELS_SOURCE,
  isChartLayerModule, LAYER_STATUS_LABELS, liquidationSourceOptions, priceLevelsSourceOptions, timeframeIntervalMs,
  type ChartLayerSession, type ChartLayerSessionSnapshot,
} from '../chart/layerRuntime.ts'
import { attachChartDrawingRuntime, DRAWING_STATUS_LABELS, type ChartDrawingRuntime } from '../chart/drawingRuntime.ts'
import { drawingSettingControls } from '../drawings/settings.ts'
import {
  CANDLESTICK_CHART_ID, CANDLESTICK_CHART_SUPPORTED_DATA, EMPTY_SELECTION, applySelection, chartCandleSeriesOptions, chartColors, chartConnectorOptions, chartInstrumentOptions, chartLayerSources, chartSelectionFromConfig,
  chartPaneChrome, chartWidgetSignature, createChartInstanceStore, createIndicatorLayer, menuAvailability, persistableSelectionPatch, restorableChartLayerSources, restoreChartLayers, selectionRequest, serializeChartLayers, toChartCandles,
  type ChartAppearanceOverrides, type ChartColors, type ChartLayerSourceConfig, type ChartLayerSourceSet, type SelectionField,
} from './chartModel.ts'
import { CHART_VIEWPORT_DEFAULT_PRESENTATION, CHART_VIEWPORT_VERSION, chartViewportFromSettings, chartViewportSelectionKey, chartViewportSettingsPatch, sanitizeChartAutoScale, sanitizeChartLogicalRange, sanitizeChartPriceRange, sanitizeChartRightOffset, sanitizeChartScaleMargins, sanitizeChartTimeRange, type ChartViewport, type ChartViewportRange } from './chartViewport.ts'
import { PRICE_LABEL_INTEGER_FORMAT } from './priceLabelFormat.ts'
import { useWidgetRuntime } from '../../container/widgetRuntime.ts'
import { useResolvedAppearance } from '../../ui/appearance/appearanceController.ts'

type LightweightChartsModule = typeof import('lightweight-charts')
type ChartStatus = 'empty' | 'loading' | 'live' | 'error'

/** One shared multi-connector candle-series engine from the chart indicator runtime, backed by the lazy-CCXT Binance and Hyperliquid connectors. */
const candlesEngine = chartIndicatorRuntime.candles

const STATUS_LABELS: Record<ChartStatus, string> = { empty: 'Empty', loading: 'Loading', live: 'Live', error: 'Error' }
const STATUS_DOTS: Record<ChartStatus, string> = { empty: 'bg-muted-foreground', loading: 'bg-chart-2', live: 'bg-up', error: 'bg-down' }

export const OLDER_HISTORY_THRESHOLD_BARS = 50
export const OLDER_HISTORY_PAGE_SIZE = 200
export const CHART_VIEWPORT_PERSIST_DEBOUNCE_MS = 250

/** Left-scroll threshold: request older history once the viewport is within 50 bars of the loaded left edge. */
export function shouldLoadOlderCandles(range: ChartViewportRange | null, candleCount: number): boolean {
  return range !== null && candleCount > 0 && Number.isFinite(range.from) && Number.isFinite(range.to) && range.from <= OLDER_HISTORY_THRESHOLD_BARS
}
/** Shifts a visible logical range right by the number of bars prepended so the same bars stay visible. */
export function shiftLogicalRangeForPrepend(range: ChartViewportRange, prependedCount: number): ChartViewportRange {
  return prependedCount > 0 ? { from: range.from + prependedCount, to: range.to + prependedCount } : range
}
/** Counts bars strictly older than the previous oldest candle (the prepended prefix of a merged engine series). */
export function prependedCandleCount(candles: readonly Candle[], previousOldestOpenTime: number): number {
  const index = candles.findIndex((candle) => candle.openTime === previousOldestOpenTime)
  return index > 0 ? index : 0
}
export interface ChartViewportCaptureInput {
  readonly logicalRange: unknown
  readonly timeRange: unknown
  readonly autoScale: unknown
  readonly priceRange: unknown
  readonly scaleMargins: unknown
  readonly rightOffset: unknown
  readonly candles: readonly Candle[]
}
/** Captures the current chart viewport as a versioned, sanitized selection-scoped payload. */
export function captureChartViewport(input: ChartViewportCaptureInput): ChartViewport | null {
  const visibleLogicalRange = sanitizeChartLogicalRange(input.logicalRange)
  const visibleTimeRange = sanitizeChartTimeRange(input.timeRange)
  const autoScale = sanitizeChartAutoScale(input.autoScale)
  const scaleMargins = sanitizeChartScaleMargins(input.scaleMargins)
  const rightOffset = sanitizeChartRightOffset(input.rightOffset)
  if (!visibleLogicalRange || !visibleTimeRange || autoScale === null || !scaleMargins || rightOffset === null) return null
  const priceRange = autoScale ? null : sanitizeChartPriceRange(input.priceRange)
  if (!autoScale && !priceRange) return null
  const anchorIndex = input.candles.findIndex((candle) => Math.floor(candle.openTime / 1000) >= visibleTimeRange.from)
  const anchor = anchorIndex >= 0 ? visibleLogicalRange.from - anchorIndex : undefined
  return {
    version: CHART_VIEWPORT_VERSION, visibleLogicalRange, visibleTimeRange, ...(anchor === undefined ? {} : { logicalFromOffsetFromTimeAnchor: anchor }),
    autoScale, priceRange, scaleMargins, rightOffset,
  }
}
/** Restores a saved viewport only when loaded candles cover its time range; otherwise null triggers fitContent fallback. */
export function resolveChartViewportRestoreRange(viewport: ChartViewport, candles: readonly Candle[]): ChartViewportRange | null {
  if (candles.length === 0) return null
  const oldest = Math.floor(candles[0].openTime / 1000), newest = Math.floor(candles[candles.length - 1].openTime / 1000)
  if (oldest > viewport.visibleTimeRange.from || newest < viewport.visibleTimeRange.to) return null
  const width = viewport.visibleLogicalRange.to - viewport.visibleLogicalRange.from
  if (!Number.isFinite(width) || width <= 0) return null
  const anchorOffset = viewport.logicalFromOffsetFromTimeAnchor
  if (anchorOffset === undefined) return sanitizeChartLogicalRange(viewport.visibleLogicalRange)
  const anchorIndex = candles.findIndex((candle) => Math.floor(candle.openTime / 1000) >= viewport.visibleTimeRange.from)
  if (anchorIndex < 0) return null
  const from = anchorIndex + anchorOffset, to = from + width
  return Number.isFinite(from) && Number.isFinite(to) && from < to ? { from, to } : null
}

// Per-logical-mount chart widget state shared by the Tool Header menus and Body; released on last unmount.
const chartStore = createChartInstanceStore(moduleRegistry)
interface ChartObjectViewState { readonly indicatorStates: Readonly<Record<string, { readonly status: IndicatorLayerStatus; readonly message: string }>>; readonly layerView: ChartLayerSessionSnapshot | null }
const EMPTY_CHART_OBJECT_VIEW: ChartObjectViewState = { indicatorStates: {}, layerView: null }
const chartObjectViews = new Map<string, { state: ChartObjectViewState; listeners: Set<() => void> }>()
const chartLayerSessions = new Map<string, ChartLayerSession>()
function updateChartObjectView(instanceId: string, patch: Partial<ChartObjectViewState>) {
  const entry = chartObjectViews.get(instanceId) ?? { state: EMPTY_CHART_OBJECT_VIEW, listeners: new Set<() => void>() }
  const next = { ...entry.state, ...patch }
  if (next.indicatorStates === entry.state.indicatorStates && next.layerView === entry.state.layerView) return
  chartObjectViews.set(instanceId, { state: next, listeners: entry.listeners })
  for (const listener of [...entry.listeners]) listener()
}
function subscribeChartObjectView(instanceId: string, listener: () => void) {
  const entry = chartObjectViews.get(instanceId) ?? { state: EMPTY_CHART_OBJECT_VIEW, listeners: new Set<() => void>() }
  chartObjectViews.set(instanceId, entry)
  entry.listeners.add(listener)
  return () => { entry.listeners.delete(listener) }
}
function useChartObjectView(instanceId: string): ChartObjectViewState {
  const subscribe = useCallback((listener: () => void) => subscribeChartObjectView(instanceId, listener), [instanceId])
  return useSyncExternalStore(subscribe, () => chartObjectViews.get(instanceId)?.state ?? EMPTY_CHART_OBJECT_VIEW, () => EMPTY_CHART_OBJECT_VIEW)
}
const selectionListeners = new Map<string, Set<() => void>>()
const restoreOptions = { registry: moduleRegistry, indicators: CHART_ANALYSIS_MODULES.indicators, layerModules: CHART_LAYER_MODULES, createLayerAttachment: createChartLayerAttachment }
const notifySelection = (instanceId: string) => { for (const listener of selectionListeners.get(instanceId) ?? []) listener() }
const subscribeSelection = (instanceId: string, listener: () => void) => {
  const listeners = selectionListeners.get(instanceId) ?? new Set<() => void>()
  listeners.add(listener)
  selectionListeners.set(instanceId, listeners)
  return () => { listeners.delete(listener); if (listeners.size === 0) selectionListeners.delete(instanceId) }
}
function useChartSelection(instanceId: string) {
  const runtime = useWidgetRuntime()
  const widgetRef = useRef(runtime.widget)
  widgetRef.current = runtime.widget
  chartStore.ensure(instanceId, runtime.widget)
  useEffect(() => {
    const state = chartStore.acquire(instanceId, widgetRef.current)
    return () => chartStore.release(instanceId, state)
  }, [instanceId])
  const subscribe = useCallback((listener: () => void) => subscribeSelection(instanceId, listener), [instanceId])
  const selection = useSyncExternalStore(subscribe, () => chartStore.get(instanceId)?.selection ?? EMPTY_SELECTION, () => EMPTY_SELECTION)
  const update = useCallback((field: SelectionField, value: string) => {
    const state = chartStore.get(instanceId)
    const next = applySelection(state?.selection ?? chartSelectionFromConfig(runtime.widget, moduleRegistry), field, value)
    if (state) state.selection = next
    notifySelection(instanceId)
    const patch = persistableSelectionPatch(next)
    if (patch) runtime.update(patch)
  }, [instanceId, runtime])
  return [selection, update] as const
}
function applyLayerSources(session: ChartLayerSession | null, sources: ChartLayerSourceSet): void {
  if (!session) return
  if (sources.liquidations) session.setLiquidationsSource(sources.liquidations)
  if (sources.priceLevels) session.setPriceLevelsSource(sources.priceLevels)
}
const stopDrag = (event: { stopPropagation(): void }): void => event.stopPropagation()
type LayerFamily = 'liquidations' | 'price-levels'
type LayerSettings = Readonly<Record<string, string | number | boolean>>
const isLiquidationEventMarks = (moduleId: string): boolean => moduleId === LIQUIDATION_EVENT_MARKS_ID
const eventMarksSettingsFromLayers = (layers: readonly ChartLayerSeries[]): LayerSettings | undefined => layers.find((layer) => isLiquidationEventMarks(layer.attachment.moduleId))?.attachment.settings
const sanitizeEventMarksLayerSettings = (settings: LayerSettings): LayerSettings => ({ ...settings, ...sanitizeLiquidationEventMarksSettings(settings) })
function layerSourceForFamily(layers: readonly ChartLayerSeries[], family: LayerFamily): ChartLayerSourceConfig {
  const existing = layers.find((layer) => chartLayerDefinition(layer.attachment.moduleId)?.family === family && layer.attachment.source)
  if (existing?.attachment.source) return existing.attachment.source as unknown as ChartLayerSourceConfig
  const defaults = family === 'liquidations' ? DEFAULT_LIQUIDATIONS_SOURCE : DEFAULT_PRICE_LEVELS_SOURCE
  return { connectorId: defaults.connectorId, dataType: family === 'liquidations' ? 'liquidations' : 'priceLevels', instrument: defaults.instrument }
}

/** Tool Header menus: one 0xDeck single-row 24px header — fixed-width Exchange/Symbol/Timeframe/Indicators/Tools selects with full labels, 0xDeck Indicators menu for active indicator/layer controls and settings, and the wallet popover when position markers are attached. */
export function CandlestickChartHeader({ instanceId }: ToolViewProps) {
  const [selection, update] = useChartSelection(instanceId)
  const runtime = useWidgetRuntime()
  const analysis = useChartAnalysis(instanceId)
  const { indicatorStates, layerView } = useChartObjectView(instanceId)
  const [settingsLayerId, setSettingsLayerId] = useState<string | null>(null)
  const indicatorsTriggerId = `chart-indicators-trigger-${instanceId}`
  const enabled = menuAvailability(selection)
  const connectors = chartConnectorOptions(moduleRegistry)
  const instruments = chartInstrumentOptions(moduleRegistry, selection.connectorId)
  const metadata = moduleRegistry.list()
  const indicatorOptions = analysisMenuOptions('indicator', metadata, CHART_ANALYSIS_MODULES, enabled.indicators)
  const toolOptions = analysisMenuOptions('drawing-tool', metadata, CHART_ANALYSIS_MODULES, enabled.tools)
  const layerOptions = analysisMenuOptions('layer', metadata, CHART_ANALYSIS_MODULES, enabled.indicators).map((option) =>
    analysis.layers.some((layer) => layer.attachment.moduleId === option.id) ? { ...option, disabled: true, reason: 'Layer is already attached.' } : option)
  const studyOptions = [...indicatorOptions, ...layerOptions.map((option) => ({ ...option, group: 'Layers' }))]
  const indicatorIds = new Set(CHART_ANALYSIS_MODULES.indicators.map((indicator) => indicator.identity.id))
  const positionMarkersAttached = analysis.layers.some((layer) => chartLayerDefinition(layer.attachment.moduleId)?.family === 'position-markers')
  const selectionOptions = (options: readonly { readonly value: string; readonly label: string; readonly disabled?: boolean; readonly reason?: string }[]) =>
    options.map((option) => ({ id: option.value, label: option.label, disabled: option.disabled, reason: option.reason }))
  const persistLayers = () => runtime.update({ settings: { layers: serializeChartLayers(chartAnalysisState(instanceId).layers) } })
  const addIndicator = (moduleId: string) => {
    const indicator = CHART_ANALYSIS_MODULES.indicators.find((candidate) => candidate.identity.id === moduleId)
    if (!indicator) return
    attachAnalysisLayer(instanceId, createIndicatorLayer(analysis.layers, indicator))
    persistLayers()
  }
  const addLayer = (moduleId: string) => {
    const created = createChartLayerAttachment(analysis.layers, moduleId), family = chartLayerDefinition(moduleId)?.family
    if (!created) return
    const layer = family === 'liquidations' || family === 'price-levels'
      ? { ...created, attachment: { ...created.attachment, source: layerSourceForFamily(analysis.layers, family) as unknown as DataSelection } }
      : created
    attachAnalysisLayer(instanceId, layer)
    if (isLiquidationEventMarks(moduleId)) chartLayerSessions.get(instanceId)?.setEventMarksSettings(layer.attachment.settings)
    persistLayers()
  }
  const updateLayerSource = (family: LayerFamily, source: { readonly connectorId: string; readonly instrument: string }) => {
    const dataType = family === 'liquidations' ? 'liquidations' : 'priceLevels'
    for (const layer of chartAnalysisState(instanceId).layers) if (chartLayerDefinition(layer.attachment.moduleId)?.family === family) {
      attachAnalysisLayer(instanceId, { ...layer, attachment: { ...layer.attachment, source: { ...source, dataType } as unknown as DataSelection } })
    }
    persistLayers()
  }
  const liquidationOptions = liquidationSourceOptions(metadata, selection.instrument || DEFAULT_LIQUIDATIONS_SOURCE.instrument)
  const priceLevelsOptions = priceLevelsSourceOptions(metadata)
  const currentLiquidationSource = layerView?.sources.liquidations ?? DEFAULT_LIQUIDATIONS_SOURCE
  const currentPriceLevelsSource = layerView?.sources['price-levels'] ?? DEFAULT_PRICE_LEVELS_SOURCE
  const layerItems = analysis.layers.map((layer): LayerSurfaceItem => {
    const definition = chartLayerDefinition(layer.attachment.moduleId), indicator = CHART_ANALYSIS_MODULES.indicators.find((candidate) => candidate.identity.id === layer.attachment.moduleId), view = indicatorStates[layer.attachment.id]
    if (definition) {
      const layerStatus = layerView?.statuses[layer.attachment.id], status = layerStatus?.status ?? 'idle'
      let sourceSelect: LayerSourceSelect | undefined
      if (definition.family === 'liquidations') {
        sourceSelect = {
          label: `${definition.identity.displayName} source`, value: currentLiquidationSource.connectorId,
          options: liquidationOptions.map((option) => ({ value: option.connectorId, label: option.label })),
          onChange: (value: string) => { const option = liquidationOptions.find((candidate) => candidate.connectorId === value); if (option) { const source = { connectorId: option.connectorId, instrument: option.instrument }; chartLayerSessions.get(instanceId)?.setLiquidationsSource(source); updateLayerSource('liquidations', source) } },
        }
      } else if (definition.family === 'price-levels') {
        sourceSelect = {
          label: `${definition.identity.displayName} source`, value: currentPriceLevelsSource.connectorId,
          options: priceLevelsOptions.map((option) => ({ value: option.connectorId, label: option.label })),
          onChange: (value: string) => { const option = priceLevelsOptions.find((candidate) => candidate.connectorId === value); if (option) { const source = { connectorId: option.connectorId, instrument: option.instrument }; chartLayerSessions.get(instanceId)?.setPriceLevelsSource(source); updateLayerSource('price-levels', source) } },
        }
      }
      const eventMarks = isLiquidationEventMarks(definition.moduleId)
      return {
        id: layer.attachment.id, kind: 'layer', label: definition.identity.displayName, placement: layer.attachment.placement, visible: layer.attachment.visible, paneOrder: layer.attachment.paneOrder,
        seriesCount: layer.series.length + (layer.markers?.length ?? 0) + (layer.eventMarks?.marks.length ?? 0), status, statusLabel: layerStatus?.statusLabel ?? LAYER_STATUS_LABELS[status],
        statusMessage: layerStatus?.message, statusDetail: layerStatus?.detail, source: layerStatus?.source, sourceSelect,
        ...(eventMarks ? { parameters: LIQUIDATION_EVENT_MARKS_PARAMETERS, settings: sanitizeEventMarksLayerSettings(layer.attachment.settings) } : { settings: layer.attachment.settings }),
      }
    }
    return { id: layer.attachment.id, kind: 'indicator', label: layer.descriptors[0]?.label ?? layer.attachment.moduleId, placement: layer.attachment.placement, visible: layer.attachment.visible, paneOrder: layer.attachment.paneOrder, seriesCount: layer.series.length, status: view?.status, statusLabel: view ? INDICATOR_STATUS_LABELS[view.status] : undefined, statusMessage: view?.message, parameters: indicator?.parameters, settings: layer.attachment.settings }
  })
  const settingsItem = settingsLayerId ? layerItems.find((item) => item.id === settingsLayerId) : undefined
  const toggleLayer = (id: string, visible: boolean) => { setAnalysisLayerVisible(instanceId, id, visible); persistLayers() }
  const moveLayer = (id: string, direction: 'up' | 'down') => { reorderAnalysisLayer(instanceId, id, direction); persistLayers() }
  const settingLayer = (id: string, key: string, value: string | number | boolean) => {
    const target = chartAnalysisState(instanceId).layers.find((layer) => layer.attachment.id === id)
    if (target && isLiquidationEventMarks(target.attachment.moduleId)) {
      const settings = sanitizeEventMarksLayerSettings({ ...target.attachment.settings, [key]: value })
      attachAnalysisLayer(instanceId, { ...target, attachment: { ...target.attachment, settings } })
      chartLayerSessions.get(instanceId)?.setEventMarksSettings(settings)
    } else setAnalysisLayerSetting(instanceId, id, key, value)
    persistLayers()
  }
  const removeLayer = (id: string) => {
    removeAnalysisLayer(instanceId, id)
    persistLayers()
    if (settingsLayerId === id) {
      setSettingsLayerId(null)
      requestAnimationFrame(() => document.getElementById(indicatorsTriggerId)?.focus())
    }
  }
  return (
    <>
      <ChartControlProvider>
        <div data-chart-controls="" className="flex min-w-0 shrink items-center gap-1 overflow-x-auto" onMouseDown={stopDrag} onTouchStart={stopDrag} onPointerDown={stopDrag}>
          <ChartMenu name="exchange" label="Exchange" value={selection.connectorId} options={selectionOptions(connectors)} disabled={!enabled.exchange} className="w-[6.75rem]" onChange={(id) => update('connectorId', id)} />
          <ChartMenu name="symbol" label="Symbol" value={selection.instrument} options={selectionOptions(instruments)} disabled={!enabled.symbol} disabledReason="Select Exchange first." className="w-[5.25rem]" onChange={(id) => update('instrument', id)} />
          <ChartMenu name="timeframe" label="Timeframe" value={selection.timeframe} options={TIMEFRAMES.map((timeframe) => ({ id: timeframe, label: timeframe }))} disabled={!enabled.timeframe} disabledReason="Select Symbol first." className="w-[4.25rem]" onChange={(id) => update('timeframe', id)} />
          <ChartIndicatorsMenu name="indicators" triggerId={indicatorsTriggerId} label="Indicators" placeholder="Indicators" items={layerItems} options={studyOptions} disabled={!enabled.indicators} disabledReason="Select Exchange, Symbol and Timeframe first." className="w-[5.5rem]" contentClassName="max-h-64 min-w-[16rem]" onAdd={(id) => (indicatorIds.has(id) ? addIndicator(id) : addLayer(id))} onToggle={toggleLayer} onOpenSettings={setSettingsLayerId} />
          <ChartMenu name="tools" label="Tools" value={analysis.activeDrawingToolId} options={toolOptions} disabled={!enabled.tools} disabledReason="Select Exchange, Symbol and Timeframe first." className="w-[4.25rem]" contentClassName="max-h-none min-w-[18rem]" onChange={(id) => setActiveDrawingTool(instanceId, id)} />
          {positionMarkersAttached && (
            <ChartWalletControl label="Tracked wallet">
              <WalletPicker onChange={(walletSelection) => chartLayerRuntime.setWallet(walletSelection)} />
            </ChartWalletControl>
          )}
        </div>
      </ChartControlProvider>
      <span data-widget-drag-area="" aria-hidden="true" className="min-w-6 flex-1 self-stretch cursor-grab rounded-sm active:cursor-grabbing" />
      <ChartObjectSettingsDialog item={settingsItem} open={settingsItem !== undefined} onOpenChange={(open) => { if (!open) setSettingsLayerId(null) }} returnFocusId={indicatorsTriggerId} onToggle={toggleLayer} onMove={moveLayer} onRemove={removeLayer} onSetting={settingLayer} />
    </>
  )
}

function readChartColors(overrides: ChartAppearanceOverrides = {}): ChartColors {
  const style = getComputedStyle(document.documentElement)
  const token = (name: string) => style.getPropertyValue(name)
  return chartColors({
    background: token('--chart-background'), foreground: token('--foreground'), mutedForeground: token('--muted-foreground'), up: token('--up'), down: token('--down'),
    long: token('--long'), short: token('--short'), series: [1, 2, 3, 4, 5].map((index) => token(`--chart-${index}`)), overrides,
  })
}

/** 0xDeck chart chrome: theme background, 50 % muted axis ink, dashed 50 % crosshair, background-resting pane separators, native interactions. */
function chromeOptions(lwc: LightweightChartsModule, colors: ChartColors): DeepPartial<ChartOptions> {
  const line = { color: colors.crosshair, width: 1 as const, style: lwc.LineStyle.LargeDashed, visible: true, labelVisible: true }, panes = chartPaneChrome(colors)
  return {
    autoSize: true,
    layout: {
      background: { type: lwc.ColorType.Solid, color: colors.background }, textColor: colors.labelText, attributionLogo: false,
      panes: { enableResize: true, separatorColor: panes.separatorColor, separatorHoverColor: panes.separatorHoverColor },
    },
    grid: { vertLines: { visible: false }, horzLines: { visible: false } },
    rightPriceScale: { textColor: colors.labelText, borderVisible: false }, timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
    crosshair: { mode: lwc.CrosshairMode.Normal, vertLine: line, horzLine: line },
    handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
    handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: { time: true, price: true }, axisDoubleClickReset: { time: true, price: true } },
  }
}

function candleOptions(colors: ChartColors): CandlestickSeriesPartialOptions {
  return {
    ...chartCandleSeriesOptions(colors),
    priceFormat: PRICE_LABEL_INTEGER_FORMAT as unknown as CandlestickSeriesPartialOptions['priceFormat'],
  }
}
/** Locates the price pane plot cell (excludes price/time scales) from the native pane element. */
function panePlotElement(series: ISeriesApi<'Candlestick'>): HTMLElement | null {
  const row = series.getPane().getHTMLElement()
  if (!row) return null
  for (const child of Array.from(row.children)) if (child instanceof HTMLElement && child.style.position === 'relative') return child
  return row
}

/** Tool Body: loads Lightweight Charts on chart open and renders the shared candle series. */
export function CandlestickChartBody({ instanceId }: ToolViewProps) {
  const [selection] = useChartSelection(instanceId)
  const runtime = useWidgetRuntime()
  const request = selectionRequest(selection)
  const requestKey = request ? candleSeriesKey(request) : ''
  const analysis = useChartAnalysis(instanceId)
  const indicatorLayerKey = JSON.stringify(analysis.layers.map((layer) => [layer.attachment.id, layer.attachment.moduleId, Object.keys(layer.attachment.settings).sort().map((key) => [key, layer.attachment.settings[key]])]))
  const chartLayerAttachments = analysis.layers.filter((layer) => isChartLayerModule(layer.attachment.moduleId))
  const chartLayerKey = JSON.stringify(chartLayerAttachments.map((layer) => [layer.attachment.id, layer.attachment.moduleId, layer.attachment.visible]))
  const hostRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const drawingRuntimeRef = useRef<ChartDrawingRuntime | null>(null)
  const indicatorSubscriptionsRef = useRef(new Map<string, { key: string; token: object; subscription?: IndicatorSubscription }>())
  const layerSessionRef = useRef<ChartLayerSession | null>(null)
  const pendingLayerOrderRef = useRef<readonly ChartLayerSeries[] | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const analysisHostRef = useRef<ChartAnalysisHost | null>(null)
  const candlesRef = useRef<readonly Candle[]>([])
  const fittedKeyRef = useRef('')
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<ChartStatus>('empty')
  const [message, setMessage] = useState('')
  const [indicatorStates, setIndicatorStates] = useState<Readonly<Record<string, { readonly status: IndicatorLayerStatus; readonly message: string }>>>({})
  const appearance = useResolvedAppearance({ toolId: CANDLESTICK_CHART_ID, widgetId: instanceId })
  const appearanceRef = useRef(appearance)
  const applyAppearanceRef = useRef<(() => void) | null>(null)
  const runtimeRef = useRef(runtime)
  const viewportContextRef = useRef({ selection, requestKey })
  const applyingViewportRef = useRef(false)
  const loadedRequestKeyRef = useRef('')
  const lastPersistedViewportRef = useRef('')
  appearanceRef.current = appearance
  runtimeRef.current = runtime
  viewportContextRef.current = { selection, requestKey }

  useEffect(() => {
    const session = chartLayerRuntime.createSession()
    layerSessionRef.current = session
    chartLayerSessions.set(instanceId, session)
    const restoredSessionLayers = restoreChartLayers(runtime.widget?.settings.layers, restoreOptions)
    applyLayerSources(session, restorableChartLayerSources(runtime.widget?.settings.layers, restoreOptions))
    session.setEventMarksSettings(eventMarksSettingsFromLayers(restoredSessionLayers))
    const applySnapshot = (snapshot: ChartLayerSessionSnapshot) => {
      for (const [id, frame] of Object.entries(snapshot.frames)) {
        if (frame.markers !== undefined) setAnalysisLayerMarkers(instanceId, id, frame.markers)
        if (frame.eventMarks !== undefined) setAnalysisLayerEventMarks(instanceId, id, frame.eventMarks)
        setAnalysisLayerData(instanceId, id, frame.descriptors, frame.series)
      }
      updateChartObjectView(instanceId, { layerView: snapshot })
    }
    const unsubscribe = session.subscribe(applySnapshot)
    applySnapshot(session.snapshot())
    return () => {
      unsubscribe()
      session.dispose()
      if (layerSessionRef.current === session) layerSessionRef.current = null
      if (chartLayerSessions.get(instanceId) === session) chartLayerSessions.delete(instanceId)
    }
  }, [instanceId])
  useEffect(() => { updateChartObjectView(instanceId, { indicatorStates }) }, [instanceId, indicatorStates])
  useEffect(() => () => { chartObjectViews.delete(instanceId) }, [instanceId])

  const configSignature = chartWidgetSignature(runtime.widget)
  useEffect(() => {
    const state = chartStore.get(instanceId)
    if (!state) return
    const change = chartStore.reconcile(instanceId, runtime.widget, serializeChartLayers(chartAnalysisState(instanceId).layers))
    if (change.selectionChanged) notifySelection(instanceId)
    if (state.hydrated && !change.rehydrateLayers) return
    const restored = restoreChartLayers(runtime.widget?.settings.layers, restoreOptions)
    for (const existing of [...chartAnalysisState(instanceId).layers]) removeAnalysisLayer(instanceId, existing.attachment.id)
    let paneOrder = 0
    const staged = restored.map((layer) => {
      const normalized = isLiquidationEventMarks(layer.attachment.moduleId)
        ? { ...layer, attachment: { ...layer.attachment, settings: sanitizeEventMarksLayerSettings(layer.attachment.settings) } }
        : layer
      return normalized.attachment.placement === 'pane' && normalized.attachment.visible
        ? { ...normalized, attachment: { ...normalized.attachment, paneOrder: ++paneOrder } } : normalized
    })
    pendingLayerOrderRef.current = restored.some((layer, index) => layer.attachment.paneOrder !== staged[index].attachment.paneOrder) ? restored : null
    for (const layer of staged) attachAnalysisLayer(instanceId, layer)
    applyLayerSources(layerSessionRef.current, chartLayerSources(restored))
    layerSessionRef.current?.setEventMarksSettings(eventMarksSettingsFromLayers(staged))
    state.hydrated = true
  }, [configSignature, instanceId])

  useEffect(() => {
    const restoredOrder = pendingLayerOrderRef.current
    if (!ready || !restoredOrder) return
    let cancelled = false, second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        if (cancelled || pendingLayerOrderRef.current !== restoredOrder) return
        pendingLayerOrderRef.current = null
        for (const layer of restoredOrder) {
          const existing = chartAnalysisState(instanceId).layers.find((candidate) => candidate.attachment.id === layer.attachment.id)
          if (existing) attachAnalysisLayer(instanceId, { ...existing, attachment: { ...existing.attachment, paneOrder: layer.attachment.paneOrder } })
        }
      })
    })
    return () => { cancelled = true; cancelAnimationFrame(first); if (second !== 0) cancelAnimationFrame(second) }
  }, [configSignature, ready, instanceId])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    installChartTestHarness()
    let disposed = false
    let observer: MutationObserver | null = null
    let detachViewportCapture: (() => void) | null = null
    let analysisHost: ChartAnalysisHost | null = null, unregisterPanes: (() => void) | null = null, unregisterDrawing: (() => void) | null = null
    const publish = (colors: ChartColors) => {
      const panes = chartPaneChrome(colors)
      Object.assign((host as HTMLElement).dataset, { chartBackground: colors.background, chartUp: colors.up, chartDown: colors.down, chartLong: colors.long, chartShort: colors.short, chartLabel: colors.labelText, chartCrosshair: colors.crosshair, chartSeries: colors.series.join('|'), chartLineWidth: String(colors.lineWidth), chartPaneSeparator: panes.separatorColor, chartPaneSeparatorHover: panes.separatorHoverColor })
    }
    const applyTheme = (chart: IChartApi, series: ISeriesApi<'Candlestick'>, mod: LightweightChartsModule) => {
      const colors = readChartColors(appearanceRef.current)
      publish(colors)
      chart.applyOptions(chromeOptions(mod, colors))
      series.applyOptions(candleOptions(colors))
      analysisHostRef.current?.applyColors(chartLayerAnalysisColors(colors))
      drawingRuntimeRef.current?.setColors(colors)
      layerSessionRef.current?.setColors({ long: colors.long, short: colors.short })
    }
    void import('lightweight-charts').then((mod) => {
      if (disposed) return
      const colors = readChartColors(appearanceRef.current)
      publish(colors)
      const chart = mod.createChart(host, { ...chromeOptions(mod, colors), width: Math.max(1, host.clientWidth), height: Math.max(1, host.clientHeight) })
      const series = chart.addSeries(mod.CandlestickSeries, candleOptions(colors))
      chartRef.current = chart
      seriesRef.current = series
      analysisHost = createChartAnalysisHost({ chart, priceSeries: series, lwc: mod })
      analysisHost.applyColors(chartLayerAnalysisColors(colors))
      analysisHost.applyLayers(chartAnalysisState(instanceId).layers)
      layerSessionRef.current?.setColors({ long: colors.long, short: colors.short })
      analysisHostRef.current = analysisHost
      applyAppearanceRef.current = () => applyTheme(chart, series, mod)
      let viewportTimer: ReturnType<typeof setTimeout> | null = null
      const scaleKey = () => `${series.coordinateToPrice(0) ?? ''}|${series.coordinateToPrice(1) ?? ''}`
      let previousScaleKey = scaleKey()
      const persistViewport = () => {
        if (disposed || applyingViewportRef.current) return
        const currentChart = chartRef.current, currentSeries = seriesRef.current, context = viewportContextRef.current
        if (!currentChart || !currentSeries || !context.requestKey || loadedRequestKeyRef.current !== context.requestKey) return
        const selectionKey = chartViewportSelectionKey(context.selection)
        if (selectionKey === null) return
        const priceOptions = currentSeries.priceScale().options()
        const viewport = captureChartViewport({
          logicalRange: currentChart.timeScale().getVisibleLogicalRange(), timeRange: currentChart.timeScale().getVisibleRange(),
          autoScale: priceOptions.autoScale, priceRange: currentSeries.priceScale().getVisibleRange(), scaleMargins: priceOptions.scaleMargins,
          rightOffset: currentChart.timeScale().options().rightOffset, candles: candlesRef.current,
        })
        if (!viewport) return
        const signature = `${selectionKey}|${JSON.stringify(viewport)}`
        if (signature === lastPersistedViewportRef.current) return
        const patch = chartViewportSettingsPatch(runtimeRef.current.widget?.settings, {
          connectorId: context.selection.connectorId, instrument: context.selection.instrument, timeframe: context.selection.timeframe,
        }, viewport)
        if (!patch) return
        lastPersistedViewportRef.current = signature
        runtimeRef.current.update({ settings: patch })
      }
      const scheduleViewportCapture = () => {
        if (disposed || applyingViewportRef.current) return
        if (viewportTimer !== null) clearTimeout(viewportTimer)
        viewportTimer = setTimeout(() => { viewportTimer = null; persistViewport() }, CHART_VIEWPORT_PERSIST_DEBOUNCE_MS)
      }
      const priceScalePrimitive = {
        updateAllViews: () => {
          if (disposed) return
          const nextScaleKey = scaleKey()
          if (nextScaleKey === previousScaleKey) return
          previousScaleKey = nextScaleKey
          scheduleViewportCapture()
        },
      }
      chart.timeScale().subscribeVisibleLogicalRangeChange(scheduleViewportCapture)
      series.attachPrimitive(priceScalePrimitive)
      detachViewportCapture = () => {
        chart.timeScale().unsubscribeVisibleLogicalRangeChange(scheduleViewportCapture)
        series.detachPrimitive(priceScalePrimitive)
        if (viewportTimer !== null) { clearTimeout(viewportTimer); viewportTimer = null }
      }
      unregisterPanes = registerPaneReader(instanceId, () => analysisHost?.panes() ?? [])
      unregisterDrawing = registerDrawingHost(instanceId, analysisHost.drawing)
      const overlay = overlayRef.current
      if (overlay) {
        drawingRuntimeRef.current = attachChartDrawingRuntime({
          instanceId, host: analysisHost.drawing, hostElement: host, overlay,
          getPaneElement: () => panePlotElement(series),
          subscribeView: (listener) => subscribeChartViewRedraw({ timeScale: chart.timeScale(), series }, listener),
          colors, candles: candlesRef.current,
        })
      }
      setReady(true)
      observer = new MutationObserver(() => applyTheme(chart, series, mod))
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); if (document.readyState !== 'complete') window.addEventListener('load', () => { if (!disposed) applyTheme(chart, series, mod) }, { once: true })
    }, () => {
      if (disposed) return
      setStatus('error')
      setMessage('Chart library failed to load.')
    })
    return () => {
      disposed = true
      observer?.disconnect()
      detachViewportCapture?.()
      detachViewportCapture = null
      drawingRuntimeRef.current?.dispose()
      drawingRuntimeRef.current = null
      unregisterPanes?.()
      unregisterDrawing?.()
      applyAppearanceRef.current = null
      analysisHost?.dispose()
      analysisHostRef.current = null
      chartRef.current?.remove()
      chartRef.current = null
      seriesRef.current = null
      setReady(false)
    }
  }, [instanceId])

  const appearanceKey = JSON.stringify([
    appearance.theme, appearance.candleUpColor, appearance.candleDownColor, appearance.candleBody, appearance.candleBorder, appearance.candleWick,
    appearance.indicatorColor, appearance.indicatorLineWidth,
  ])
  useEffect(() => {
    if (ready) applyAppearanceRef.current?.()
  }, [appearanceKey, ready])

  useEffect(() => {
    const host = hostRef.current, hostApi = analysisHostRef.current
    hostApi?.applyLayers(analysis.layers)
    if (!host || !hostApi) return
    Object.assign(host.dataset, {
      chartLayerIds: analysis.layers.map((layer) => layer.attachment.id).join('|'),
      chartLayerSeries: String(analysis.layers.reduce((total, layer) => total + layer.series.reduce((sum, series) => sum + series.points.length, 0), 0)),
      chartMarkers: String(analysis.layers.filter((layer) => layer.attachment.visible).reduce((total, layer) => total + (layer.markers?.length ?? 0), 0)),
      chartPanes: hostApi.panes().map((pane) => pane.id).join('|'),
    })
  }, [analysis.layers, ready])

  useEffect(() => {
    const session = layerSessionRef.current
    if (!session) return
    const layers = chartAnalysisState(instanceId).layers.filter((layer) => isChartLayerModule(layer.attachment.moduleId))
    const activeLayerIds = layers.map((layer) => layer.attachment.moduleId)
    const visibility = Object.fromEntries(layers.map((layer) => [layer.attachment.moduleId, layer.attachment.visible]))
    session.sync({ activeLayerIds, selectionReady: request !== undefined, intervalMs: request ? timeframeIntervalMs(request.timeframe) : undefined, visibility })
  }, [chartLayerKey, requestKey, instanceId])

  useEffect(() => {
    const layers = analysis.layers, selection = request ? { connectorId: request.connectorId, instrument: request.instrument, timeframe: request.timeframe } : undefined
    const indicators = new Map(CHART_ANALYSIS_MODULES.indicators.map((indicator) => [indicator.identity.id, indicator]))
    const active = indicatorSubscriptionsRef.current, wanted = new Set<string>()
    for (const layer of layers) {
      const id = layer.attachment.id, indicator = indicators.get(layer.attachment.moduleId), key = `${requestKey}|${layer.attachment.moduleId}|${Object.keys(layer.attachment.settings).sort().map((name) => `${name}=${String(layer.attachment.settings[name])}`).join(',')}`
      wanted.add(id)
      if (active.get(id)?.key === key && selection && indicator) continue
      const existing = active.get(id); if (existing) { active.delete(id); existing.subscription?.unsubscribe() }
      setAnalysisLayerSeries(instanceId, id, [])
      if (!indicator || !selection) { setIndicatorStates((previous) => ({ ...previous, [id]: { status: 'empty', message: INDICATOR_STATUS_MESSAGES.empty } })); continue }
      const token = {}, record: { key: string; token: object; subscription?: IndicatorSubscription } = { key, token }
      const update = (status: IndicatorLayerStatus, message: string) => { if (active.get(id)?.token === token) setIndicatorStates((previous) => ({ ...previous, [id]: { status, message } })) }
      active.set(id, record); update('loading', INDICATOR_STATUS_MESSAGES.loading)
      record.subscription = chartIndicatorRuntime.subscribe({ moduleId: layer.attachment.moduleId, settings: layer.attachment.settings }, selection, {
        onOutput: (output) => { if (active.get(id)?.token !== token) return; const next = classifyIndicatorOutput(indicator, output); setAnalysisLayerSeries(instanceId, id, output.series); update(next, INDICATOR_STATUS_MESSAGES[next]) },
        onError: (error) => { if (active.get(id)?.token !== token) return; setAnalysisLayerSeries(instanceId, id, []); update('error', error instanceof Error && error.message ? error.message : INDICATOR_STATUS_MESSAGES.error) },
        onMalformed: () => { if (active.get(id)?.token !== token) return; setAnalysisLayerSeries(instanceId, id, []); update('malformed', INDICATOR_STATUS_MESSAGES.malformed) },
      })
    }
    for (const [id, record] of active) if (!wanted.has(id)) { active.delete(id); record.subscription?.unsubscribe(); setIndicatorStates((previous) => { const next = { ...previous }; delete next[id]; return next }) }
    setIndicatorStates((previous) => Object.fromEntries(Object.entries(previous).filter(([id]) => wanted.has(id))) as typeof previous)
  }, [indicatorLayerKey, requestKey, instanceId])
  useEffect(() => () => { for (const record of indicatorSubscriptionsRef.current.values()) record.subscription?.unsubscribe(); indicatorSubscriptionsRef.current.clear() }, [instanceId])

  useEffect(() => {
    drawingRuntimeRef.current?.setActiveTool(analysis.activeDrawingToolId)
  }, [analysis.activeDrawingToolId, ready])

  useEffect(() => {
    if (!request) {
      loadedRequestKeyRef.current = ''
      lastPersistedViewportRef.current = ''
      seriesRef.current?.setData([])
      hostRef.current?.setAttribute('data-chart-candles', '0')
      fittedKeyRef.current = ''
      candlesRef.current = []
      drawingRuntimeRef.current?.setCandles([])
      layerSessionRef.current?.setCandles([])
      setStatus('empty'); setMessage('')
      return
    }
    if (!ready) { setStatus('loading'); return }
    const chart = chartRef.current
    const series = seriesRef.current
    if (!chart || !series) return
    let active = true
    let olderInFlight = false, olderExhausted = false, olderPending = false
    let deferredError: unknown, hasDeferredError = false
    let viewportReleaseFrame: number | null = null
    const viewportSelection = { connectorId: request.connectorId, instrument: request.instrument, timeframe: request.timeframe }
    fittedKeyRef.current = ''
    loadedRequestKeyRef.current = ''
    lastPersistedViewportRef.current = ''
    candlesRef.current = []
    drawingRuntimeRef.current?.setCandles([])
    layerSessionRef.current?.setCandles([])
    series.setData([])
    hostRef.current?.setAttribute('data-chart-candles', '0')
    setStatus('loading'); setMessage('')
    const failChart = (error: unknown) => {
      loadedRequestKeyRef.current = ''
      candlesRef.current = []
      drawingRuntimeRef.current?.setCandles([])
      layerSessionRef.current?.setCandles([])
      setStatus('error'); setMessage(error instanceof Error ? error.message : 'Chart data failed to load.')
    }
    const restoreViewport = () => {
      applyingViewportRef.current = true
      const saved = chartViewportFromSettings(runtimeRef.current.widget?.settings, viewportSelection)
      const restored = saved ? resolveChartViewportRestoreRange(saved, candlesRef.current) : null
      if (saved && restored) {
        const priceScale = series.priceScale()
        priceScale.applyOptions({ autoScale: saved.autoScale, scaleMargins: saved.scaleMargins })
        if (!saved.autoScale && saved.priceRange) priceScale.setVisibleRange(saved.priceRange)
        chart.timeScale().applyOptions({ rightOffset: saved.rightOffset })
        chart.timeScale().setVisibleLogicalRange(restored)
      } else {
        const fallback = CHART_VIEWPORT_DEFAULT_PRESENTATION
        series.priceScale().applyOptions({ autoScale: fallback.autoScale, scaleMargins: fallback.scaleMargins })
        chart.timeScale().applyOptions({ rightOffset: fallback.rightOffset })
        chart.timeScale().fitContent()
      }
      if (viewportReleaseFrame !== null) cancelAnimationFrame(viewportReleaseFrame)
      viewportReleaseFrame = requestAnimationFrame(() => {
        viewportReleaseFrame = null
        applyingViewportRef.current = false
      })
    }
    const requestOlder = () => {
      if (!active || olderInFlight || olderExhausted || applyingViewportRef.current) return
      if (fittedKeyRef.current !== requestKey) return
      const oldest = candlesRef.current[0]
      const range = chart.timeScale().getVisibleLogicalRange()
      if (!oldest || !shouldLoadOlderCandles(range, candlesRef.current.length)) return
      olderInFlight = true
      olderPending = true
      void candlesEngine.loadOlderCandles(request, { before: oldest.openTime, limit: OLDER_HISTORY_PAGE_SIZE }).then((result) => {
        if (!active) return
        if (result.status === 'exhausted') olderExhausted = true
        else if (result.status === 'busy' || result.status === 'stale' || result.status === 'inactive') olderPending = false
        if (hasDeferredError) { const error = deferredError; hasDeferredError = false; failChart(error) }
      }, (error) => {
        if (!active) return
        if (hasDeferredError && deferredError === error) hasDeferredError = false
        else if (hasDeferredError) { const errorPending = deferredError; hasDeferredError = false; failChart(errorPending) }
      }).finally(() => {
        olderInFlight = false
        olderPending = false
      })
    }
    const subscription = candlesEngine.subscribeCandles(request, {
      onCandles: (candles) => {
        if (!active) return
        const previousOldest = candlesRef.current[0]?.openTime
        const shifted = olderPending && previousOldest !== undefined ? prependedCandleCount(candles, previousOldest) : 0
        const visibleBeforePrepend = shifted > 0 ? chart.timeScale().getVisibleLogicalRange() : null
        series.setData(toChartCandles(candles) as unknown as CandlestickData<Time>[])
        hostRef.current?.setAttribute('data-chart-candles', String(candles.length))
        candlesRef.current = candles
        loadedRequestKeyRef.current = requestKey
        drawingRuntimeRef.current?.setCandles(candles)
        layerSessionRef.current?.setCandles(candles.map(({ openTime }) => ({ openTime })))
        if (shifted > 0 && visibleBeforePrepend) {
          olderPending = false
          chart.timeScale().setVisibleLogicalRange(shiftLogicalRangeForPrepend(visibleBeforePrepend, shifted))
        }
        if (fittedKeyRef.current !== requestKey) {
          fittedKeyRef.current = requestKey
          restoreViewport()
        }
        setStatus('live')
      },
      onError: (error) => {
        if (!active) return
        if (olderInFlight) { deferredError = error; hasDeferredError = true; return }
        failChart(error)
      },
    })
    chart.timeScale().subscribeVisibleLogicalRangeChange(requestOlder)
    return () => {
      active = false
      if (viewportReleaseFrame !== null) { cancelAnimationFrame(viewportReleaseFrame); viewportReleaseFrame = null }
      applyingViewportRef.current = false
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(requestOlder)
      subscription.unsubscribe()
    }
  }, [requestKey, ready])

  const drawingItems = analysis.drawings.map((drawing) => {
    const tool = CHART_ANALYSIS_MODULES.drawingTools.find((candidate) => candidate.identity.id === drawing.toolId)
    return {
      id: drawing.id, label: `${tool?.identity.displayName ?? drawing.toolId} (${drawing.id})`, visible: drawing.visible, locked: drawing.locked,
      selected: analysis.selection?.drawingId === drawing.id, controls: drawingSettingControls(drawing.toolId, { ...(tool?.defaultSettings ?? {}), ...drawing.settings }),
    }
  })
  const activeDrawingTool = CHART_ANALYSIS_MODULES.drawingTools.find((candidate) => candidate.identity.id === analysis.activeDrawingToolId)
  const overlay = status === 'empty' ? 'Select Exchange, Symbol and Timeframe to load candles.' : status === 'loading' ? 'Loading candles…' : status === 'error' ? (message || 'Chart data failed to load.') : ''
  return (
    <div data-chart-tool="" data-chart-status={status} className="flex h-full min-h-0 flex-col gap-1">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm" style={{ backgroundColor: 'var(--chart-background)' }}>
        <div ref={hostRef} data-chart-canvas="" tabIndex={-1} className="h-full w-full outline-none" />
        <canvas ref={overlayRef} data-chart-drawing-overlay="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" />
        <DrawingSurface items={drawingItems} activeToolId={analysis.activeDrawingToolId} activeToolLabel={activeDrawingTool?.identity.displayName} pendingAnchors={analysis.drawingView.pendingAnchors} status={analysis.drawingView.status} statusLabel={DRAWING_STATUS_LABELS[analysis.drawingView.status]} statusMessage={analysis.drawingView.message} persistedCount={analysis.drawingView.persisted} onSelect={(id) => drawingRuntimeRef.current?.select({ drawingId: id })} onToggle={(id, visible) => drawingRuntimeRef.current?.setVisible(id, visible)} onLock={(id, locked) => drawingRuntimeRef.current?.setLocked(id, locked)} onSetting={(id, key, value) => drawingRuntimeRef.current?.updateSetting(id, key, value)} onDelete={(id) => drawingRuntimeRef.current?.deleteDrawing(id)} onCancelTool={() => drawingRuntimeRef.current?.cancelActiveTool()} onReset={() => drawingRuntimeRef.current?.reset()} />
        {overlay && <p data-chart-overlay="" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-card/70 px-3 text-center text-xs text-muted-foreground">{overlay}</p>}
      </div>
      <footer className="flex shrink-0 items-center text-[0.6rem] leading-tight text-muted-foreground">
        <span data-chart-status-label="" role="status" className="inline-flex items-center gap-1">
          <span aria-hidden="true" className={`inline-block size-1.5 rounded-full ${STATUS_DOTS[status]}`} />
          {STATUS_LABELS[status]}{status === 'error' && message ? `: ${message}` : ''}
        </span>
      </footer>
    </div>
  )
}

/** Candlestick Chart Tool implementing the existing Tool contract and static registry metadata. */
export const CandlestickChartTool: Tool = {
  identity: { id: 'candlestick-chart', displayName: 'Candlestick Chart', version: '0.1.0', author: '0xViz' },
  defaultSize: { w: 18, h: 14 },
  supportedData: CANDLESTICK_CHART_SUPPORTED_DATA,
  header: CandlestickChartHeader,
  body: CandlestickChartBody,
}
