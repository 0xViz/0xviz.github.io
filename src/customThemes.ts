/**
 * Themes made by the user.
 *
 * A custom theme stores four colors; every other token is derived from them, so any combination
 * keeps the hierarchy of the built-in palettes. `base` is the built-in theme it was copied from.
 */
import { writeStorageOrThrow } from './lib/browserStorage.ts'

export const CUSTOM_THEMES_STORAGE_KEY = '0xdeck-custom-themes'

export const CUSTOM_THEME_NAME_MAX_LENGTH = 24

export type CustomThemeId = `custom-${string}`

export type CustomThemePalette = {
  background: string
  card: string
  text: string
  accent: string
}

export type CustomTheme = {
  id: CustomThemeId
  name: string
  base: string
  colors: CustomThemePalette
}

type Rgb = [number, number, number]

function rgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16)
  return [value >> 16, (value >> 8) & 255, value & 255]
}

/** `amount` of `color` over `base`. */
function mix(base: string, color: string, amount: number): string {
  const to = rgb(color)
  const channels = rgb(base).map((from, i) => Math.round(from + (to[i] - from) * amount))
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Dark means light text on a darker panel. */
export function customThemeAppearance({ card, text }: CustomThemePalette): 'light' | 'dark' {
  return luminance(text) >= luminance(card) ? 'dark' : 'light'
}

/** Every token a custom theme overrides; `null` for all of them without a palette. */
export function customThemeTokens(palette?: CustomThemePalette): Record<string, string | null> {
  const derive = (color: (palette: CustomThemePalette, light: boolean) => string) =>
    palette ? color(palette, customThemeAppearance(palette) === 'light') : null
  const text = derive((p) => p.text)
  const raised = derive((p, light) => mix(p.card, p.text, light ? 0.07 : 0.1))
  return {
    '--background': derive((p) => p.background),
    '--foreground': text,
    '--card': derive((p) => p.card),
    '--card-foreground': text,
    '--popover': derive((p, light) =>
      light ? mix(p.card, '#ffffff', 0.5) : mix(p.card, p.text, 0.06),
    ),
    '--popover-foreground': text,
    '--primary': derive((p) => p.accent),
    '--primary-foreground': derive((p) => (luminance(p.accent) > 0.18 ? '#171717' : '#fafafa')),
    // The active workspace and screen button sits on the page, not on a panel.
    '--secondary': derive((p, light) => mix(p.background, p.text, light ? 0.12 : 0.14)),
    '--secondary-foreground': text,
    '--muted': raised,
    '--muted-foreground': derive((p, light) => mix(p.card, p.text, light ? 0.75 : 0.62)),
    '--accent': raised,
    '--accent-foreground': text,
    '--border': derive((p, light) => `${p.text}${light ? '4d' : '1a'}`),
    '--input': derive((p, light) => `${p.text}${light ? '61' : '26'}`),
    '--ring': derive((p) => mix(p.card, p.accent, 0.6)),
    '--chart-background': derive((p) => p.card),
  }
}

export function sanitizeCustomThemeName(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, CUSTOM_THEME_NAME_MAX_LENGTH).trim() : ''
}

function parseCustomTheme(value: unknown): CustomTheme | null {
  if (value === null || typeof value !== 'object') return null
  const { id, name, base, colors } = value as Record<string, unknown>
  if (typeof id !== 'string' || !/^custom-.+/.test(id)) return null
  if (colors === null || typeof colors !== 'object') return null
  const { background, card, text, accent } = colors as Record<string, unknown>
  const isHex = (color: unknown): color is string =>
    typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)
  if (!isHex(background) || !isHex(card) || !isHex(text) || !isHex(accent)) return null
  return {
    id: id as CustomThemeId,
    name: sanitizeCustomThemeName(name) || 'My theme',
    base: typeof base === 'string' ? base : '',
    colors: { background, card, text, accent },
  }
}

export function loadCustomThemes(): CustomTheme[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.flatMap((entry) => parseCustomTheme(entry) ?? []) : []
  } catch {
    return []
  }
}

export function findCustomTheme(id: string): CustomTheme | undefined {
  return loadCustomThemes().find((theme) => theme.id === id)
}

/** Adds a theme, or replaces the one with the same id. */
export function saveCustomTheme(theme: CustomTheme): void {
  const themes = loadCustomThemes()
  const index = themes.findIndex(({ id }) => id === theme.id)
  if (index < 0) themes.push(theme)
  else themes[index] = theme
  writeStorageOrThrow(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(themes))
}

export function deleteCustomTheme(id: CustomThemeId): void {
  const themes = loadCustomThemes().filter((theme) => theme.id !== id)
  writeStorageOrThrow(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(themes))
}

export function createCustomThemeId(): CustomThemeId {
  return `custom-${Math.random().toString(36).slice(2, 10).padEnd(8, '0')}`
}

/** "My theme", then "My theme 2", … */
export function nextCustomThemeName(themes: readonly CustomTheme[]): string {
  const names = new Set(themes.map(({ name }) => name))
  let name = 'My theme'
  for (let number = 2; names.has(name); number += 1) name = `My theme ${number}`
  return name
}
