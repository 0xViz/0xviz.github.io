/** Deterministic checks for the Liquidation Event Marks custom series primitive (LL-4C). */
import { DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS, type LiquidationEventMark } from '../layers/liquidations/eventMarks.ts'
import {
  LIQUIDATION_EVENT_MARK_LONG_COLOR, LIQUIDATION_EVENT_MARK_SHORT_COLOR, liquidationEventMarkLengthFactor,
  liquidationEventMarkOpacity, liquidationEventMarkThicknessPx,
} from '../layers/liquidations/eventMarksGeometry.ts'
import {
  LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX, LIQUIDATION_EVENT_MARKS_LABEL_GAP_PX,
  attachLiquidationEventMarksPrimitive, type LiquidationEventMarksPrimitiveContext,
} from './liquidationEventMarksPrimitive.ts'

let checks = 0
function check(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(`FAIL: ${message}`); checks += 1 }
const eq = (actual: unknown, expected: unknown, message: string): void => check(actual === expected, `${message} (expected ${String(expected)}, got ${String(actual)})`)
const same = (actual: unknown, expected: unknown, message: string): void => eq(JSON.stringify(actual), JSON.stringify(expected), message)
const close = (actual: number, expected: number, message: string): void => check(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-9, `${message} (expected ${expected}, got ${actual})`)

const T0 = 1_700_000_040_000, MIN = 60_000, THRESHOLD = 100_000, LABEL_THRESHOLD = 5_000_000, BAR_SPACING = 40, PANE_WIDTH = 400, PANE_HEIGHT = 200
const settings = DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS
const mark = (price: number, side: LiquidationEventMark['side'] = 'long', notional = 100_000, time = T0): LiquidationEventMark => ({ time, price, side, notional, size: 1 })
const ten = mark(42_000, 'long', 1_000_000), big = mark(42_000, 'short', 6_200_000)
const escapee = mark(42_250.5, 'short', THRESHOLD, T0 + MIN)

function createCanvas() {
  const state = {
    fills: [] as { x: number; y: number; w: number; h: number; color: string; alpha: number }[],
    texts: [] as { text: string; x: number; y: number; color: string; alpha: number; font: string; baseline: string }[],
    clips: [] as number[][], saves: 0, restores: 0, globalAlpha: 1, fillStyle: '', font: '', textBaseline: '',
  }
  const canvas = {
    get globalAlpha() { return state.globalAlpha }, set globalAlpha(value: number) { state.globalAlpha = value },
    get fillStyle() { return state.fillStyle }, set fillStyle(value: string) { state.fillStyle = value },
    get font() { return state.font }, set font(value: string) { state.font = value },
    get textBaseline() { return state.textBaseline }, set textBaseline(value: string) { state.textBaseline = value },
    save() { state.saves += 1 }, restore() { state.restores += 1; state.globalAlpha = 1 },
    beginPath() {}, rect(x: number, y: number, w: number, h: number) { state.clips.push([x, y, w, h]) }, clip() {},
    fillRect(x: number, y: number, w: number, h: number) { state.fills.push({ x, y, w, h, color: state.fillStyle, alpha: state.globalAlpha }) },
    fillText(text: string, x: number, y: number) { state.texts.push({ text, x, y, color: state.fillStyle, alpha: state.globalAlpha, font: state.font, baseline: state.textBaseline }) },
    measureText(text: string) { const px = Number.parseFloat(state.font) || 11; return { width: text.length * px * 0.6 } },
  }
  return { canvas, state }
}

