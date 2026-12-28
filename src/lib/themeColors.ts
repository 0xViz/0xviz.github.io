import { writeStorage } from './browserStorage.ts'
import { activeTheme, type Theme } from '../themeStorage.ts'
import { withThemeDefaults } from '../market/themeDefaultColors.ts'

/**
 * The look of the per-panel settings, remembered per theme: colors, opacities, line widths and
 * styles, and which candle parts are visible. "Colors" below means all of these.
 *
 * Every setting keeps its own `{ [panelId]: record }` key. Next to it, this key holds only the
 * colors of those records: `{ [panelId]: { [settingKey]: { [theme]: colors } } }`. A save stores
 * the colors for the theme this tab shows; everything else in the record is shared by all themes.
 *
 * `BASE` holds the colors from before the first save. A theme that was never edited shows those,
 * and an object that did not exist yet has none, so it gets the default colors there.
 *
 * A default color among those is shown as the default of the active theme (`withThemeDefaults`), so
 * a chart made in Black has Cream's own defaults in Cream, and the other way round.
 *
 * The record itself keeps the colors of the theme that saved it last (`savedIn`), so in that theme
 * it is read as it is. That also keeps an edit from a tab that still runs an older version.
 */
export const THEME_COLORS_STORAGE_KEY = '0xdeck-widget-theme-colors'

const BASE = '*'

/** Color fields by key; a list of objects is stored as `[id, colors]` pairs. */
type ColorTree = { [key: string]: string | number | boolean | ColorTree | ColorList }
type ColorList = [id: string, colors: ColorTree][]
type SettingColors = Partial<Record<Theme | typeof BASE, ColorTree | ColorList>> & {
  /** The theme whose colors the record itself holds. */
  savedIn?: Theme
  /** The colors include widths, styles and visibility. */
  lineLook?: true
}
type ThemeColorMap = Record<string, Record<string, SettingColors>>

type JsonObject = Record<string, unknown>

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readMap(key: string): JsonObject {
  try {
    const raw = globalThis.localStorage?.getItem(key)
    const value: unknown = raw ? JSON.parse(raw) : null
    return isObject(value) ? value : {}
  } catch {
    return {}
  }
}

/** What a field (or a group of fields) with this name holds. */
type FieldGroup = 'opacity' | 'width' | 'style' | undefined

function fieldGroup(key: string): FieldGroup {
  if (/opacit/i.test(key)) return 'opacity'
  if (/lineWidth/i.test(key)) return 'width'
  return /lineStyle/i.test(key) ? 'style' : undefined
}

/** Line width, line style and the visibility of a candle part. */
function isLineLook(value: unknown, key: string, group: FieldGroup): boolean {
  return (
    (typeof value === 'number' && group === 'width') ||
    (typeof value === 'string' && group === 'style') ||
    (typeof value === 'boolean' && key === 'visible')
  )
}

/** A hex color, an opacity, or part of the line look. */
function isThemed(value: unknown, key: string, group: FieldGroup): boolean {
  return (
    (typeof value === 'number' && group === 'opacity') ||
    (typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value)) ||
    isLineLook(value, key, group)
  )
}

export function extractColors(
  value: unknown,
  accept: typeof isThemed = isThemed,
  parentGroup?: FieldGroup,
): ColorTree | ColorList {
  if (Array.isArray(value)) {
    return value.flatMap((item): ColorList =>
      isObject(item) && typeof item.id === 'string'
        ? [[item.id, extractColors(item, accept) as ColorTree]]
        : [],
    )
  }
  const colors: ColorTree = {}
  if (!isObject(value)) return colors
  for (const [key, field] of Object.entries(value)) {
    const group = fieldGroup(key) ?? parentGroup
    if (accept(field, key, group)) {
      colors[key] = field as string | number | boolean
    } else if (field !== null && typeof field === 'object') {
      const nested = extractColors(field, accept, group)
      if (Object.keys(nested).length > 0) colors[key] = nested
    }
  }
  return colors
}

