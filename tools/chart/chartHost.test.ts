/** Deterministic chart analysis host checks: menu state, panes, series mapping, drawing hooks, theme tokens and boundaries. */
// @ts-ignore project test harness lacks @types/node declarations
import { readFileSync } from 'node:fs'
import type { DrawingTool, Indicator, LayerAttachment, ModuleMetadata } from '../../contracts/index.ts'
import { chartColors, cssColorToRgb } from '../candlestick/chartModel.ts'
import { analysisMenuOptions, appendDrawingAnchor, attachChartProfilePrimitive, buildChartProfile, buildChartProfileCumulative, chartMenuAvailability, chartProfileMaxBarWidthPx, chartProfileSource, editDrawingHandle, formatChartProfilePercent, formatChartProfileUsd, hitTestDrawings, indicatorDefaultSettings, movePaneLayer, orderedPaneSlots, paneIndexFor, resolveChartProfileSymmetricReadout, seriesForDescriptor, subscribeChartViewRedraw, toAnalysisChartData, type ChartLayerSeries } from './chartHost.ts'
import { CHART_ANALYSIS_MODULES } from './analysisModules.ts'
let checks = 0
function check(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(`FAIL: ${message}`); checks += 1 }
const eq = (a: unknown, b: unknown, m: string) => check(a === b, `${m} (expected ${String(b)}, got ${String(a)})`)
const same = (a: unknown, b: unknown, m: string) => eq(JSON.stringify(a), JSON.stringify(b), m)
same(chartMenuAvailability({ connector: false, instrument: false, timeframe: false }), { exchange: true, symbol: false, timeframe: false, indicators: false, tools: false }, 'blank chart enables Exchange only')
same(chartMenuAvailability({ connector: true, instrument: false, timeframe: false }), { exchange: true, symbol: true, timeframe: false, indicators: false, tools: false }, 'Exchange enables Symbol'); same(chartMenuAvailability({ connector: true, instrument: true, timeframe: false }), { exchange: true, symbol: true, timeframe: true, indicators: false, tools: false }, 'Symbol enables Timeframe')
same(chartMenuAvailability({ connector: true, instrument: true, timeframe: true }), { exchange: true, symbol: true, timeframe: true, indicators: true, tools: true }, 'Timeframe enables Indicators and Tools')
const identity = (id: string, displayName: string) => ({ id, displayName, version: '0.1.0', author: '0xViz' })
const ema = { identity: identity('ema', 'EMA'), inputs: [], parameters: [{ key: 'period', label: 'Period', type: 'number', defaultValue: 13 }, { key: 'mode', label: 'Mode', type: 'select', defaultValue: 'fast', options: ['fast', 'slow'] }], outputs: [{ key: 'value', label: 'EMA', kind: 'line' }], placement: 'overlay', createCalculation() { throw new Error('unused') } } satisfies Indicator
const drawingTool = {
  identity: identity('line', 'Line'), anchorCount: 2, defaultSettings: { color: 'var(--chart-1)', width: 2 },
  create: (id, points, settings) => ({ id, toolId: 'line', points, settings: settings ?? { color: 'var(--chart-1)', width: 2 }, visible: true, locked: false }),
  handles: (drawing) => drawing.points.map((point, index) => ({ id: `point-${index}`, point })),
  hitTest: (drawing, point, tolerance) => drawing.points.some((anchor) => Math.abs(anchor.price - point.price) <= tolerance),
  edit: (drawing, handleId, point) => ({ ...drawing, points: drawing.points.map((anchor, index) => (index === Number(handleId.slice(6)) ? point : anchor)) }),
} satisfies DrawingTool
const metadata: readonly ModuleMetadata[] = [{ type: 'indicator', capabilities: [], ...identity('ema', 'EMA') }, { type: 'drawing-tool', capabilities: [], ...identity('line', 'Line') }, { type: 'indicator', capabilities: [], ...identity('rsi', 'RSI') }]; const partial = { indicators: [ema], drawingTools: [drawingTool] }
const blocked = analysisMenuOptions('indicator', metadata, partial, false); same(blocked.map((option) => option.disabled), [true, true], 'no data selection disables every indicator item')
same(analysisMenuOptions('indicator', metadata, partial, true), [{ id: 'ema', label: 'EMA', disabled: false, reason: undefined }, { id: 'rsi', label: 'RSI', disabled: true, reason: 'Implementation is not installed.' }], 'registered implementations enable only installed items')
same(analysisMenuOptions('drawing-tool', metadata, partial, true), [{ id: 'line', label: 'Line', disabled: false, reason: undefined }], 'registered drawing tools enable their menu items'); same(analysisMenuOptions('indicator', metadata, CHART_ANALYSIS_MODULES, true).map((option) => option.disabled), [false, false], 'static registry implementations enable their metadata menu items')
same(indicatorDefaultSettings(ema), { period: 13, mode: 'fast' }, 'indicator settings seed parameter defaults')
const layer = (id: string, placement: LayerAttachment['placement'], extra: Partial<LayerAttachment> = {}): ChartLayerSeries => ({
  attachment: { id, moduleId: id, placement, settings: {}, visible: true, ...extra }, descriptors: [{ key: 'value', label: id.toUpperCase(), kind: placement === 'pane' ? 'histogram' : 'line' }],
  series: [{ key: 'value', points: [{ time: 1_700_000_060_000, value: 10 }, { time: 1_700_000_000_000, value: 5 }] }],
})
const overlay = layer('ema', 'overlay'), paneA = layer('rsi', 'pane', { paneOrder: 1 }), paneB = layer('liq', 'pane', { paneOrder: 2 }), baseLayers = [overlay, paneA, paneB]
same(orderedPaneSlots(baseLayers), [{ price: true }, { price: false, id: 'rsi' }, { price: false, id: 'liq' }], 'separate panes order below the price pane by paneOrder')
eq(paneIndexFor(baseLayers, 'rsi'), 1, 'pane index follows the price pane'); eq(paneIndexFor(baseLayers, 'ema'), -1, 'overlay shares the price pane and has no separate pane slot')
const reordered = movePaneLayer(baseLayers, 'liq', 'up'), abovePrice = movePaneLayer(reordered, 'liq', 'up')
same(orderedPaneSlots(reordered).map((slot) => (slot.price ? 'price' : slot.id)), ['price', 'liq', 'rsi'], 'moving a pane up swaps its order')
same(orderedPaneSlots(abovePrice).map((slot) => (slot.price ? 'price' : slot.id)), ['liq', 'price', 'rsi'], 'moving a pane up can place it above the price pane')
eq(abovePrice.find((item) => item.attachment.id === 'liq')?.attachment.paneOrder, -1, 'pane order decreases above the price pane')
same(toAnalysisChartData([{ time: 1_700_000_000_999, value: 42 }]), [{ time: 1_700_000_000, value: 42 }], 'analysis points map UTC milliseconds to chart seconds'); same(toAnalysisChartData([{ time: 1_700_000_000_000, value: 1 }, { time: 1_700_000_000_900, value: 2 }, { time: 1_700_000_001_000, value: 3 }]), [{ time: 1_700_000_000, value: 2 }, { time: 1_700_000_001, value: 3 }], 'analysis points sharing one chart second keep the latest value')
same(seriesForDescriptor(paneA, 'value').map((point) => point.value), [10, 5], 'layer series resolve by descriptor key')
const firstAnchor = appendDrawingAnchor(drawingTool, [], { time: 1_700_000_000_000, price: 42_000 }); check(!firstAnchor.complete && firstAnchor.anchors.length === 1, 'drawing host collects the first anchor')
const secondAnchor = appendDrawingAnchor(drawingTool, firstAnchor.anchors, { time: 1_700_000_300_000, price: 42_500 }); check(secondAnchor.complete && secondAnchor.anchors.length === 2, 'drawing host completes after the declared anchor count')
const drawing = drawingTool.create('line-1', secondAnchor.anchors, drawingTool.defaultSettings); same(hitTestDrawings([drawing], [drawingTool], { time: 1_700_000_000_000, price: 42_001 }, 2), { drawingId: 'line-1' }, 'drawing hit test selects within tolerance')
eq(hitTestDrawings([drawing], [drawingTool], { time: 1_700_000_000_000, price: 42_100 }, 2), undefined, 'drawing hit test ignores points outside tolerance')
eq(editDrawingHandle([drawing], [drawingTool], 'line-1', 'point-1', { time: 1_700_000_300_000, price: 42_600 })[0].points[1].price, 42_600, 'handle edit updates drawing geometry through the contract')
// View redraw subscription: horizontal events pass through, vertical price-scale changes coalesce one frame and cleanup releases everything.
{
  let rangeListener: (() => void) | undefined, sizeListener: (() => void) | undefined
  let attached: { updateAllViews(): void } | undefined, detached: { updateAllViews(): void } | undefined
  let scaleTop = 100, scaleBottom = 99, redraws = 0
  const frames: { callbacks: Map<number, () => void>; cancelled: number[]; next: number } = { callbacks: new Map(), cancelled: [], next: 1 }
  const target = {
    timeScale: {
      subscribeVisibleLogicalRangeChange(listener: () => void) { rangeListener = listener },
      unsubscribeVisibleLogicalRangeChange(listener: () => void) { if (rangeListener === listener) rangeListener = undefined },
      subscribeSizeChange(listener: () => void) { sizeListener = listener },
      unsubscribeSizeChange(listener: () => void) { if (sizeListener === listener) sizeListener = undefined },
    },
    series: {
      coordinateToPrice(coordinate: number) { return coordinate === 0 ? scaleTop : scaleBottom },
      attachPrimitive(primitive: { updateAllViews(): void }) { attached = primitive },
      detachPrimitive(primitive: { updateAllViews(): void }) { if (attached === primitive) { detached = primitive; attached = undefined } },
    },
  }
  const frame = {
    request(callback: () => void) { const handle = frames.next++; frames.callbacks.set(handle, callback); return handle },
    cancel(handle: number) { frames.cancelled.push(handle); frames.callbacks.delete(handle) },
  }
  const cleanup = subscribeChartViewRedraw(target, () => { redraws += 1 }, frame)
  check(attached !== undefined && rangeListener !== undefined && sizeListener !== undefined, 'view redraw subscribes to horizontal range/size and attaches the price-scale primitive')
  rangeListener?.(); eq(redraws, 1, 'horizontal logical-range listener still redraws directly')
  sizeListener?.(); eq(redraws, 2, 'time-scale size listener still redraws directly')
  attached?.updateAllViews(); eq(frames.callbacks.size, 0, 'unchanged vertical price mapping does not schedule a price-scale redraw')
  scaleTop = 110
  attached?.updateAllViews(); attached?.updateAllViews()
  same([frames.callbacks.size, frames.next], [1, 2], 'vertical price-scale changes coalesce into one animation frame')
  scaleBottom = 90; attached?.updateAllViews(); eq(frames.callbacks.size, 1, 'further scale changes reuse the pending animation frame')
  const pending = [...frames.callbacks.values()][0]; frames.callbacks.clear(); pending?.(); eq(redraws, 3, 'scheduled price-scale redraw invokes the listener once')
  scaleTop = 120; attached?.updateAllViews(); const pendingHandle = [...frames.callbacks.keys()][0]
  check(pendingHandle !== undefined, 'pending price-scale frame exists before cleanup')
  cleanup()
  check(rangeListener === undefined && sizeListener === undefined && attached === undefined, 'cleanup unsubscribes horizontal listeners and detaches the price-scale primitive')
  check(frames.cancelled.includes(pendingHandle ?? -1) && frames.callbacks.size === 0, 'cleanup cancels the pending price-scale animation frame')
  detached?.updateAllViews(); eq(redraws, 3, 'detached primitive notifications do not redraw after cleanup')
  cleanup(); check(frames.cancelled.length === 1, 'cleanup is idempotent')
}
const themed = chartColors({
  background: '#fdf6e3', foreground: 'oklch(0.27 0.022 55)', mutedForeground: 'oklch(0.47 0.028 60)', up: 'oklch(0.5 0.11 152)', down: 'oklch(0.48 0.185 27.5)',
  series: ['oklch(0.34 0.04 60)', '#123456', 'oklch(0.55 0.09 50)', 'oklch(0.62 0.11 65)', 'oklch(0.58 0.1 40)'],
})
check(themed.series.length === 5 && themed.series[0].startsWith('rgb(') && themed.series[1] === 'rgb(18, 52, 86)', 'semantic --chart-* tokens resolve into the analysis palette')
check(new Set(themed.series).size >= 4 && themed.paneSeparator.endsWith(', 0.35)') && themed.paneSeparatorHover.endsWith(', 0.2)'), 'palette stays distinct and pane separators derive from theme tokens'); check(cssColorToRgb('oklch(70.8% 0 0)') === cssColorToRgb('oklch(0.708 0 0)') && cssColorToRgb('oklch(87% .005 56.366)') === cssColorToRgb('oklch(0.87 0.005 56.366)'), 'production percentage-normalized oklch tokens resolve like decimal tokens')

