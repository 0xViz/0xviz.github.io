/**
 * Workspace appearance: seven #7 themes, Global → Tool → Widget override
 * resolution and versioned persistence inside Workspace settings.
 */
import type { JsonObject, JsonValue, Workspace } from '../core/model.ts'

export const APPEARANCE_VERSION = 1
export const THEME_IDS = ['neutral', 'stone', 'mauve', 'taupe', 'olive', 'black', 'cream'] as const
export type ThemeId = (typeof THEME_IDS)[number]
export const THEMES: readonly { readonly id: ThemeId; readonly label: string }[] = [
  { id: 'neutral', label: 'Neutral Dark' }, { id: 'stone', label: 'Stone Dark' }, { id: 'mauve', label: 'Mauve Dark' }, { id: 'taupe', label: 'Taupe Dark' },
  { id: 'olive', label: 'Olive Dark' }, { id: 'black', label: 'Black' }, { id: 'cream', label: 'Cream Light' },
]
export const DEFAULT_THEME: ThemeId = 'neutral'
export const LINE_WIDTHS = [1, 2, 3, 4] as const
export type LineWidth = (typeof LINE_WIDTHS)[number]
export const CANDLE_PARTS = ['body', 'border', 'wick'] as const
export type CandlePart = (typeof CANDLE_PARTS)[number]
/** 0xDeck reference defaults: Body visible, Border hidden, Wick visible, all at full opacity. */
export const DEFAULT_CANDLE_VISIBILITY: Readonly<Record<CandlePart, boolean>> = Object.freeze({ body: true, border: false, wick: true })
export const DEFAULT_CANDLE_OPACITY = 100
export const CANDLE_PART_KEYS = { body: 'candleBody', border: 'candleBorder', wick: 'candleWick' } as const

/** Explicit fields for one candle part; absent fields inherit from the next less specific scope. */
export interface CandlePartOverrides { readonly visible?: boolean; readonly risingColor?: string; readonly fallingColor?: string; readonly opacity?: number }
/** Effective part settings; an absent colour inherits the active theme `--up`/`--down` token. */
export interface ResolvedCandlePart { readonly visible: boolean; readonly risingColor?: string; readonly fallingColor?: string; readonly opacity: number }
/** Explicit appearance choices; an absent field inherits from the next less specific scope. */
export interface AppearanceOverrides {
  readonly candleBody?: CandlePartOverrides; readonly candleBorder?: CandlePartOverrides; readonly candleWick?: CandlePartOverrides
  /** Legacy v1 fields: read as candleBody rising/falling so saved workspaces keep their overrides. */
  readonly candleUpColor?: string; readonly candleDownColor?: string
  readonly indicatorColor?: string; readonly indicatorLineWidth?: LineWidth
}
export interface AppearanceState { readonly theme: ThemeId; readonly global: AppearanceOverrides; readonly tools: Readonly<Record<string, AppearanceOverrides>>; readonly widgets: Readonly<Record<string, AppearanceOverrides>> }
export const DEFAULT_APPEARANCE: AppearanceState = Object.freeze({ theme: DEFAULT_THEME, global: {}, tools: {}, widgets: {} })
export interface AppearanceTarget { readonly toolId?: string; readonly widgetId?: string }
export interface ResolvedAppearance extends Omit<AppearanceOverrides, 'candleBody' | 'candleBorder' | 'candleWick'> {
  readonly theme: ThemeId; readonly candleBody: ResolvedCandlePart; readonly candleBorder: ResolvedCandlePart; readonly candleWick: ResolvedCandlePart
}