interface HarnessOptions {
  readonly settings?: unknown; readonly minNotionalUsd?: number; readonly labelThresholdUsd?: number; readonly barSpacing?: number
  readonly xByTime?: (seconds: number) => number | null; readonly yByPrice?: (price: number) => number | null
  readonly width?: number; readonly height?: number; readonly hRatio?: number; readonly vRatio?: number
}
function makeHarness(getMarks: () => readonly LiquidationEventMark[], options: HarnessOptions = {}) {
  const { canvas, state } = createCanvas(), requestedTimes: number[] = [], requestedPrices: number[] = []
  let primitive: { paneViews?(): readonly { zOrder?(): string; renderer(): { draw(target: never): void } | null }[]; attached?(param: unknown): void } | undefined
  let updates = 0, attaches = 0, detaches = 0
  const barSpacing = options.barSpacing === undefined ? BAR_SPACING : options.barSpacing
  const xByTime = options.xByTime ?? ((seconds: number) => 100 + ((seconds * 1000 - T0) / MIN) * (Number.isFinite(barSpacing) && barSpacing > 0 ? barSpacing : BAR_SPACING))
  const timeScale = { options: () => ({ barSpacing }), timeToCoordinate: (seconds: number) => { requestedTimes.push(seconds); return xByTime(seconds) } }
  const chart = { timeScale: () => timeScale }
  const series = {
    priceToCoordinate: (price: number) => { requestedPrices.push(price); return (options.yByPrice ?? ((value: number) => (50_000 - value) / 50))(price) },
    attachPrimitive(candidate: unknown) { attaches += 1; primitive = candidate as typeof primitive },
    detachPrimitive() { detaches += 1 },
  }
  const context = (): LiquidationEventMarksPrimitiveContext => ({ marks: getMarks(), ...(options.settings === undefined ? {} : { settings: options.settings }), ...(options.minNotionalUsd === undefined ? {} : { minNotionalUsd: options.minNotionalUsd }), ...(options.labelThresholdUsd === undefined ? {} : { labelThresholdUsd: options.labelThresholdUsd }) })
  const handle = attachLiquidationEventMarksPrimitive(series as never, context)
  const attach = () => { primitive?.attached?.({ chart, series, requestUpdate: () => { updates += 1 } }) }
  const draw = () => {
    state.fills.length = 0; state.texts.length = 0; state.clips.length = 0; state.saves = 0; state.restores = 0; state.globalAlpha = 1; state.fillStyle = ''; state.font = ''; state.textBaseline = ''
    const width = options.width ?? PANE_WIDTH, height = options.height ?? PANE_HEIGHT, hRatio = options.hRatio ?? 1, vRatio = options.vRatio ?? 1
    let spaces = 0
    const target = { useBitmapCoordinateSpace<T>(fn: (scope: { context: unknown; mediaSize: { width: number; height: number }; bitmapSize: { width: number; height: number }; horizontalPixelRatio: number; verticalPixelRatio: number }) => T): T { spaces += 1; return fn({ context: canvas, mediaSize: { width, height }, bitmapSize: { width: width * hRatio, height: height * vRatio }, horizontalPixelRatio: hRatio, verticalPixelRatio: vRatio }) } }
    primitive?.paneViews?.()[0]?.renderer?.()?.draw(target as never)
    return { spaces, state }
  }
  return {
    handle, draw, attach, requestedTimes, requestedPrices, state,
    get primitive() { return primitive }, get updates() { return updates }, get attaches() { return attaches }, get detaches() { return detaches },
  }
}

// Lifecycle: attach, z-order, requestUpdate, idempotent dispose and no stale paint after disposal.
{
  let marks: readonly LiquidationEventMark[] = [ten]
  const h = makeHarness(() => marks)
  eq(h.attaches, 1, 'attaches the primitive to the candle price series')
  eq(h.draw().state.fills.length, 0, 'an unattached primitive paints nothing safely')
  h.attach()
  const view = h.primitive?.paneViews?.()[0]
  eq(view?.zOrder?.(), 'top', 'primitive z-order paints above candles and below the DOM drawing overlay')
  eq(h.draw().state.fills.length, 1, 'attached primitive paints live marks')
  h.handle.update(); eq(h.updates, 1, 'update requests one chart repaint')
  marks = []; h.handle.update(); eq(h.updates, 2, 'context changes request repaint'); eq(h.draw().state.fills.length, 0, 'renderer reads the context getter instead of caching marks')
  marks = [ten]; h.handle.update(); eq(h.updates, 3, 'updated marks request repaint'); eq(h.draw().state.fills.length, 1, 'updated context is painted on the next draw')
  h.handle.dispose(); eq(h.detaches, 1, 'dispose detaches from the series')
  h.handle.dispose(); eq(h.detaches, 1, 'dispose is idempotent')
  h.handle.update(); eq(h.updates, 3, 'disposed handle ignores later updates')
  eq(h.draw().state.fills.length, 0, 'disposed primitive paints nothing')
}

