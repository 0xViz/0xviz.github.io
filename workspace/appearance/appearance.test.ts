/** Deterministic appearance checks: defaults, per-field precedence, legacy v1 compatibility, sanitization, persistence and chart token overrides. */
import { readFileSync } from 'node:fs'
import { chartColors } from '../../tools/candlestick/chartModel.ts'
import { createWorkspace } from '../core/index.ts'
import {
  APPEARANCE_VERSION, CANDLE_PART_KEYS, CANDLE_PARTS, DEFAULT_APPEARANCE, DEFAULT_CANDLE_OPACITY, DEFAULT_CANDLE_VISIBILITY, DEFAULT_THEME,
  THEMES, THEME_IDS, applyWorkspaceAppearance, normalizeColor, normalizeOpacity, normalizeOverrides, parseAppearanceSettings,
  readWorkspaceAppearance, resolveAppearance, serializeAppearanceSettings, setAppearanceTheme, type AppearanceState,
} from './index.ts'
let checks = 0
function check(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(`FAIL: ${message}`); checks += 1 }
const eq = (actual: unknown, expected: unknown, message: string) => check(actual === expected, `${message} (expected ${String(expected)}, got ${String(actual)})`)
const same = (actual: unknown, expected: unknown, message: string) => eq(JSON.stringify(actual), JSON.stringify(expected), message)

same(THEME_IDS, ['neutral', 'stone', 'mauve', 'taupe', 'olive', 'black', 'cream'], 'seven #7 themes are available')
eq(THEMES.length, 7, 'each theme has a label'); eq(DEFAULT_THEME, 'neutral', 'Neutral Dark stays the default theme')
const css = readFileSync(new URL('../../app/app.css', import.meta.url), 'utf8')
for (const theme of THEME_IDS) check(css.includes(`[data-theme='${theme}'] {`), `${theme} token block is preserved`)

same(CANDLE_PARTS, ['body', 'border', 'wick'], 'Body, Border and Wick are independent candle parts')
same(CANDLE_PART_KEYS, { body: 'candleBody', border: 'candleBorder', wick: 'candleWick' }, 'each part has its own override key')
same(DEFAULT_CANDLE_VISIBILITY, { body: true, border: false, wick: true }, '0xDeck reference visibility defaults: Body visible, Border hidden, Wick visible')
eq(DEFAULT_CANDLE_OPACITY, 100, 'default candle part opacity is 100')
same(resolveAppearance(DEFAULT_APPEARANCE, { toolId: 'candlestick-chart', widgetId: 'container-1' }), {
  theme: 'neutral',
  candleBody: { visible: true, opacity: 100 },
  candleBorder: { visible: false, opacity: 100 },
  candleWick: { visible: true, opacity: 100 },
}, 'absent overrides materialize reference defaults while colours inherit theme --up/--down tokens')
const appearanceSource = readFileSync(new URL('./index.ts', import.meta.url), 'utf8')
check(!appearanceSource.includes('localStorage') && !appearanceSource.includes('0xdeck-'), 'appearance stays in Workspace settings with no old localStorage or 0xDeck storage keys')

const state: AppearanceState = {
  theme: 'stone',
  global: {
    candleBody: { visible: false, risingColor: '#ffffff', fallingColor: '#111111', opacity: 40 },
    candleBorder: { visible: true, risingColor: '#abcdef', opacity: 55 },
    candleWick: { risingColor: '#222222' },
    indicatorColor: '#333333', indicatorLineWidth: 2,
  },
  tools: {
    'candlestick-chart': { candleBody: { visible: true, fallingColor: '#00ff00' }, candleWick: { fallingColor: '#444444', opacity: 0 }, indicatorColor: '#0000ff' },
    other: { candleBorder: { fallingColor: '#bbbbbb' } },
  },
  widgets: { 'container-1': { candleBody: { risingColor: '#ff0000' }, candleWick: { visible: false }, indicatorLineWidth: 4 } },
}
same(resolveAppearance(state), {
  theme: 'stone', indicatorColor: '#333333', indicatorLineWidth: 2,
  candleBody: { visible: false, risingColor: '#ffffff', fallingColor: '#111111', opacity: 40 },
  candleBorder: { visible: true, risingColor: '#abcdef', opacity: 55 },
  candleWick: { visible: true, risingColor: '#222222', opacity: 100 },
  candleUpColor: '#ffffff', candleDownColor: '#111111',
}, 'global candle part overrides apply to every target and keep legacy body colour aliases')
same(resolveAppearance(state, { toolId: 'other' }), {
  theme: 'stone', indicatorColor: '#333333', indicatorLineWidth: 2,
  candleBody: { visible: false, risingColor: '#ffffff', fallingColor: '#111111', opacity: 40 },
  candleBorder: { visible: true, risingColor: '#abcdef', fallingColor: '#bbbbbb', opacity: 55 },
  candleWick: { visible: true, risingColor: '#222222', opacity: 100 },
  candleUpColor: '#ffffff', candleDownColor: '#111111',
}, 'tool override beats global for one part field and inherits the rest')
same(resolveAppearance(state, { toolId: 'candlestick-chart' }), {
  theme: 'stone', indicatorColor: '#0000ff', indicatorLineWidth: 2,
  candleBody: { visible: true, risingColor: '#ffffff', fallingColor: '#00ff00', opacity: 40 },
  candleBorder: { visible: true, risingColor: '#abcdef', opacity: 55 },
  candleWick: { visible: true, risingColor: '#222222', fallingColor: '#444444', opacity: 0 },
  candleUpColor: '#ffffff', candleDownColor: '#00ff00',
}, 'tool fields resolve per field with explicit false visibility and 0 opacity preserved')
same(resolveAppearance(state, { toolId: 'candlestick-chart', widgetId: 'container-1' }), {
  theme: 'stone', indicatorColor: '#0000ff', indicatorLineWidth: 4,
  candleBody: { visible: true, risingColor: '#ff0000', fallingColor: '#00ff00', opacity: 40 },
  candleBorder: { visible: true, risingColor: '#abcdef', opacity: 55 },
  candleWick: { visible: false, risingColor: '#222222', fallingColor: '#444444', opacity: 0 },
  candleUpColor: '#ff0000', candleDownColor: '#00ff00',
}, 'Global → Tool → Widget resolves every candle part field with the most specific explicit choice winning')

