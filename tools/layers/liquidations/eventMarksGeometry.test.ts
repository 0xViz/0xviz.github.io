/** Deterministic checks for the pure Liquidation Event Marks geometry and amount-label model (LL-4B). */
import { DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS, LIQUIDATION_EVENT_MARK_LOG_DECADES, type LiquidationEventMark } from './eventMarks.ts'
import {
  LIQUIDATION_EVENT_MARK_BASE_OPACITY, LIQUIDATION_EVENT_MARK_LENGTH_GAIN, LIQUIDATION_EVENT_MARK_LONG_COLOR,
  LIQUIDATION_EVENT_MARK_MIN_LENGTH_FACTOR, LIQUIDATION_EVENT_MARK_MIN_THICKNESS_PX, LIQUIDATION_EVENT_MARK_OPACITY_GAIN,
  LIQUIDATION_EVENT_MARK_SHORT_COLOR, LIQUIDATION_EVENT_MARK_THICKNESS_GAIN_PX, formatLiquidationEventMarkNotional,
  liquidationEventMarkGeometry, liquidationEventMarkHasLabel, liquidationEventMarkLabel, liquidationEventMarkLengthFactor,
  liquidationEventMarkOpacity, liquidationEventMarkScale, liquidationEventMarkThicknessPx, liquidationEventMarksGeometry,
} from './eventMarksGeometry.ts'

let checks = 0
function check(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(`FAIL: ${message}`); checks += 1 }
const eq = (actual: unknown, expected: unknown, message: string): void => check(actual === expected, `${message} (expected ${String(expected)}, got ${String(actual)})`)
const same = (actual: unknown, expected: unknown, message: string): void => eq(JSON.stringify(actual), JSON.stringify(expected), message)
const close = (actual: number, expected: number, message: string): void => check(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-9, `${message} (expected ${expected}, got ${actual})`)

const T0 = 1_700_000_040_000, MIN = 60_000, THRESHOLD = 100_000
const settings = DEFAULT_LIQUIDATION_EVENT_MARKS_SETTINGS
const anchor = { logDecades: 0, lengthFactor: LIQUIDATION_EVENT_MARK_MIN_LENGTH_FACTOR, thicknessPx: LIQUIDATION_EVENT_MARK_MIN_THICKNESS_PX, opacity: LIQUIDATION_EVENT_MARK_BASE_OPACITY }

// Log-scale anchoring and formulas.
same(liquidationEventMarkScale(THRESHOLD, THRESHOLD), anchor, 'the persisted filter threshold anchors length, thickness and opacity')
const three = liquidationEventMarkScale(3 * THRESHOLD, THRESHOLD)
close(three.logDecades, Math.log10(3), 'log decades follow log10(notional / threshold)')
close(three.lengthFactor, LIQUIDATION_EVENT_MARK_MIN_LENGTH_FACTOR + LIQUIDATION_EVENT_MARK_LENGTH_GAIN * Math.log10(3) / LIQUIDATION_EVENT_MARK_LOG_DECADES, 'length grows linearly in log decades across the two-decade scale')
close(three.thicknessPx, LIQUIDATION_EVENT_MARK_MIN_THICKNESS_PX + LIQUIDATION_EVENT_MARK_THICKNESS_GAIN_PX * Math.log10(3), 'thickness grows 2 px per log decade up to the cap')
close(three.opacity, LIQUIDATION_EVENT_MARK_BASE_OPACITY + LIQUIDATION_EVENT_MARK_OPACITY_GAIN * Math.log10(3), 'opacity grows 0.22 per log decade')
close(liquidationEventMarkLengthFactor(10 * THRESHOLD, THRESHOLD), 0.875, 'length reaches half the range at ten times the threshold')
eq(liquidationEventMarkThicknessPx(10 * THRESHOLD, THRESHOLD), 4, 'thickness reaches 4 px at ten times the threshold')
close(liquidationEventMarkOpacity(10 * THRESHOLD, THRESHOLD), 0.77, 'opacity reaches 77 % at ten times the threshold')
close(liquidationEventMarkLengthFactor(100 * THRESHOLD, THRESHOLD), 1.5, 'length reaches the 1.5× cap at one hundred times the threshold')
eq(liquidationEventMarkThicknessPx(100 * THRESHOLD, THRESHOLD), 6, 'thickness reaches the 6 px cap at one hundred times the threshold')
close(liquidationEventMarkOpacity(100 * THRESHOLD, THRESHOLD), 0.99, 'opacity reaches 99 % at one hundred times the threshold')
same([liquidationEventMarkLengthFactor(1000 * THRESHOLD, THRESHOLD), liquidationEventMarkThicknessPx(1000 * THRESHOLD, THRESHOLD), liquidationEventMarkOpacity(1000 * THRESHOLD, THRESHOLD), liquidationEventMarkOpacity(1e12, THRESHOLD)], [1.5, 6, 1, 1], 'scale channels clamp at 1.5×, 6 px and 100 % above the two-decade anchor')
same([0, 50_000, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY].map((notional) => liquidationEventMarkScale(notional, THRESHOLD)), Array.from({ length: 6 }, () => anchor), 'sub-threshold and malformed notionals resolve safely to the anchor scale')
same([0, -1, Number.NaN, Number.POSITIVE_INFINITY].map((threshold) => liquidationEventMarkScale(THRESHOLD, threshold)), Array.from({ length: 4 }, () => anchor), 'invalid thresholds resolve safely to the anchor scale')

