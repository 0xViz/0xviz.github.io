/** Deterministic indicator presentation schema checks: palette defaults, all seven modules, sanitizing and purity. */
// @ts-ignore project test harness lacks @types/node declarations
import { readFileSync } from 'node:fs'
import {
  DEFAULT_INDICATOR_LINE_STYLE, DEFAULT_INDICATOR_LINE_WIDTH, INDICATOR_LINE_STYLES, INDICATOR_LINE_WIDTHS,
  INDICATOR_PRESENTATION_IDS, INDICATOR_PRESENTATION_PALETTE, INDICATOR_PRESENTATION_ROLE_DEFAULTS,
  getIndicatorPresentationDefaults, isIndicatorPresentationId, requireIndicatorPresentationDefaults,
  sanitizeIndicatorPresentation, type IndicatorPresentation,
} from './indicatorPresentation.ts'

let checks = 0
function check(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(`FAIL: ${message}`); checks += 1 }
const equal = (actual: unknown, expected: unknown, message: string): void => check(actual === expected, `${message} (expected ${String(expected)}, got ${String(actual)})`)
const same = (actual: unknown, expected: unknown, message: string): void => equal(JSON.stringify(actual), JSON.stringify(expected), message)

const primary = { color: '#D4D4D4', opacity: 100, lineWidth: 1, lineStyle: 'solid' }
const secondary = { color: '#A3A3A3', opacity: 70, lineWidth: 1, lineStyle: 'solid' }
const fill = { color: '#A3A3A3', opacity: 25 }

// Palette, roles and stroke domains match the recorded 0xDeck references.
same(INDICATOR_PRESENTATION_PALETTE, { light: '#D4D4D4', medium: '#A3A3A3', dark: '#737373', subtle: '#525252' }, 'neutral grayscale palette matches the reference')
same(INDICATOR_PRESENTATION_ROLE_DEFAULTS, {
  primaryLine: { color: '#D4D4D4', opacity: 100 },
  secondaryLine: { color: '#A3A3A3', opacity: 70 },
  fill: { color: '#A3A3A3', opacity: 25 },
}, 'primary, secondary and fill roles carry the reference defaults')
same(INDICATOR_LINE_WIDTHS, [1, 2, 3, 4], 'line widths expose the reference domain'); equal(DEFAULT_INDICATOR_LINE_WIDTH, 1, 'default line width is 1')
same(INDICATOR_LINE_STYLES, ['solid', 'dotted'], 'stroke styles expose Line and Dot only'); equal(DEFAULT_INDICATOR_LINE_STYLE, 'solid', 'default stroke style is solid')

// Installed seven IDs only.
same(INDICATOR_PRESENTATION_IDS, ['cvd', 'ema', 'order-book-imbalance', 'rolling-vwap', 'rolling-vwap-distance', 'rsi', 'time-based-vwap'], 'presentation schema covers the seven installed indicators only')
check(INDICATOR_PRESENTATION_IDS.every((id) => isIndicatorPresentationId(id)) && !isIndicatorPresentationId('unknown') && !isIndicatorPresentationId('') && !isIndicatorPresentationId(7), 'ID guard accepts the seven installed indicators and rejects anything else')