const legacyParsed = parseAppearanceSettings({
  version: APPEARANCE_VERSION, theme: 'cream',
  global: { candleUpColor: '#ABC', candleDownColor: '#123456', candleBorder: { visible: true } },
  tools: { 'candlestick-chart': { candleDownColor: '#00f' } },
  widgets: { 'container-1': { candleUpColor: '#ff0000', candleBody: { fallingColor: '#00ff00' } } },
})
same(legacyParsed, {
  theme: 'cream',
  global: { candleBody: { risingColor: '#aabbcc', fallingColor: '#123456' }, candleBorder: { visible: true } },
  tools: { 'candlestick-chart': { candleBody: { fallingColor: '#0000ff' } } },
  widgets: { 'container-1': { candleBody: { risingColor: '#ff0000', fallingColor: '#00ff00' } } },
}, 'legacy v1 candleUpColor/candleDownColor map to Body rising/falling without losing overrides')
const legacyResolved = resolveAppearance(legacyParsed, { toolId: 'candlestick-chart', widgetId: 'container-1' })
same(legacyResolved.candleBody, { visible: true, risingColor: '#ff0000', fallingColor: '#00ff00', opacity: 100 }, 'legacy workspace colours resolve into the Body part')
eq(legacyResolved.candleUpColor, '#ff0000', 'legacy up alias is derived from resolved Body rising'); eq(legacyResolved.candleDownColor, '#00ff00', 'legacy down alias is derived from resolved Body falling')
const legacySerialized = serializeAppearanceSettings(legacyParsed), legacyGlobalJson = legacySerialized.global as Record<string, unknown>
check(!('candleUpColor' in legacyGlobalJson) && !('candleDownColor' in legacyGlobalJson) && JSON.stringify(legacyGlobalJson.candleBody) === JSON.stringify({ risingColor: '#aabbcc', fallingColor: '#123456' }), 'legacy colours migrate to Body fields on serialization')
same(parseAppearanceSettings(legacySerialized), legacyParsed, 'migrated legacy payload round-trips safely')

eq(normalizeColor('#abc'), '#aabbcc', 'short hex colours normalize'); eq(normalizeColor('red'), undefined, 'invalid colours are rejected')
eq(normalizeOpacity(0), 0, '0 opacity is a valid explicit choice'); eq(normalizeOpacity(100), 100, '100 opacity is valid'); eq(normalizeOpacity(101), undefined, 'opacity above 100 is rejected'); eq(normalizeOpacity(-1), undefined, 'negative opacity is rejected'); eq(normalizeOpacity(Number.NaN), undefined, 'NaN opacity is rejected'); eq(normalizeOpacity('50'), undefined, 'string opacity is rejected')
same(normalizeOverrides({ candleUpColor: 'red', indicatorLineWidth: 9 }), {}, 'invalid explicit fields are ignored')
same(parseAppearanceSettings({ version: APPEARANCE_VERSION, theme: 'neon' }), DEFAULT_APPEARANCE, 'unknown theme falls back safely')
same(parseAppearanceSettings({ version: 2, theme: 'cream' }), DEFAULT_APPEARANCE, 'unknown format version falls back to defaults')
same(parseAppearanceSettings({ version: APPEARANCE_VERSION, theme: 'cream', global: { candleUpColor: 'red', candleDownColor: '#abc', candleBody: { visible: 'true', risingColor: '#123456', fallingColor: 'blue', opacity: 101 }, candleBorder: { visible: false, opacity: -1, risingColor: '#00F', fallingColor: null }, candleWick: { visible: 0, opacity: 25.5 }, indicatorLineWidth: 9 }, tools: { '  ': {}, candlestick: { candleWick: { opacity: '50', visible: true, fallingColor: '#abc' }, indicatorColor: '#00f' } }, widgets: { bad: 'nope' } }),
  { theme: 'cream', global: { candleBody: { risingColor: '#123456', fallingColor: '#aabbcc' }, candleBorder: { visible: false, risingColor: '#0000ff' }, candleWick: { opacity: 25.5 } }, tools: { candlestick: { candleWick: { visible: true, fallingColor: '#aabbcc' }, indicatorColor: '#0000ff' } }, widgets: {} }, 'malformed candle part colors, visibilities and opacities are sanitized individually without losing valid fields')