// Price-level profile geometry: deterministic right-edge rows, shared magnitude scale, width cap, cumulative line and symmetric readout.
const profileLayer = (descriptors: readonly unknown[]): ChartLayerSeries => ({ attachment: { id: 'profile-check', moduleId: 'profile-check', placement: 'overlay', settings: {}, visible: true }, descriptors: descriptors as ChartLayerSeries['descriptors'], series: descriptors.map((descriptor) => ({ key: (descriptor as { key: string }).key, points: [{ time: 1_700_000_000_000, value: 1 }] })) })
const profileSource = chartProfileSource(profileLayer([
  { key: 'long-0', label: 'Long 101', kind: 'line', side: 'long', price: 101, quantity: 2, cumulative: true },
  { key: 'short-0', label: 'Short level', kind: 'line', side: 'short' }, { key: 'short-1', label: 'Short 103', kind: 'line', side: 'short', price: 103, quantity: 1 },
]))
same(profileSource, { levels: [{ side: 'long', price: 101, quantity: 2 }, { side: 'short', price: 103, quantity: 1 }], cumulative: true }, 'profile source extracts finite level descriptors and ignores placeholders')
same([chartProfileSource(profileLayer([{ key: 'long-0', label: 'Long level', kind: 'line', side: 'long' }])), chartProfileSource({ ...profileLayer([{ key: 'long-0', label: 'Long 101', kind: 'line', side: 'long', price: 101, quantity: 2 }]), series: [{ key: 'long-0', points: [] }] })], [null, null], 'empty, placeholder or candle-less profiles yield no renderable source')
const geomLevels = [{ side: 'long' as const, price: 110, quantity: 2 }, { side: 'short' as const, price: 106, quantity: 1 }, { side: 'long' as const, price: 130, quantity: 9 }]
const geom = buildChartProfile({ levels: geomLevels, topPrice: 120, bottomPrice: 100, paneHeight: 100 })
same([geom.rowCount, geom.rowHeight, geom.visibleCount, geom.domain, geom.totalLong, geom.totalShort], [100, 1, 2, 2, 2, 1], 'profile rows stay 1px and out-of-band levels are excluded')
same(geom.rows.map((row) => [row.row, Number(row.priceHigh.toFixed(1)), Number(row.priceLow.toFixed(1)), row.longFraction, row.shortFraction]), [[50, 110, 109.8, 1, 0], [70, 106, 105.8, 0, 0.5]], 'profile bars anchor to right rows sharing one leftward scale')
same(buildChartProfile({ levels: [{ side: 'long', price: 110, quantity: 1 }, { side: 'short', price: 108, quantity: 1 }], topPrice: 120, bottomPrice: 100, paneHeight: 100 }).rows.map((row) => [row.longFraction, row.shortFraction]), [[1, 0], [0, 1]], 'equal long and short quantities map to equal bar widths')
const tall = buildChartProfile({ levels: [{ side: 'long', price: 110, quantity: 1 }], topPrice: 120, bottomPrice: 100, paneHeight: 3000 })
same([tall.rowCount, tall.rowHeight, tall.rows[0].row, buildChartProfile({ levels: geomLevels, topPrice: 100, bottomPrice: 100, paneHeight: 100 }).rows.length, buildChartProfile({ levels: [{ side: 'long', price: 150, quantity: 1 }], topPrice: 120, bottomPrice: 100, paneHeight: 100 }).rows.length], [2000, 1.5, 1000, 0, 0], 'row cap grows row height and invalid or out-of-band panes render no rows')
same([chartProfileMaxBarWidthPx(400), chartProfileMaxBarWidthPx(0), chartProfileMaxBarWidthPx(400, 5)], [100, 0, 400], 'profile bars cap at 25% of plot width and clamp configurable fractions')
const book = [{ side: 'long' as const, price: 99, quantity: 2 }, { side: 'long' as const, price: 98, quantity: 1 }, { side: 'short' as const, price: 102, quantity: 3 }, { side: 'short' as const, price: 103, quantity: 1 }]
const bookProfile = buildChartProfile({ levels: book, topPrice: 120, bottomPrice: 90, paneHeight: 30 })
const cumulative = buildChartProfileCumulative({ profile: bookProfile, levels: book, spot: 100, topPrice: 120, bottomPrice: 90 })
check(cumulative !== null, 'cumulative line resolves for a book with spot inside the visible band')
same([cumulative.long.length, cumulative.long[0].price, cumulative.long[0].fraction, cumulative.long.at(-1)?.price, cumulative.short.length, cumulative.short[0].price, cumulative.short.at(-1)?.price], [3, 100, 0, 97.5, 3, 102.5, 100], 'cumulative lines start at zero on spot and grow outward through side rows')
check(Math.abs(cumulative.long[1].fraction - 198 / 296) < 1e-9 && Math.abs(cumulative.short[1].fraction - 306 / 409) < 1e-9, 'cumulative fractions use each side visible outer-edge domain')
const exactLevels = [{ side: 'long' as const, price: 100, quantity: 1 }, { side: 'short' as const, price: 102, quantity: 1 }]
const exactProfile = buildChartProfile({ levels: exactLevels, topPrice: 120, bottomPrice: 90, paneHeight: 30 })
const exactCumulative = buildChartProfileCumulative({ profile: exactProfile, levels: exactLevels, spot: 100, topPrice: 120, bottomPrice: 90 })
same([exactCumulative.long.length, exactCumulative.short.length, exactProfile.rows.length, buildChartProfileCumulative({ profile: bookProfile, levels: book, spot: 80, topPrice: 120, bottomPrice: 90 }).long.length], [0, 2, 2, 0], 'level at spot stays a bar without entering cumulative lines and out-of-side levels stay excluded')
const read = resolveChartProfileSymmetricReadout({ levels: book, spot: 100, readPriceLow: 98.9, readPriceHigh: 99.1 })
same([read?.read.side, read?.read.price, Number(read?.read.signedPercent.toFixed(4)), read?.read.cumulativeUsd, read?.pair?.side, read?.pair?.price, Number(read?.pair?.signedPercent.toFixed(4)), read?.pair?.cumulativeUsd], ['long', 99, -0.01, 198, 'short', 102, 0.01, 306], 'symmetric readout pairs the nearest opposite level and evaluates cumulative at the band outer edge')
const readAbove = resolveChartProfileSymmetricReadout({ levels: book, spot: 100, readPriceLow: 102.9, readPriceHigh: 103.1 })
same([readAbove?.read.side, readAbove?.read.signedPercent, readAbove?.read.cumulativeUsd, readAbove?.pair?.side, readAbove?.pair?.price, readAbove?.pair?.signedPercent, readAbove?.pair?.cumulativeUsd], ['short', 0.03, 409, 'long', 98, -0.03, 296], 'above-spot readout mirrors the nearest lower level')
check(resolveChartProfileSymmetricReadout({ levels: book, spot: 100, readPriceLow: 99.9, readPriceHigh: 100.1 }) === null && resolveChartProfileSymmetricReadout({ levels: [{ side: 'long', price: 99, quantity: 1 }], spot: 100, readPriceLow: 98.9, readPriceHigh: 99.1 })?.pair === null, 'readout rejects a band at spot and leaves an unpaired one-sided book without a pair')
same([formatChartProfileUsd(295e6), formatChartProfileUsd(1.2e9), formatChartProfileUsd(1500), formatChartProfileUsd(0), formatChartProfilePercent(-0.034), formatChartProfilePercent(0.034)], ['$295.0M', '$1.2B', '$1.5K', '$0', '−3.4 %', '+3.4 %'], 'readout USD and signed percent formatting stays deterministic')
// Profile primitive: lifecycle, bar/cumulative colors and opacities, hover readout, and detach cleanup.
{
  const fills: Array<[number, number, number, number, string, number]> = [], strokes: Array<[string, number, number, number]> = [], texts: Array<[string, number, number]> = []
  let pathLength = 0
  const canvas = {
    globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 0, lineJoin: '', lineCap: '', font: '', textBaseline: '',
    save() {}, restore() {}, beginPath() { pathLength = 0 }, rect() {}, clip() {},
    fillRect(x: number, y: number, w: number, h: number) { fills.push([x, y, w, h, String(canvas.fillStyle), canvas.globalAlpha]) },
    moveTo() { pathLength += 1 }, lineTo() { pathLength += 1 }, stroke() { strokes.push([String(canvas.strokeStyle), canvas.globalAlpha, canvas.lineWidth, pathLength]) },
    fillText(text: string, x: number, y: number) { texts.push([text, x, y]) },
  }
  const target = { useBitmapCoordinateSpace<T>(fn: (scope: { context: typeof canvas; bitmapSize: { width: number; height: number }; mediaSize: { width: number; height: number }; horizontalPixelRatio: number; verticalPixelRatio: number }) => T): T { return fn({ context: canvas, bitmapSize: { width: 400, height: 30 }, mediaSize: { width: 400, height: 30 }, horizontalPixelRatio: 1, verticalPixelRatio: 1 }) } }
  const series = { coordinateToPrice(y: number) { return 120 - y }, data() { return [{ close: 100 }] }, attachPrimitive(primitive: unknown) { attachedPrimitive = primitive }, detachPrimitive() { detaches += 1 } }
  let attachedPrimitive: { attached(param: { series: unknown; requestUpdate: () => void }): void; paneViews(): readonly { zOrder?(): string; renderer(): { draw(target: never): void } | null }[] } | undefined
  let detaches = 0, updates = 0
  const primitive = attachChartProfilePrimitive(series as never, () => ({ levels: book, colors: { long: 'rgb(1, 2, 3)', short: 'rgb(4, 5, 6)' }, cumulative: true, hoverY: () => 18.5 }))
  check(attachedPrimitive !== undefined, 'profile primitive attaches to the price series')
  attachedPrimitive.attached({ series, requestUpdate() { updates += 1 } })
  const paneView = attachedPrimitive.paneViews()[0]
  eq(paneView.zOrder?.(), 'top', 'profile primitive paints above the existing level line series')
  eq(paneView.renderer()?.draw(target as never), undefined, 'profile renderer draws in bitmap coordinates')
  same(fills, [[367, 17, 33, 1, 'rgb(4, 5, 6)', 0.6], [300, 18, 100, 1, 'rgb(4, 5, 6)', 0.6], [333, 21, 67, 1, 'rgb(1, 2, 3)', 0.6], [367, 22, 33, 1, 'rgb(1, 2, 3)', 0.6]], 'bars anchor to the right edge at 60% opacity with shared 25% plot-width scale')
  check(strokes.length === 2 && strokes[0][0] === 'rgb(1, 2, 3)' && strokes[1][0] === 'rgb(4, 5, 6)' && strokes.every((item) => item[1] === 0.5 && item[3] === 3), 'cumulative strokes use semantic colors at 50% opacity regardless of bar opacity')
  check(texts.length === 1 && texts[0][0].includes('SHORT 102') && texts[0][0].includes('↔ LONG 98'), 'hovering a row paints the symmetric long/short readout')
  primitive.update(); eq(updates, 1, 'profile updates request one chart repaint')
  const beforeDispose = fills.length
  primitive.dispose(); eq(detaches, 1, 'profile primitive detaches from the price series')
  paneView.renderer()?.draw(target as never); eq(fills.length, beforeDispose, 'disposed profile renderer no longer paints')
  primitive.update(); eq(updates, 1, 'disposed profile primitive ignores later updates')
}