/** `value` with exactly the colors of `colors`; its other fields stay as they are. */
export function replaceColors(
  value: unknown,
  colors: ColorTree | ColorList | undefined,
  parentGroup?: FieldGroup,
): unknown {
  if (Array.isArray(value)) {
    const byId = new Map(Array.isArray(colors) ? colors : [])
    return value.map((item) =>
      isObject(item) && typeof item.id === 'string' ? replaceColors(item, byId.get(item.id)) : item,
    )
  }
  if (!isObject(value)) return value

  const tree = isObject(colors) ? (colors as ColorTree) : {}
  const result: JsonObject = {}
  for (const [key, field] of Object.entries(value)) {
    const group = fieldGroup(key) ?? parentGroup
    if (isThemed(field, key, group)) {
      if (Object.hasOwn(tree, key)) result[key] = tree[key]
    } else {
      const nested = Object.hasOwn(tree, key) ? tree[key] : undefined
      result[key] = replaceColors(field, typeof nested === 'object' ? nested : undefined, group)
    }
  }
  for (const [key, color] of Object.entries(tree)) {
    // A list is never rebuilt from its colors: an object deleted in another theme stays deleted.
    if (!Object.hasOwn(value, key) && !Array.isArray(color)) result[key] = color
  }
  return result
}

/** `base` with everything `colors` holds on top. */
function mergeColors(
  base: ColorTree | ColorList,
  colors: ColorTree | ColorList,
): ColorTree | ColorList {
  if (Array.isArray(base) || Array.isArray(colors)) {
    const merged = new Map(Array.isArray(base) ? base : [])
    for (const [id, tree] of Array.isArray(colors) ? colors : []) {
      merged.set(id, mergeColors(merged.get(id) ?? {}, tree) as ColorTree)
    }
    return [...merged]
  }
  const merged = { ...base }
  for (const [key, value] of Object.entries(colors)) {
    const below = merged[key]
    merged[key] =
      typeof value === 'object' && typeof below === 'object' ? mergeColors(below, value) : value
  }
  return merged
}

/**
 * Widths, styles and visibility were shared by all themes at first. Colors stored back then get
 * the ones of the record, so every theme starts from what it showed.
 */
function withLineLook(stored: SettingColors, record: unknown): SettingColors {
  if (stored.lineLook) return stored
  const look = extractColors(record, isLineLook)
  const next: SettingColors = { ...stored }
  for (const theme of Object.keys(stored) as (keyof SettingColors)[]) {
    if (theme === 'savedIn' || theme === 'lineLook') continue
    next[theme] = mergeColors(look, stored[theme] ?? {})
  }
  return next
}

function settingColors(panelId: string, key: string): SettingColors {
  const panel = readMap(THEME_COLORS_STORAGE_KEY)[panelId]
  const colors = isObject(panel) ? panel[key] : undefined
  return isObject(colors) ? (colors as SettingColors) : {}
}

/** `record` in the colors of the active theme. */
export function withThemeColors<T>(key: string, panelId: string, record: T): T {
  const stored = withLineLook(settingColors(panelId, key), record)
  const own = stored[activeTheme()]
  if (own !== undefined) return replaceColors(record, own) as T
  const start = stored[BASE]
  return withThemeDefaults(start === undefined ? record : (replaceColors(record, start) as T))
}

/** The stored record of one panel in the colors of the active theme, or `undefined`. */
export function readThemedRecord(key: string, panelId: string): unknown {
  const records = readMap(key)
  if (Object.hasOwn(records, panelId)) {
    const record = records[panelId]
    return settingColors(panelId, key).savedIn === activeTheme()
      ? record
      : withThemeColors(key, panelId, record)
  }
  // The record can be gone because the last theme that wrote it had nothing to keep.
  const colors = withThemeColors<JsonObject>(key, panelId, {})
  return Object.keys(colors).length > 0 ? colors : undefined
}

/**
 * Stores one panel's record and remembers its colors for the active theme. `undefined` removes the
 * record. `startingRecord` is what the panel showed while it had no record of its own.
 */
