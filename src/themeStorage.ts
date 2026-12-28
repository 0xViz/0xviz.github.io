import { writeStorage } from './lib/browserStorage.ts'
import { customThemeAppearance, customThemeTokens, findCustomTheme, type CustomThemeId, type CustomThemePalette } from './customThemes.ts'

export const THEMES = ['neutral', 'stone', 'mauve', 'taupe', 'olive', 'black', 'cream'] as const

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
}

/**
 * Every built-in palette except Cream is dark. `applyTheme` uses this to decide the
 * shadcn `.dark` variant class and the browser-native `color-scheme`, so Cream renders
 * shadcn's light component branches instead of dark fragments on a light surface.
 */
export const THEME_APPEARANCES: Record<BuiltInTheme, ThemeAppearance> = {
  neutral: 'dark',
  stone: 'dark',
  mauve: 'dark',
  taupe: 'dark',
  olive: 'dark',
  black: 'dark',
  cream: 'light',
}

export function isBuiltInTheme(value: unknown): value is BuiltInTheme {
  return THEMES.includes(value as BuiltInTheme)
}

export const THEME_STORAGE_KEY = '0xdeck-theme'

let current: Theme | null = null
let appearance: ThemeAppearance | null = null
let painted: string | null = null
const themeListeners = new Set<() => void>()

/** The theme this tab shows; another tab can show a different one. */
export function activeTheme(): Theme {
  return (current ??= loadTheme())
}

/** Whether the palette on the page is light or dark, also while a custom one is being edited. */
export function activeAppearance(): ThemeAppearance {
  if (appearance === null) {
    const theme = activeTheme()
    const custom = isBuiltInTheme(theme) ? undefined : findCustomTheme(theme)
    appearance = isBuiltInTheme(theme)
      ? THEME_APPEARANCES[theme]
      : custom
        ? customThemeAppearance(custom.colors)
        : THEME_APPEARANCES[DEFAULT_THEME]
  }
  return appearance
}

/** Runs after a new palette is on the page: another theme, or an edit of a custom one. */
export function onThemeChange(listener: () => void): () => void {
  themeListeners.add(listener)
  return () => {
    themeListeners.delete(listener)
  }
}

/** Puts a palette on the page. A custom one overrides the tokens of a built-in theme. */
function paint(theme: BuiltInTheme, palette?: CustomThemePalette) {
  const root = document.documentElement
  appearance = palette ? customThemeAppearance(palette) : THEME_APPEARANCES[theme]

  // Market colors, radius and the other tokens that are not derived come from the built-in block.
  // They must be readable, so a dark theme that was made light takes them from Cream.
  root.dataset.theme =
    THEME_APPEARANCES[theme] === appearance ? theme : appearance === 'light' ? 'cream' : DEFAULT_THEME
  for (const [token, color] of Object.entries(customThemeTokens(palette))) {
    if (color === null) root.style.removeProperty(token)
    else root.style.setProperty(token, color)
  }
  // Dark themes keep the `.dark` class for shadcn's `dark:` variants. Light ones remove it so
  // inputs, tabs and badges use their light branches, and switching back restores it.
  root.classList.toggle('dark', appearance === 'dark')
  // Native widgets (scrollbars, form controls) follow the active palette too.
  root.style.colorScheme = appearance

  const next = JSON.stringify([theme, palette])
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