// Mark coordinates: candle-column centering, raw price, LL-4B length/thickness/opacity and semantic colors.
{
  const h = makeHarness(() => [ten, escapee]); h.attach()
  const shot = h.draw()
  same(h.requestedTimes, [T0 / 1000, (T0 + MIN) / 1000], 'timeToCoordinate receives raw mark time in UTC seconds in input order')
  same(h.requestedPrices, [42_000, 42_250.5], 'priceToCoordinate receives the raw execution price, never clamped or rebased')
  eq(shot.state.fills.length, 2, 'one horizontal mark per event with no merging')
  const [first, second] = shot.state.fills
  same([first.x, first.y, first.w, first.h, first.color], [82.5, 158, 35, 4, LIQUIDATION_EVENT_MARK_LONG_COLOR], 'long 10× mark stays centered in its candle column with exact semantic color')
  close(first.alpha, liquidationEventMarkOpacity(ten.notional, THRESHOLD), 'long mark opacity matches the LL-4B log scale')
  eq(first.w, liquidationEventMarkLengthFactor(ten.notional, THRESHOLD) * BAR_SPACING, 'length is the LL-4B factor × current candle width')
  eq(first.h, liquidationEventMarkThicknessPx(ten.notional, THRESHOLD), 'thickness is the LL-4B px value')
  same([second.x, second.y, second.w, second.h, second.color], [135, 153.99, 10, 2, LIQUIDATION_EVENT_MARK_SHORT_COLOR], 'short anchor mark stays centered in its later candle column with exact semantic color')
  close(second.alpha, 0.55, 'anchor mark opacity matches the LL-4B base opacity')
  same([shot.state.clips, shot.state.saves, shot.state.restores], [[[0, 0, PANE_WIDTH, PANE_HEIGHT]], 1, 1], 'drawing clips to the pane bitmap and restores canvas state')
  eq(shot.state.texts.length, 0, 'marks below the persisted label threshold draw no labels')
}

// No aggregation/stacking: duplicate events stay independent marks; labels use the LL-4B formatter and guard collisions.
{
  const h = makeHarness(() => [big, big, ten]); h.attach()
  const shot = h.draw()
  eq(shot.state.fills.length, 3, 'duplicate events in one candle/price stay three separate marks')
  same(shot.state.fills.map((fill) => fill.color), ['#22C55E', '#22C55E', '#EF4444'], 'colors follow each events side')
  same(shot.state.fills.map((fill) => fill.x + fill.w / 2), [100, 100, 100], 'duplicate marks share the exact candle-column center')
  const bigWidth = liquidationEventMarkLengthFactor(big.notional, THRESHOLD) * BAR_SPACING
  eq(shot.state.texts.length, 1, 'colliding duplicate labels are skipped instead of stacked')
  const label = shot.state.texts[0]
  eq(label.text, '$6.2M', 'eligible mark label uses the LL-4B compact USD formatter')
  close(label.x, 100 + bigWidth / 2 + LIQUIDATION_EVENT_MARKS_LABEL_GAP_PX, 'label sits at the stem end plus the gap')
  close(label.y, 160, 'label centers vertically on its mark')
  same([label.color, label.alpha, label.font, label.baseline], ['#22C55E', 1, `${LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX}px sans-serif`, 'middle'], 'label carries semantic color, full opacity and fixed typography')
}