const hostSource = readFileSync(new URL('./analysisHost.ts', import.meta.url), 'utf8')
check(!hostSource.replace(/import type[\s\S]*?from 'lightweight-charts'\n/, '').includes("from 'lightweight-charts'"), 'analysis host has no static runtime chart-library import')
check(hostSource.includes('pane.moveTo(') && hostSource.includes('.setHeight(') && hostSource.includes('pane.addSeries(') && !/\b(?:ema|rsi|vwap|liquidation)\b/i.test(hostSource), 'analysis host uses generic native pane APIs with no per-feature conditions')
check(hostSource.includes('import.meta.env.DEV') && hostSource.includes('__vizChartTestHarness') && hostSource.includes('drawing: chartDrawingHost'), 'preview harness and drawing hooks are DEV-only/generic')
same(CHART_ANALYSIS_MODULES.indicators.map((indicator) => indicator.identity.id), ['cvd', 'ema', 'order-book-imbalance', 'rolling-vwap', 'rolling-vwap-distance', 'rsi', 'time-based-vwap'], 'static registration table installs every indicator in metadata order')
same(CHART_ANALYSIS_MODULES.drawingTools.map((tool) => tool.identity.id), ['line', 'rectangle', 'anchored-vwap', 'fixed-range-volume-profile'], 'static registration table installs all four drawing tools')
console.log(`PASS: chart analysis host checks (${checks} assertions)`)
