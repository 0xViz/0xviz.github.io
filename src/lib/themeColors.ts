import { activeTheme, type Theme } from '../themeStorage.ts'

/**
 * Colors and opacities of the per-panel settings, remembered per theme.
 *
 * Every setting keeps its own `{ [panelId]: record }` key. Next to it, this key holds only the
 * colors of those records: `{ [panelId]: { [settingKey]: { [theme]: colors } } }`. A save stores
 * the colors for the theme this tab shows; everything else in the record is shared by all themes.
 *
 * `BASE` holds the colors from before the first save. A theme that was never edited shows those,
 * and an object that did not exist yet has none, so it gets the default colors there.
 *
 * The record itself keeps the colors of the theme that saved it last (`savedIn`), so in that theme
 * it is read as it is. That also keeps an edit from a tab that still runs an older version.
 */
export const THEME_COLORS_STORAGE_KEY = '0xdeck-widget-theme-colors'

const BASE = '*'

/** Color fields by key; a list of objects is stored as `[id, colors]` pairs. */
type ColorTree = { [key: string]: string | number | ColorTree | ColorList }
type ColorList = [id: string, colors: ColorTree][]
type SettingColors = Partial<Record<Theme | typeof BASE, ColorTree | ColorList>> & {
  /** The theme whose colors the record itself holds. */
  savedIn?: Theme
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

/** A hex string, or a number in a field (or group of fields) named `…opacity…`. */
function isColorValue(value: unknown, inOpacity: boolean): value is string | number {
  return typeof value === 'number'
    ? inOpacity
    : typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value)
}

const isOpacityKey = (key: string) => /opacit/i.test(key)

export function extractColors(value: unknown, inOpacity = false): ColorTree | ColorList {
  if (Array.isArray(value)) {
    return value.flatMap((item): ColorList =>
      isObject(item) && typeof item.id === 'string'
        ? [[item.id, extractColors(item) as ColorTree]]
        : [],
    )
  }
  const colors: ColorTree = {}
  if (!isObject(value)) return colors
  for (const [key, field] of Object.entries(value)) {
    const opacity = inOpacity || isOpacityKey(key)
    if (isColorValue(field, opacity)) {
      colors[key] = field
    } else if (field !== null && typeof field === 'object') {
      const nested = extractColors(field, opacity)
      if (Object.keys(nested).length > 0) colors[key] = nested
    }
  }
  return colors
}

/** `value` with exactly the colors of `colors`; its other fields stay as they are. */
export function replaceColors(
  value: unknown,
  colors: ColorTree | ColorList | undefined,
  inOpacity = false,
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
    const opacity = inOpacity || isOpacityKey(key)
    if (isColorValue(field, opacity)) {
      if (Object.hasOwn(tree, key)) result[key] = tree[key]
    } else {
      const nested = Object.hasOwn(tree, key) ? tree[key] : undefined
      result[key] = replaceColors(field, typeof nested === 'object' ? nested : undefined, opacity)
    }
  }
  for (const [key, color] of Object.entries(tree)) {
    // A list is never rebuilt from its colors: an object deleted in another theme stays deleted.
    if (!Object.hasOwn(value, key) && !Array.isArray(color)) result[key] = color
  }
  return result
}

function settingColors(panelId: string, key: string): SettingColors {
  const panel = readMap(THEME_COLORS_STORAGE_KEY)[panelId]
  const colors = isObject(panel) ? panel[key] : undefined
  return isObject(colors) ? (colors as SettingColors) : {}
}

/** `record` in the colors of the active theme. */
export function withThemeColors<T>(key: string, panelId: string, record: T): T {
  const stored = settingColors(panelId, key)
  const colors = stored[activeTheme()] ?? stored[BASE]
  return colors === undefined ? record : (replaceColors(record, colors) as T)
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
  const next: SettingColors = {
    ...stored,
    [BASE]:
      stored[BASE] ??
      extractColors(Object.hasOwn(records, panelId) ? records[panelId] : startingRecord),
    [activeTheme()]: extractColors(record),
    savedIn: activeTheme(),
  }
  if (JSON.stringify(next) !== JSON.stringify(stored)) {
    map[panelId] = { ...map[panelId], [key]: next }
    localStorage.setItem(THEME_COLORS_STORAGE_KEY, JSON.stringify(map))
  }

  if (record === undefined) delete records[panelId]
  else records[panelId] = record
  localStorage.setItem(key, JSON.stringify(records))
}

function updateThemeColors(update: (colors: SettingColors) => void): void {
  const map = readMap(THEME_COLORS_STORAGE_KEY) as ThemeColorMap
  for (const panel of Object.values(map)) {
    if (!isObject(panel)) continue
    for (const colors of Object.values(panel)) if (isObject(colors)) update(colors as SettingColors)
  }
  localStorage.setItem(THEME_COLORS_STORAGE_KEY, JSON.stringify(map))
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