// Stable defaults for every module.
const cvd = { kind: 'generic', id: 'cvd', placement: 'pane', line: primary }
const ema = { kind: 'generic', id: 'ema', placement: 'overlay', line: primary }
const obi = { kind: 'generic', id: 'order-book-imbalance', placement: 'pane', line: primary }
const rsi = { kind: 'rsi', id: 'rsi', placement: 'pane', line: primary, thresholdGlow: true }
const rollingVwap = { kind: 'rolling-vwap', id: 'rolling-vwap', placement: 'overlay', center: primary }
const timeBasedVwap = {
  kind: 'time-based-vwap', id: 'time-based-vwap', placement: 'overlay',
  series: { vwap: primary, upper: secondary, lower: secondary }, bandFill: fill,
}
const distance = {
  kind: 'rolling-vwap-distance', id: 'rolling-vwap-distance', placement: 'pane', line: primary,
  upperLevelPercent: 1, lowerLevelPercent: -1, thresholdGlow: true,
}
same(getIndicatorPresentationDefaults('cvd'), cvd, 'CVD uses the generic pane fallback')
same(getIndicatorPresentationDefaults('ema'), ema, 'EMA uses the generic overlay fallback')
same(getIndicatorPresentationDefaults('order-book-imbalance'), obi, 'Order Book Imbalance uses the generic pane fallback')
same(getIndicatorPresentationDefaults('rsi'), rsi, 'RSI defaults thresholdGlow true with its pane line')
same(getIndicatorPresentationDefaults('rolling-vwap'), rollingVwap, 'Rolling VWAP defaults its center line style')
same(getIndicatorPresentationDefaults('time-based-vwap'), timeBasedVwap, 'Time-Based VWAP defaults the existing three series and band fill')
same(getIndicatorPresentationDefaults('rolling-vwap-distance'), distance, 'Rolling VWAP Distance defaults signed +1/-1 thresholds, glow, line and pane')
const firstDefaults = getIndicatorPresentationDefaults('time-based-vwap'), secondDefaults = getIndicatorPresentationDefaults('time-based-vwap')
check(firstDefaults !== secondDefaults && firstDefaults?.kind === 'time-based-vwap' && secondDefaults?.kind === 'time-based-vwap'
  && firstDefaults.series !== secondDefaults.series && firstDefaults.series.vwap !== secondDefaults.series.vwap && firstDefaults.bandFill !== secondDefaults.bandFill,
  'each defaults call returns fresh nested objects')

// Unknown IDs are rejected by every lookup helper.
same(getIndicatorPresentationDefaults('unknown'), undefined, 'unknown indicator has no defaults')
same(sanitizeIndicatorPresentation('unknown', { line: { color: '#FFFFFF' } }), undefined, 'sanitizer rejects unknown indicator IDs')
let threwUnknown = false
try { requireIndicatorPresentationDefaults('unknown') } catch { threwUnknown = true }
check(threwUnknown, 'required defaults throw for unknown indicator IDs')
same(requireIndicatorPresentationDefaults('rsi'), rsi, 'required defaults return the known indicator record')

// Generic defaults sanitize field by field and ignore unknown keys.
same(sanitizeIndicatorPresentation('ema', { line: { color: 'red', opacity: 101, lineWidth: 5, lineStyle: 'dashed' }, extra: true }), ema, 'invalid generic style falls back to defaults and unknown keys are dropped')
const customLine = { color: '#123456', opacity: 0, lineWidth: 4, lineStyle: 'dotted' }
same(sanitizeIndicatorPresentation('cvd', { line: customLine }), { ...cvd, line: customLine }, 'valid generic overrides (including 0% opacity) are kept')
same(sanitizeIndicatorPresentation('order-book-imbalance', { line: { color: '#fff', opacity: -1, lineWidth: 2.5, lineStyle: 'solid' } }), { ...obi, line: { ...primary, lineStyle: 'solid' } }, 'short colors, out-of-range opacity and fractional widths are rejected')

// RSI thresholdGlow is boolean-only and defaults on.
same(sanitizeIndicatorPresentation('rsi', { line: { color: '#112233' }, thresholdGlow: false }), { ...rsi, line: { ...primary, color: '#112233' }, thresholdGlow: false }, 'RSI accepts explicit false glow with a valid line override')
same(sanitizeIndicatorPresentation('rsi', { line: { opacity: -1 }, thresholdGlow: 'false' }), rsi, 'invalid RSI glow and opacity values fall back to defaults')