// Label threshold boundary, custom persisted thresholds and invalid settings fallback.
{
  const exact = makeHarness(() => [mark(42_100, 'long', LABEL_THRESHOLD)]); exact.attach()
  same(exact.draw().state.texts.map((text) => text.text), ['$5M'], 'label threshold is inclusive at exactly labelThresholdUsd')
  const below = makeHarness(() => [mark(42_100, 'long', LABEL_THRESHOLD - 1)]); below.attach()
  eq(below.draw().state.texts.length, 0, 'a mark one dollar below the label threshold draws no label')
  const customSettings = makeHarness(() => [mark(42_100, 'short', 1_000_000)], { settings: { ...settings, minNotionalUsd: 250_000, labelThresholdUsd: 1_000_000 } }); customSettings.attach()
  const custom = customSettings.draw()
  same(custom.state.texts.map((text) => text.text), ['$1M'], 'saved settings drive the label threshold')
  eq(custom.state.fills[0].w, liquidationEventMarkLengthFactor(1_000_000, 250_000) * BAR_SPACING, 'saved minNotionalUsd anchors the length scale')
  eq(custom.state.fills[0].h, liquidationEventMarkThicknessPx(1_000_000, 250_000), 'saved minNotionalUsd anchors the thickness scale')
  close(custom.state.fills[0].alpha, liquidationEventMarkOpacity(1_000_000, 250_000), 'saved minNotionalUsd anchors the opacity scale')
  const direct = makeHarness(() => [mark(42_100, 'short', 1_000_000)], { minNotionalUsd: 250_000, labelThresholdUsd: 1_000_000 }); direct.attach()
  same(direct.draw().state, custom.state, 'direct minNotionalUsd/labelThresholdUsd context matches sanitized settings')
  const invalid = makeHarness(() => [ten], { settings: { minNotionalUsd: Number.NaN, labelThresholdUsd: Number.NaN, showLong: 'yes' } }); invalid.attach()
  const fallback = invalid.draw()
  same([fallback.state.fills[0].w, fallback.state.fills[0].h, fallback.state.fills[0].alpha, fallback.state.texts.length], [35, 4, 0.77, 0], 'malformed settings fall back to the persisted defaults')
}

// Pixel ratios scale bitmap geometry, typography and clipping deterministically.
{
  const h = makeHarness(() => [ten, big], { hRatio: 2, vRatio: 2 }); h.attach()
  const shot = h.draw()
  const width = liquidationEventMarkLengthFactor(big.notional, THRESHOLD) * BAR_SPACING * 2
  same([shot.state.fills.length, shot.state.clips[0]], [2, [0, 0, PANE_WIDTH * 2, PANE_HEIGHT * 2]], 'bitmap coordinates scale by device pixel ratio')
  close(shot.state.fills[0].x, (100 - 17.5) * 2, 'mark left edge scales horizontally around the column center')
  close(shot.state.fills[0].w, 70, 'mark length scales with horizontal pixel ratio')
  close(shot.state.fills[0].h, 8, 'mark thickness scales with vertical pixel ratio')
  const label = shot.state.texts[0]
  close(label.x, 200 + width / 2 + LIQUIDATION_EVENT_MARKS_LABEL_GAP_PX * 2, 'label gap scales with horizontal pixel ratio')
  eq(label.font, `${LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX * 2}px sans-serif`, 'label font scales with vertical pixel ratio')
}

// Clipping and visibility guard: off-pane marks/labels skipped safely, edge labels flip/clamp inside the pane.
{
  const offPane = makeHarness(() => [mark(55_000, 'long', 1_000_000), mark(39_000, 'short', 1_000_000)]); offPane.attach()
  const offShot = offPane.draw()
  same([offShot.state.fills.length, offShot.state.texts.length, offPane.requestedPrices], [0, 0, [55_000, 39_000]], 'off-pane marks are queried at raw price but clipped out without drawing')
  const rightEdge = makeHarness(() => [big], { xByTime: () => 380 }); rightEdge.attach()
  const edgeShot = rightEdge.draw()
  const bigWidth = liquidationEventMarkLengthFactor(big.notional, THRESHOLD) * BAR_SPACING, textWidth = '$6.2M'.length * LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX * 0.6
  eq(edgeShot.state.fills.length, 1, 'a mark whose column center is inside the pane still paints')
  close(edgeShot.state.texts[0].x, 380 - bigWidth / 2 - LIQUIDATION_EVENT_MARKS_LABEL_GAP_PX - textWidth, 'a right-edge label flips to the left of its stem to stay inside the pane')
  const clamp = makeHarness(() => [big], { width: 60, xByTime: () => 30 }); clamp.attach()
  close(clamp.draw().state.texts[0].x, 60 - textWidth, 'a label that fits neither side clamps inside the pane')
  const high = makeHarness(() => [mark(49_900, 'long', 6_200_000)]); high.attach()
  close(high.draw().state.texts[0].y, LIQUIDATION_EVENT_MARKS_LABEL_FONT_PX / 2, 'a top-edge label clamps vertically inside the pane')
  const offColumn = makeHarness(() => [big], { xByTime: () => -5 }); offColumn.attach()
  eq(offColumn.draw().state.fills.length, 0, 'a mark whose candle column center is outside the pane is clipped out')
}