const COLOR_KEYS = ['indicatorColor'] as const
const INDICATOR_KEYS = ['indicatorColor', 'indicatorLineWidth'] as const
const COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const THEME_SET = new Set<string>(THEME_IDS)
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Accepts hex colours (#rgb / #rrggbb) and normalizes them; invalid values are dropped. */
export function normalizeColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const value = raw.trim(); if (!COLOR_PATTERN.test(value)) return undefined
  const hex = value.slice(1).toLowerCase()
  return hex.length === 3 ? `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}` : `#${hex}`
}
/** Accepts finite 0–100 opacity values; invalid values are dropped. */
export function normalizeOpacity(raw: unknown): number | undefined {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= DEFAULT_CANDLE_OPACITY ? raw : undefined
}
const normalizeLineWidth = (raw: unknown): LineWidth | undefined => typeof raw === 'number' && (LINE_WIDTHS as readonly number[]).includes(raw) ? raw as LineWidth : undefined
const orderedPart = (part: CandlePartOverrides): CandlePartOverrides | undefined => {
  const out: { -readonly [K in keyof CandlePartOverrides]: CandlePartOverrides[K] } = {}
  if (part.visible !== undefined) out.visible = part.visible
  if (part.risingColor !== undefined) out.risingColor = part.risingColor
  if (part.fallingColor !== undefined) out.fallingColor = part.fallingColor
  if (part.opacity !== undefined) out.opacity = part.opacity
  return Object.keys(out).length > 0 ? out : undefined
}
function normalizeCandlePart(raw: unknown): CandlePartOverrides | undefined {
  if (!isRecord(raw)) return undefined
  return orderedPart({
    visible: typeof raw.visible === 'boolean' ? raw.visible : undefined,
    risingColor: normalizeColor(raw.risingColor), fallingColor: normalizeColor(raw.fallingColor), opacity: normalizeOpacity(raw.opacity),
  })
}
/** Keeps only explicit, valid override fields; invalid/absent fields are not explicit choices. */
export function normalizeOverrides(value: unknown): AppearanceOverrides {
  const out: { -readonly [K in keyof AppearanceOverrides]: AppearanceOverrides[K] } = {}
  if (!isRecord(value)) return out
  const legacyRising = normalizeColor(value.candleUpColor), legacyFalling = normalizeColor(value.candleDownColor)
  const body = normalizeCandlePart(value.candleBody) ?? {}
  const mergedBody = orderedPart({ ...body, risingColor: body.risingColor ?? legacyRising, fallingColor: body.fallingColor ?? legacyFalling })
  if (mergedBody) out.candleBody = mergedBody
  for (const part of ['border', 'wick'] as const) {
    const normalized = normalizeCandlePart(value[CANDLE_PART_KEYS[part]])
    if (normalized) out[CANDLE_PART_KEYS[part]] = normalized
  }
  for (const key of COLOR_KEYS) { const color = normalizeColor(value[key]); if (color) out[key] = color }
  const lineWidth = normalizeLineWidth(value.indicatorLineWidth); if (lineWidth) out.indicatorLineWidth = lineWidth
  return out
}
const resolvePart = (part: CandlePart, overrides: CandlePartOverrides): ResolvedCandlePart => ({
  visible: overrides.visible ?? DEFAULT_CANDLE_VISIBILITY[part],
  ...(overrides.risingColor !== undefined ? { risingColor: overrides.risingColor } : {}),
  ...(overrides.fallingColor !== undefined ? { fallingColor: overrides.fallingColor } : {}),
  opacity: overrides.opacity ?? DEFAULT_CANDLE_OPACITY,
})
/** Global → Tool → Widget: each field comes from the most specific scope that sets it explicitly. */
export function resolveAppearance(state: AppearanceState, target: AppearanceTarget = {}): ResolvedAppearance {
  const tool = target.toolId === undefined ? undefined : state.tools[target.toolId]
  const widget = target.widgetId === undefined ? undefined : state.widgets[target.widgetId]
  const scopes = [state.global, tool, widget].map(normalizeOverrides)
  let indicatorColor: string | undefined, indicatorLineWidth: LineWidth | undefined
  const parts: Record<CandlePart, CandlePartOverrides> = { body: {}, border: {}, wick: {} }
  for (const scope of scopes) {
    if (scope.indicatorColor !== undefined) indicatorColor = scope.indicatorColor
    if (scope.indicatorLineWidth !== undefined) indicatorLineWidth = scope.indicatorLineWidth
    for (const part of CANDLE_PARTS) {
      const partOverrides = scope[CANDLE_PART_KEYS[part]]
      if (partOverrides) parts[part] = orderedPart({ ...parts[part], ...partOverrides }) ?? {}
    }
  }
  const candleBody = resolvePart('body', parts.body), candleBorder = resolvePart('border', parts.border), candleWick = resolvePart('wick', parts.wick)
  return {
    theme: state.theme,
    ...(indicatorColor !== undefined ? { indicatorColor } : {}),
    ...(indicatorLineWidth !== undefined ? { indicatorLineWidth } : {}),
    candleBody, candleBorder, candleWick,
    ...(candleBody.risingColor !== undefined ? { candleUpColor: candleBody.risingColor } : {}),
    ...(candleBody.fallingColor !== undefined ? { candleDownColor: candleBody.fallingColor } : {}),
  }
}
/** Switching themes updates only the theme; every explicit override is preserved. */
export const setAppearanceTheme = (state: AppearanceState, theme: ThemeId): AppearanceState => ({ ...state, theme })