export function writeThemedRecord(
  key: string,
  panelId: string,
  record: unknown,
  startingRecord?: unknown,
): void {
  const records = readMap(key)
  const map = readMap(THEME_COLORS_STORAGE_KEY) as ThemeColorMap
  const stored = settingColors(panelId, key)
  const before = Object.hasOwn(records, panelId) ? records[panelId] : startingRecord
  const next: SettingColors = {
    ...withLineLook(stored, before),
    // The record is what its theme shows, also after an edit by an older version.
    ...(stored.savedIn && { [stored.savedIn]: extractColors(before) }),
    [BASE]: withLineLook(stored, before)[BASE] ?? extractColors(before),
    [activeTheme()]: extractColors(record),
    savedIn: activeTheme(),
    lineLook: true,
  }
  if (JSON.stringify(next) !== JSON.stringify(stored)) {
    map[panelId] = { ...map[panelId], [key]: next }
    writeStorage(THEME_COLORS_STORAGE_KEY, JSON.stringify(map))
  }

  if (record === undefined) delete records[panelId]
  else records[panelId] = record
  writeStorage(key, JSON.stringify(records))
}

function updateThemeColors(update: (colors: SettingColors) => void): void {
  const map = readMap(THEME_COLORS_STORAGE_KEY) as ThemeColorMap
  for (const panel of Object.values(map)) {
    if (!isObject(panel)) continue
    for (const colors of Object.values(panel)) if (isObject(colors)) update(colors as SettingColors)
  }
  writeStorage(THEME_COLORS_STORAGE_KEY, JSON.stringify(map))
}

/** A copied theme starts with the chart colors of the theme it was copied from. */
export function copyThemeColors(from: Theme, to: Theme): void {
  updateThemeColors((colors) => {
    if (colors[from] !== undefined) colors[to] = colors[from]
  })
}

/** Forgets the chart colors of a deleted theme. */
export function deleteThemeColors(theme: Theme): void {
  updateThemeColors((colors) => {
    delete colors[theme]
    if (colors.savedIn === theme) delete colors.savedIn
  })
}

/** The colors one object of a stored list has, per theme. */
export type ObjectColors = Partial<Record<Theme | typeof BASE, ColorTree>>

/** Every theme's colors of `item`, read before it leaves its list. */
export function objectColors(key: string, panelId: string, item: { id: string }): ObjectColors {
  const stored = withLineLook(settingColors(panelId, key), [item])
  const colors: ObjectColors = {}
  for (const theme of Object.keys(stored) as (keyof SettingColors)[]) {
    if (theme === 'savedIn' || theme === 'lineLook') continue
    const list = stored[theme]
    const own = Array.isArray(list) ? list.find(([id]) => id === item.id) : undefined
    if (own) colors[theme] = own[1]
  }
  return { ...colors, [activeTheme()]: extractColors(item) as ColorTree }
}

/** `item` in the active theme's colors, which can be another theme than the one it was removed in. */
export function withObjectColors<T extends { id: string }>(item: T, colors: ObjectColors): T {
  const own = colors[activeTheme()]
  if (own) return replaceColors(item, own) as T
  return withThemeDefaults(colors[BASE] ? (replaceColors(item, colors[BASE]) as T) : item)
}

/** Gives a returned object its colors back in every theme that lost them with it. */
export function restoreObjectColors(
  key: string,
  panelId: string,
  id: string,
  colors: ObjectColors,
): void {
  const map = readMap(THEME_COLORS_STORAGE_KEY) as ThemeColorMap
  const stored = settingColors(panelId, key)
  const next: SettingColors = { ...stored }
  for (const [theme, own] of Object.entries(colors) as [keyof ObjectColors, ColorTree][]) {
    const list = stored[theme]
    if (Array.isArray(list) && !list.some(([other]) => other === id)) {
      next[theme] = [...list, [id, own]]
    }
  }
  if (JSON.stringify(next) === JSON.stringify(stored)) return
  map[panelId] = { ...map[panelId], [key]: next }
  writeStorage(THEME_COLORS_STORAGE_KEY, JSON.stringify(map))
}
