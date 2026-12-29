import { writeStorage } from './lib/browserStorage.ts'
import { customThemeAppearance, customThemeTokens, findCustomTheme, type CustomThemeId, type CustomThemePalette } from './customThemes.ts'

export const THEMES = [
  'neutral',
  'stone',
  'mauve',
  'taupe',
  'olive',
  'black',
  'cream',
  'salmon',
  'terminal',
  'crimson',
  'slate',
  'ledger',
  'atlas',
  'forecast',
  'vivid',
  'indigo',
  'print',
] as const

export type BuiltInTheme = (typeof THEMES)[number]

/** A built-in theme, or the id of one the user made (`customThemes.ts`). */
export type Theme = BuiltInTheme | CustomThemeId

export type ThemeAppearance = 'light' | 'dark'

export const DEFAULT_THEME: BuiltInTheme = 'neutral'

export const THEME_LABELS: Record<BuiltInTheme, string> = {
  neutral: 'Neutral',
  stone: 'Stone',
  mauve: 'Mauve',
  taupe: 'Taupe',
  olive: 'Olive',
  black: 'Black',
  cream: 'Cream',
  salmon: 'Salmon',
  terminal: 'Terminal',
  crimson: 'Crimson',
  slate: 'Slate',
  ledger: 'Ledger',
  atlas: 'Atlas',
  forecast: 'Forecast',
  vivid: 'Vivid',
  indigo: 'Indigo',
  print: 'Print',
}

/**
 * `applyTheme` uses this to decide the shadcn `.dark` variant class and the browser-native
 * `color-scheme`, so a light theme renders shadcn's light component branches instead of dark
 * fragments on a light surface.
 */
export const THEME_APPEARANCES: Record<BuiltInTheme, ThemeAppearance> = {
  neutral: 'dark',
  stone: 'dark',
  mauve: 'dark',
  taupe: 'dark',
  olive: 'dark',
  black: 'dark',
  cream: 'light',
  salmon: 'light',
  terminal: 'dark',
  crimson: 'light',
  slate: 'light',
  ledger: 'light',
  atlas: 'light',
  forecast: 'light',
  vivid: 'dark',
  indigo: 'light',
  print: 'light',
}

export function isBuiltInTheme(value: unknown): value is BuiltInTheme {
  return THEMES.includes(value as BuiltInTheme)
}

export const THEME_STORAGE_KEY = '0xdeck-theme'

let current: Theme | null = null
let palette: BuiltInTheme | null = null
let painted: string | null = null
const themeListeners = new Set<() => void>()

/** The theme this tab shows; another tab can show a different one. */
export function activeTheme(): Theme {
  return (current ??= loadTheme())
}

/**
 * The built-in theme a palette takes its market colors, chart defaults and fonts from. They must be
 * readable, so a dark theme that was made light takes them from Cream, and the other way round.
 */
function builtInPalette(theme: BuiltInTheme, colors?: CustomThemePalette): BuiltInTheme {
  if (!colors) return theme
  const appearance = customThemeAppearance(colors)
  if (THEME_APPEARANCES[theme] === appearance) return theme
  return appearance === 'light' ? 'cream' : DEFAULT_THEME
}

/** The built-in palette on the page, also while a custom one based on it is being edited. */
export function activeBuiltInPalette(): BuiltInTheme {
  if (palette === null) {
    const theme = activeTheme()
    const custom = isBuiltInTheme(theme) ? undefined : findCustomTheme(theme)
    const base = isBuiltInTheme(theme) ? theme : custom?.base
    palette = builtInPalette(isBuiltInTheme(base) ? base : DEFAULT_THEME, custom?.colors)
  }
  return palette
}

/** Runs after a new palette is on the page: another theme, or an edit of a custom one. */
export function onThemeChange(listener: () => void): () => void {
  themeListeners.add(listener)
  return () => {
    themeListeners.delete(listener)
  }
}

/** Puts a palette on the page. A custom one overrides the tokens of a built-in theme. */
function paint(theme: BuiltInTheme, colors?: CustomThemePalette) {
  const root = document.documentElement
  palette = builtInPalette(theme, colors)
  const appearance = THEME_APPEARANCES[palette]

  // Market colors, radius, fonts and the other tokens that are not derived come from this block.
  root.dataset.theme = palette
  for (const [token, color] of Object.entries(customThemeTokens(colors))) {
    if (color === null) root.style.removeProperty(token)
    else root.style.setProperty(token, color)
  }
  // Dark themes keep the `.dark` class for shadcn's `dark:` variants. Light ones remove it so
  // inputs, tabs and badges use their light branches, and switching back restores it.
  root.classList.toggle('dark', appearance === 'dark')
  // Native widgets (scrollbars, form controls) follow the active palette too.
  root.style.colorScheme = appearance

  const next = JSON.stringify([theme, colors])
  const changed = painted !== next
  painted = next
  return changed
}

function notify() {
  for (const listener of [...themeListeners]) listener()
}

export function applyTheme(theme: Theme) {
  const switched = theme !== activeTheme()
  current = theme
  const custom = isBuiltInTheme(theme) ? undefined : findCustomTheme(theme)
  const base = isBuiltInTheme(theme) ? theme : custom?.base
  const repainted = paint(isBuiltInTheme(base) ? base : DEFAULT_THEME, custom?.colors)
  if (switched || repainted) notify()
}

/** Shows a palette that is still being edited; `applyTheme(activeTheme())` ends the preview. */
export function previewPalette(base: BuiltInTheme, palette: CustomThemePalette) {
  if (paint(base, palette)) notify()
}

export function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (isBuiltInTheme(saved)) return saved
    const custom = saved ? findCustomTheme(saved) : undefined
    if (custom) return custom.id
  } catch {
    // ignore
  }
  return DEFAULT_THEME
}

export function saveTheme(theme: Theme) {
  writeStorage(THEME_STORAGE_KEY, theme)
}