const switched = setAppearanceTheme(state, 'cream')
eq(switched.theme, 'cream', 'theme switch updates only the theme')
check(switched.global === state.global && switched.tools === state.tools && switched.widgets === state.widgets, 'theme switch preserves every explicit candle-part override')
const serialized = serializeAppearanceSettings(state)
eq(serialized.version, APPEARANCE_VERSION, 'persisted appearance carries its format version')
same(parseAppearanceSettings(serialized), state, 'workspace appearance round-trips all candle-part, indicator and line-width fields')
same(parseAppearanceSettings(serializeAppearanceSettings(switched)), { ...state, theme: 'cream' }, 'persisted theme switch keeps explicit overrides')
same(parseAppearanceSettings(null), DEFAULT_APPEARANCE, 'missing appearance falls back to defaults')

const workspace = createWorkspace('workspace-a', 'Appearance', { keep: true })
const persisted = applyWorkspaceAppearance(workspace, state)
check(workspace.settings.appearance === undefined, 'applying appearance leaves the original Workspace unchanged')
same(persisted.settings.keep, true, 'applying appearance preserves other Workspace settings')
same(readWorkspaceAppearance(persisted), state, 'appearance reads back from Workspace settings')
same(readWorkspaceAppearance(workspace), DEFAULT_APPEARANCE, 'Workspace without appearance reads defaults')

const base = { background: '#fdf6e3', foreground: 'oklch(0.27 0.022 55)', mutedForeground: 'oklch(0.47 0.028 60)', up: 'oklch(0.5 0.11 152)', down: 'oklch(0.48 0.185 27.5)' }
const themed = chartColors(base)
eq(themed.background, 'rgb(253, 246, 227)', 'chart background follows the theme token'); eq(themed.lineWidth, 2, 'indicator line width defaults to 2')
same(JSON.stringify([chartColors({ ...base, overrides: resolveAppearance(DEFAULT_APPEARANCE) }).up, chartColors({ ...base, overrides: resolveAppearance(DEFAULT_APPEARANCE) }).down]), JSON.stringify([themed.up, themed.down]), 'default Body colours inherit the theme --up/--down tokens')
const resolved = resolveAppearance(state, { toolId: 'candlestick-chart', widgetId: 'container-1' })
const overridden = chartColors({ ...base, overrides: resolved })
eq(overridden.background, 'rgb(253, 246, 227)', 'chart background keeps following the theme token')
check(overridden.labelText.startsWith('rgba(') && overridden.labelText.endsWith(', 0.5)'), 'axis ink keeps following the theme token')
eq(overridden.up, 'rgb(255, 0, 0)', 'widget Body rising override persists'); eq(overridden.down, 'rgb(0, 255, 0)', 'tool Body falling override persists')
check(overridden.series.every((color: string) => color === 'rgb(0, 0, 255)'), 'indicator colour override applies to the analysis palette')
eq(overridden.lineWidth, 4, 'widget indicator line-width override wins')
const dark = chartColors({ background: 'transparent', foreground: 'oklch(0.985 0 0)', mutedForeground: 'oklch(0.708 0 0)', up: 'oklch(0.87 0 0)', down: 'oklch(0.704 0.191 22.216)', overrides: resolved })
eq(dark.background, 'transparent', 'theme switch updates the chart background token')
check(dark.crosshair !== overridden.crosshair, 'crosshair ink follows the new theme token')
eq(dark.up, 'rgb(255, 0, 0)', 'explicit candle colours persist across a theme switch'); eq(dark.down, 'rgb(0, 255, 0)', 'tool candle colours persist across a theme switch')
eq(dark.lineWidth, 4, 'indicator line width persists across a theme switch')
const toolSource = readFileSync(new URL('../../tools/candlestick/CandlestickChartTool.tsx', import.meta.url), 'utf8')
check(toolSource.includes('useResolvedAppearance') && toolSource.includes('chartLineWidth'), 'chart tool applies resolved appearance overrides')
const hostSource = readFileSync(new URL('../../tools/chart/analysisHost.ts', import.meta.url), 'utf8')
check(hostSource.includes('colors.lineWidth') && hostSource.includes('lineWidth: lineWidth()'), 'analysis host applies indicator line-width overrides')
console.log(`PASS: appearance checks (${checks} assertions)`)