// Bounds, monotonicity and anchor independence.
const ratios = [1, 2, 3, 9.9, 10, 30, 99, 100, 1_000, 1e9]
const ordered = ratios.map((ratio) => liquidationEventMarkScale(ratio * THRESHOLD, THRESHOLD))
for (const scale of ordered) {
  check(scale.lengthFactor >= 0.25 && scale.lengthFactor <= 1.5, 'length factor stays within 0.25×–1.5× candle width')
  check(scale.thicknessPx >= 2 && scale.thicknessPx <= 6, 'thickness stays within 2–6 px')
  check(scale.opacity >= 0.55 && scale.opacity <= 1, 'opacity stays within 55 %–100 %')
}
for (let index = 1; index < ordered.length; index += 1) {
  const previous = ordered[index - 1], current = ordered[index]
  check(current.lengthFactor >= previous.lengthFactor && current.thicknessPx >= previous.thicknessPx && current.opacity >= previous.opacity, `scale channels are non-decreasing at ratio ${ratios[index]}`)
}
check(ordered[1].lengthFactor > ordered[0].lengthFactor && ordered[2].thicknessPx > ordered[1].thicknessPx && ordered[3].opacity > ordered[2].opacity, 'length, thickness and opacity grow strictly with notional between bounds')
close(liquidationEventMarkLengthFactor(1_000_000, 100_000), liquidationEventMarkLengthFactor(10_000_000, 1_000_000), 'length depends on the notional ratio to the anchor, not on the anchor value')
close(liquidationEventMarkThicknessPx(2_500_000, 250_000), liquidationEventMarkThicknessPx(1_000_000, 100_000), 'thickness depends on the notional ratio to the anchor, not on the anchor value')
close(liquidationEventMarkOpacity(2_500_000, 250_000), liquidationEventMarkOpacity(1_000_000, 100_000), 'opacity depends on the notional ratio to the anchor, not on the anchor value')
check(liquidationEventMarkLengthFactor(1_000_000, 100_000) !== liquidationEventMarkLengthFactor(1_000_000, 1_000_000), 'the persisted minNotionalUsd anchor changes the scale of the same notional')

// Label eligibility boundary, compact USD formatting and invalid values.
same([liquidationEventMarkHasLabel(6_200_000, 5_000_000), liquidationEventMarkHasLabel(5_000_000, 5_000_000), liquidationEventMarkHasLabel(4_999_999.99, 5_000_000), liquidationEventMarkHasLabel(100_000, 0)], [true, true, false, true], 'labels are eligible at and above the threshold (inclusive) and from a zero threshold')
same([liquidationEventMarkHasLabel(Number.NaN, 5_000_000), liquidationEventMarkHasLabel(Number.POSITIVE_INFINITY, 5_000_000), liquidationEventMarkHasLabel(-6_000_000, 5_000_000), liquidationEventMarkHasLabel(6_000_000, Number.NaN), liquidationEventMarkHasLabel(6_000_000, Number.POSITIVE_INFINITY), liquidationEventMarkHasLabel(6_000_000, -1)], [false, false, false, false, false, false], 'malformed or negative label inputs never produce a label')
same([liquidationEventMarkLabel(6_200_000, 5_000_000), liquidationEventMarkLabel(5_000_000, 5_000_000), liquidationEventMarkLabel(4_999_999, 5_000_000), liquidationEventMarkLabel(Number.NaN, 5_000_000)], ['$6.2M', '$5M', null, null], 'label text is present only for eligible events')
same([
  formatLiquidationEventMarkNotional(6_200_000), formatLiquidationEventMarkNotional(6_000_000), formatLiquidationEventMarkNotional(10_000_000),
  formatLiquidationEventMarkNotional(100_000), formatLiquidationEventMarkNotional(12_500), formatLiquidationEventMarkNotional(950_000),
  formatLiquidationEventMarkNotional(999), formatLiquidationEventMarkNotional(1_000_000_000), formatLiquidationEventMarkNotional(6_200_000_000),
  formatLiquidationEventMarkNotional(0), formatLiquidationEventMarkNotional(-5), formatLiquidationEventMarkNotional(Number.NaN), formatLiquidationEventMarkNotional(Number.POSITIVE_INFINITY),
], ['$6.2M', '$6M', '$10M', '$100k', '$12.5k', '$950k', '$999', '$1B', '$6.2B', '$0', '$0', '$0', '$0'], 'compact USD formatting matches 0xDeck, strips trailing decimals and clamps invalid values to $0')