// Malformed inputs, empty marks, invalid scales and zero-size panes stay deterministic and safe.
{
  const badMarks = [null, { time: Number.NaN, price: 42_000, side: 'long', notional: 1_000_000, size: 1 }, { time: T0, price: Number.NaN, side: 'short', notional: 1_000_000, size: 1 }, { time: T0, price: 0, side: 'long', notional: 1_000_000, size: 1 }, { time: T0, price: 42_000, side: 'bogus', notional: 1_000_000, size: 1 }, ten] as unknown as LiquidationEventMark[]
  const h = makeHarness(() => badMarks); h.attach(); const shot = h.draw()
  same([shot.state.fills.length, h.requestedPrices, shot.state.texts.length], [1, [42_000], 0], 'malformed marks are skipped safely without touching valid marks')
  const nanNotional = makeHarness(() => [mark(42_000, 'long', Number.NaN)]); nanNotional.attach(); const nanShot = nanNotional.draw()
  same([nanShot.state.fills[0].w, nanShot.state.fills[0].h, nanShot.state.fills[0].alpha, nanShot.state.texts.length], [10, 2, 0.55, 0], 'malformed notional resolves to LL-4B anchor geometry without labels')
  const empty = makeHarness(() => []); empty.attach(); eq(empty.draw().spaces, 0, 'empty marks return before allocating canvas space')
  const broken = makeHarness(() => null as never); broken.attach(); const brokenShot = broken.draw()
  same([brokenShot.state.fills.length, brokenShot.spaces], [0, 0], 'malformed mark container is ignored safely')
  for (const barSpacing of [0, -10, Number.NaN]) { const badScale = makeHarness(() => [ten], { barSpacing }); badScale.attach(); same([badScale.draw().state.fills.length, badScale.requestedPrices.length], [0, 0], `invalid barSpacing ${String(barSpacing)} skips drawing safely`) }
  const noTime = makeHarness(() => [big], { xByTime: () => null }); noTime.attach(); const noTimeShot = noTime.draw()
  same([noTimeShot.state.fills.length, noTimeShot.state.texts.length], [0, 0], 'unmapped time coordinate skips mark and label safely')
  const noPrice = makeHarness(() => [big], { yByPrice: () => null }); noPrice.attach(); const noPriceShot = noPrice.draw()
  same([noPriceShot.state.fills.length, noPriceShot.state.texts.length], [0, 0], 'missing price scale skips mark and label safely')
  const zeroPane = makeHarness(() => [ten], { width: 0 }); zeroPane.attach(); const zeroShot = zeroPane.draw()
  same([zeroShot.state.fills.length, zeroShot.spaces], [0, 1], 'zero-size pane allocates no draws and stays safe')
}

// Import and runtime purity.
// @ts-expect-error Node built-in types are outside the browser typecheck
const { readFileSync } = await import('node:fs')
const source = readFileSync(new URL('./liquidationEventMarksPrimitive.ts', import.meta.url), 'utf8')
const runtimeSpecifiers = [...new Set([...source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]))].sort()
same(runtimeSpecifiers, ['../layers/liquidations/eventMarks.ts', '../layers/liquidations/eventMarksGeometry.ts'], 'primitive runtime imports only the existing Event Marks settings model and LL-4B geometry')
check(/^import type \{[^}]*\} from 'lightweight-charts'$/m.test(source), 'chart library import is type-only')
check(!/\b(?:document|window|localStorage|sessionStorage|fetch|WebSocket)\b/.test(source), 'primitive has no DOM, storage or runtime side effects')
check(!/from\s*['"](?:react|react-dom|ccxt|fancy-canvas|lightweight-charts)['"]/.test(source.replace(/^import type .*$/gm, '')), 'primitive has no React, CCXT or runtime chart imports')
check(source.includes('requestUpdate') && source.includes('detachPrimitive') && source.includes('dispose('), 'primitive exposes update/requestUpdate and detach/dispose lifecycle')
console.log(`PASS: liquidation event marks primitive checks (${checks} assertions)`)