// Time-Based VWAP per-series styles and band fill.
const savedSeries = {
  vwap: { color: '#101010', opacity: 80, lineWidth: 2, lineStyle: 'solid' },
  upper: { color: '#A3A3A3', opacity: 70, lineWidth: 1, lineStyle: 'dotted' },
  lower: { color: '#A3A3A3', opacity: 70, lineWidth: 3, lineStyle: 'solid' },
}
same(sanitizeIndicatorPresentation('time-based-vwap', {
  series: { vwap: { color: '#101010', opacity: 80, lineWidth: 2 }, upper: { lineStyle: 'dotted' }, lower: { lineWidth: 3 }, previousUpper1: { color: '#FFFFFF' } },
  bandFill: { color: '#202020', opacity: 10 }, extra: true,
}), { ...timeBasedVwap, series: savedSeries, bandFill: { color: '#202020', opacity: 10 } }, 'Time-Based VWAP sanitizes its three existing series, drops unknown keys and keeps a valid band fill')
same(sanitizeIndicatorPresentation('time-based-vwap', { series: 'bad', bandFill: { color: 'nope', opacity: 120 } }), timeBasedVwap, 'malformed VWAP series and fill values fall back to defaults')

// Rolling VWAP center style.
same(sanitizeIndicatorPresentation('rolling-vwap', { center: { color: 'bad', lineWidth: 2, lineStyle: 'dotted' } }), { ...rollingVwap, center: { ...primary, lineWidth: 2, lineStyle: 'dotted' } }, 'Rolling VWAP sanitizes the center style and falls back per invalid field')

// Rolling VWAP Distance signed thresholds, glow, line and pane defaults.
same(sanitizeIndicatorPresentation('rolling-vwap-distance', {
  line: { lineWidth: 3, lineStyle: 'dotted' }, upperLevelPercent: 2.5, lowerLevelPercent: -2.5, thresholdGlow: false,
}), { ...distance, line: { ...primary, lineWidth: 3, lineStyle: 'dotted' }, upperLevelPercent: 2.5, lowerLevelPercent: -2.5, thresholdGlow: false }, 'Rolling VWAP Distance keeps valid signed levels, glow and line overrides')
same(sanitizeIndicatorPresentation('rolling-vwap-distance', { upperLevelPercent: -1, lowerLevelPercent: -2, thresholdGlow: 'off' }), distance, 'unanchored distance levels and invalid glow fall back to +1/-1 and true')
same(sanitizeIndicatorPresentation('rolling-vwap-distance', { upperLevelPercent: Number.NaN, lowerLevelPercent: -2 }), { ...distance, lowerLevelPercent: -2 }, 'invalid distance level falls back per field while the valid signed level is kept')

// Non-object payloads return defaults rather than throwing.
for (const malformed of [null, 'bad', 42, []]) same(sanitizeIndicatorPresentation('rsi', malformed), rsi, `malformed payload ${String(malformed)} returns defaults`)

// Module stays pure, stateless and free of UI/chart/exchange dependencies.
const source = readFileSync(new URL('./indicatorPresentation.ts', import.meta.url), 'utf8')
check(!/(?:from|import\()\s*['"](?:lightweight-charts|react|ccxt)/i.test(source), 'presentation module has no lightweight-charts, React or CCXT imports')
check(!/\b(?:localStorage|sessionStorage|window|document)\b/.test(source), 'presentation module has no storage or DOM access')

const allDefaults: readonly IndicatorPresentation[] = INDICATOR_PRESENTATION_IDS.map((id) => requireIndicatorPresentationDefaults(id))
const resolvedIds = new Set(allDefaults.map((entry) => entry.id))
check(allDefaults.length === 7 && resolvedIds.size === 7 && INDICATOR_PRESENTATION_IDS.every((id) => resolvedIds.has(id)) && allDefaults.every((entry) => entry.placement === (entry.id === 'ema' || entry.id === 'rolling-vwap' || entry.id === 'time-based-vwap' ? 'overlay' : 'pane')), 'every installed indicator resolves once with a placement matching its module contract')
console.log(`PASS: indicator presentation checks (${checks} assertions)`)