// Semantic colors and one-to-one raw-price geometry.
same([LIQUIDATION_EVENT_MARK_LONG_COLOR, LIQUIDATION_EVENT_MARK_SHORT_COLOR], ['#EF4444', '#22C55E'], 'semantic long/short colors stay fixed red/green')
const rawMarks: LiquidationEventMark[] = [
  { time: T0, price: 42_000, side: 'long', notional: 1_000_000, size: 2.5 },
  { time: T0, price: 42_000, side: 'long', notional: 1_000_000, size: 2.5 },
  { time: T0 + MIN, price: 42_250.5, side: 'short', notional: 6_200_000, size: 3 },
  { time: T0 + 2 * MIN, price: 50_000, side: 'long', notional: 100_000, size: 1 },
]
const geometries = liquidationEventMarksGeometry(rawMarks, settings)
eq(geometries.length, rawMarks.length, 'geometry keeps one mark per input event with no merging or stacking')
same(geometries.map((geometry) => [geometry.time, geometry.price, geometry.side]), rawMarks.map((mark) => [mark.time, mark.price, mark.side]), 'each mark keeps its containing candle column and raw execution price unchanged')
same(geometries[0], geometries[1], 'duplicate events in one candle stay independent marks')
same(geometries.map((geometry) => geometry.color), ['#EF4444', '#EF4444', '#22C55E', '#EF4444'], 'geometry carries the fixed semantic side colors')
same(geometries.map((geometry) => [geometry.lengthFactor, geometry.thicknessPx, geometry.opacity]), rawMarks.map((mark) => [liquidationEventMarkLengthFactor(mark.notional, settings.minNotionalUsd), liquidationEventMarkThicknessPx(mark.notional, settings.minNotionalUsd), liquidationEventMarkOpacity(mark.notional, settings.minNotionalUsd)]), 'geometry channels match the shared notional scale')
same(geometries.map((geometry) => geometry.label), [null, null, '$6.2M', null], 'geometry labels only marks at or above the persisted label threshold')
eq(geometries[3].price, 50_000, 'a raw price above the candle band is preserved, never clamped into the band')
same(liquidationEventMarksGeometry([], settings), [], 'empty mark input produces empty geometry')
const custom = liquidationEventMarkGeometry({ time: T0, price: 41_990, side: 'short', notional: 1_000_000, size: 2.5 }, { ...settings, minNotionalUsd: 250_000, labelThresholdUsd: 1_000_000 })
same([custom.label, custom.color, custom.thicknessPx > 2], ['$1M', '#22C55E', true], 'custom persisted thresholds drive the label boundary and geometry scale')

// Malformed geometry inputs stay finite and label-free while preserving raw price/time.
const malformed = liquidationEventMarkGeometry({ time: T0, price: 41_234.5, side: 'short', notional: Number.NaN, size: 1 }, settings)
same([malformed.lengthFactor, malformed.thicknessPx, malformed.opacity, malformed.label, malformed.price, malformed.time, malformed.color], [0.25, 2, 0.55, null, 41_234.5, T0, '#22C55E'], 'non-finite notional resolves to anchor geometry without losing raw price or time')
const negative = liquidationEventMarkGeometry({ time: T0, price: 41_234.5, side: 'long', notional: -500_000, size: 1 }, settings)
same([negative.lengthFactor, negative.thicknessPx, negative.opacity, negative.label, negative.color], [0.25, 2, 0.55, null, '#EF4444'], 'negative notional resolves safely to anchor geometry without a label')
const invalidSettings = liquidationEventMarkGeometry({ time: T0, price: 42_000, side: 'long', notional: 5_000_000, size: 1 }, { ...settings, minNotionalUsd: Number.NaN, labelThresholdUsd: Number.NaN })
same([invalidSettings.lengthFactor, invalidSettings.thicknessPx, invalidSettings.opacity, invalidSettings.label], [0.25, 2, 0.55, null], 'invalid settings values fall back safely to anchor geometry and no label')

// Import and runtime purity.
// @ts-expect-error Node built-in types are outside the browser typecheck
const { readFileSync } = await import('node:fs')
const source = readFileSync(new URL('./eventMarksGeometry.ts', import.meta.url), 'utf8')
const specifiers = [...new Set([...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]))].sort()
same(specifiers, ['../../../contracts/index.ts', './eventMarks.ts'], 'geometry module imports only shared contracts and the existing Event Marks model')
check(!/\b(?:document|window|localStorage|sessionStorage|fetch|WebSocket)\b/.test(source), 'geometry module has no DOM, storage or runtime side effects')
check(!/from\s*['"](?:lightweight-charts|react|ccxt|fancy-canvas)/i.test(source), 'geometry module has no chart, React or CCXT imports')
console.log(`PASS: event marks geometry checks (${checks} assertions)`)