function parseOverridesMap(value: unknown): Readonly<Record<string, AppearanceOverrides>> {
  if (!isRecord(value)) return {}
  const out: Record<string, AppearanceOverrides> = {}
  for (const [id, overrides] of Object.entries(value)) {
    const key = id.trim(), normalized = normalizeOverrides(overrides)
    if (key && Object.keys(normalized).length > 0) out[key] = normalized
  }
  return out
}
/** Parses `workspace.settings.appearance`; malformed or unknown-version payloads fall back to defaults. */
export function parseAppearanceSettings(raw: unknown): AppearanceState {
  if (!isRecord(raw) || raw.version !== APPEARANCE_VERSION) return DEFAULT_APPEARANCE
  const theme = typeof raw.theme === 'string' && THEME_SET.has(raw.theme) ? raw.theme as ThemeId : DEFAULT_THEME
  return { theme, global: normalizeOverrides(raw.global), tools: parseOverridesMap(raw.tools), widgets: parseOverridesMap(raw.widgets) }
}
function partJson(part: CandlePartOverrides): JsonObject {
  const out: Record<string, JsonValue> = {}
  if (part.visible !== undefined) out.visible = part.visible
  if (part.risingColor !== undefined) out.risingColor = part.risingColor
  if (part.fallingColor !== undefined) out.fallingColor = part.fallingColor
  if (part.opacity !== undefined) out.opacity = part.opacity
  return out
}
function overridesJson(overrides: AppearanceOverrides): JsonObject {
  const clean = normalizeOverrides(overrides), out: Record<string, JsonValue> = {}
  for (const key of INDICATOR_KEYS) { const value = clean[key]; if (value !== undefined) out[key] = value }
  for (const part of CANDLE_PARTS) {
    const partOverrides = clean[CANDLE_PART_KEYS[part]], json = partOverrides ? partJson(partOverrides) : undefined
    if (json && Object.keys(json).length > 0) out[CANDLE_PART_KEYS[part]] = json
  }
  return out
}
function mapJson(map: Readonly<Record<string, AppearanceOverrides>>): JsonObject {
  const out: Record<string, JsonValue> = {}
  for (const [id, overrides] of Object.entries(map)) { const json = overridesJson(overrides); if (Object.keys(json).length > 0) out[id] = json }
  return out
}
export function serializeAppearanceSettings(state: AppearanceState): JsonObject {
  return { version: APPEARANCE_VERSION, theme: state.theme, global: overridesJson(state.global), tools: mapJson(state.tools), widgets: mapJson(state.widgets) }
}
/** Reads persisted appearance from a Workspace's settings; absent or invalid data returns defaults. */
export const readWorkspaceAppearance = (workspace: Pick<Workspace, 'settings'>): AppearanceState => parseAppearanceSettings(workspace.settings.appearance)
/** Returns a Workspace copy with appearance stored in `settings.appearance`, preserving other settings. */
export const applyWorkspaceAppearance = (workspace: Workspace, state: AppearanceState): Workspace => ({ ...workspace, settings: { ...workspace.settings, appearance: serializeAppearanceSettings(state) } })
