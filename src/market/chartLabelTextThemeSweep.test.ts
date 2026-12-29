import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { oklchCssColorToRgbString } from '../lib/resolveCssColor.ts'
import { THEME_APPEARANCES, THEMES } from '../themeStorage.ts'

/**
 * The BTC Perpetual chart's scale label text is the theme's existing muted role
 * (`--muted-foreground`), painted opaque. In every built-in theme it must be readable
 * on the chart backdrop (WCAG 1.4.3) and still quieter than the full text colour.
 *
 * The expectations are derived from the real `src/index.css`, so a new or edited palette
 * cannot silently drop out. The panel's own `readThemeColors().labelText` wiring lives in
 * `src/BtcPerpetualChartPanel.tsx` and is asserted only by `e2e/chart-label-gray.spec.ts`.
 */

type Rgb = { r: number; g: number; b: number }

type DeclarationBlock = {
  selectors: string[]
  declarations: Map<string, string>
}

/** WCAG 1.4.3 for text of this size. */
const MIN_CONTRAST_ON_BACKDROP = 4.5
/** The last price and body text stay clearly stronger than the axis. */
const MIN_CONTRAST_AGAINST_TEXT = 2

/** Contrast of the label gray per theme; a palette change must update it deliberately. */
const MEASURED_LABEL_CONTRAST = {
  neutral: { onBackdrop: 6.94, againstText: 2.48 },
  stone: { onBackdrop: 6.76, againstText: 2.48 },
  mauve: { onBackdrop: 6.86, againstText: 2.48 },
  taupe: { onBackdrop: 6.9, againstText: 2.44 },
  olive: { onBackdrop: 7.29, againstText: 2.24 },
  black: { onBackdrop: 8.13, againstText: 2.48 },
  cream: { onBackdrop: 6.4, againstText: 2.19 },
  salmon: { onBackdrop: 6.05, againstText: 2.16 },
  terminal: { onBackdrop: 6.52, againstText: 2.46 },
  crimson: { onBackdrop: 8.45, againstText: 2.22 },
  slate: { onBackdrop: 8.45, againstText: 2.22 },
  ledger: { onBackdrop: 8.45, againstText: 2.23 },
  atlas: { onBackdrop: 6.48, againstText: 2.27 },
  forecast: { onBackdrop: 6.44, againstText: 2.17 },
  vivid: { onBackdrop: 7.25, againstText: 2.35 },
  indigo: { onBackdrop: 6.92, againstText: 2.24 },
  print: { onBackdrop: 7.01, againstText: 2.19 },
} satisfies Record<string, { onBackdrop: number; againstText: number }>

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
)

/** Every flat CSS rule's selectors and custom-property declarations. */
function parseDeclarationBlocks(source: string): DeclarationBlock[] {
  const blocks: DeclarationBlock[] = []
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g
  let match: RegExpExecArray | null
  while ((match = rulePattern.exec(source)) !== null) {
    const selectors = match[1]
      .split(',')
      .map((selector) => selector.trim())
      .filter(Boolean)
    if (selectors.length === 0) continue
    const declarations = new Map<string, string>()
    for (const declaration of match[2].split(';')) {
      const separator = declaration.indexOf(':')
      if (separator < 0) continue
      const name = declaration.slice(0, separator).trim()
      const value = declaration.slice(separator + 1).trim()
      if (name.startsWith('--') && value !== '') declarations.set(name, value)
    }
    blocks.push({ selectors, declarations })
  }
  return blocks
}

const blocks = parseDeclarationBlocks(css)

/** `:root` defaults overlaid by the theme's own `[data-theme='<id>']` block. */
function themeDeclarations(theme: string): Map<string, string> {
  const declarations = new Map<string, string>()
  const themeSelector = `[data-theme='${theme}']`
  for (const block of blocks) {
    if (!block.selectors.includes(':root')) continue
    for (const [name, value] of block.declarations) declarations.set(name, value)
  }
  for (const block of blocks) {
    if (!block.selectors.includes(themeSelector)) continue
    for (const [name, value] of block.declarations) declarations.set(name, value)
  }
  return declarations
}

function parseHexColor(value: string): Rgb | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return null
  const hex =
    match[1].length === 3
      ? match[1]
          .split('')
          .map((char) => char + char)
          .join('')
      : match[1]
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  }
}

function parseRgbColor(value: string): Rgb | null {
  const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(value.trim())
  if (!match) return null
  return {
    r: Number.parseInt(match[1], 10),
    g: Number.parseInt(match[2], 10),
    b: Number.parseInt(match[3], 10),
  }
}

/** Resolve one declaration value (hex, `rgb()`, `oklch()` or `transparent`) to RGB bytes. */
function resolveColor(value: string): Rgb {
  return (
    parseHexColor(value) ??
    parseRgbColor(value) ??
    parseRgbColor(oklchCssColorToRgbString(value) ?? '') ??
    (() => {
      throw new Error(`unresolved theme color: ${value}`)
    })()
  )
}

function requireDeclaration(declarations: Map<string, string>, name: string): string {
  const value = declarations.get(name)
  if (!value) throw new Error(`missing theme declaration ${name}`)
  return value
}

/** The chart backdrop: `--chart-background`, or `--card`/`--background` when it is transparent. */
function backdropColor(declarations: Map<string, string>): Rgb {
  const chartBackground = requireDeclaration(declarations, '--chart-background')
  if (chartBackground !== 'transparent') return resolveColor(chartBackground)
  const card = declarations.get('--card')
  if (card) return resolveColor(card)
  return resolveColor(requireDeclaration(declarations, '--background'))
}

function channelLuminance(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(color: Rgb): number {
  return (
    0.2126 * channelLuminance(color.r) +
    0.7152 * channelLuminance(color.g) +
    0.0722 * channelLuminance(color.b)
  )
}

function contrast(a: Rgb, b: Rgb): number {
  const high = Math.max(luminance(a), luminance(b))
  const low = Math.min(luminance(a), luminance(b))
  return (high + 0.05) / (low + 0.05)
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

describe('chart scale label gray per theme', () => {
  it('covers every built-in theme', () => {
    // A new palette must be added to the sweep instead of silently dropping out.
    assert.equal(THEMES.length, 17)
    assert.deepEqual([...THEMES].sort(), Object.keys(MEASURED_LABEL_CONTRAST).sort())
  })

  for (const theme of THEMES) {
    it(`${theme}: the label gray is readable and quieter than the text`, () => {
      const declarations = themeDeclarations(theme)
      const text = resolveColor(requireDeclaration(declarations, '--foreground'))
      const label = resolveColor(requireDeclaration(declarations, '--muted-foreground'))
      const onBackdrop = contrast(label, backdropColor(declarations))
      const againstText = contrast(label, text)

      assert.deepEqual(
        { onBackdrop: round2(onBackdrop), againstText: round2(againstText) },
        MEASURED_LABEL_CONTRAST[theme as keyof typeof MEASURED_LABEL_CONTRAST],
      )
      assert.ok(onBackdrop >= MIN_CONTRAST_ON_BACKDROP)
      assert.ok(againstText >= MIN_CONTRAST_AGAINST_TEXT)
    })
  }

  it('dark themes use a mid gray below the near-white text and above the backdrop', () => {
    for (const theme of THEMES) {
      if (THEME_APPEARANCES[theme] === 'light') continue
      const declarations = themeDeclarations(theme)
      const text = resolveColor(requireDeclaration(declarations, '--foreground'))
      const label = resolveColor(requireDeclaration(declarations, '--muted-foreground'))
      const backdrop = backdropColor(declarations)
      // A mid gray is dimmer than the near-white full text, but still clearly above
      // the near-black chart backdrop (the real values are 6.5:1–8.1:1 on it).
      assert.ok(
        luminance(label) < luminance(text),
        `${theme}: expected a mid gray dimmer than the near-white text`,
      )
      assert.ok(
        luminance(label) > luminance(backdrop),
        `${theme}: expected the mid gray to sit above the dark backdrop`,
      )
    }
  })

  it('light themes use a darker-than-canvas gray that stays lighter than their near-black text', () => {
    for (const theme of THEMES) {
      if (THEME_APPEARANCES[theme] === 'dark') continue
      const declarations = themeDeclarations(theme)
      const text = resolveColor(requireDeclaration(declarations, '--foreground'))
      const label = resolveColor(requireDeclaration(declarations, '--muted-foreground'))
      const backdrop = backdropColor(declarations)
      // The inverse of the dark themes.
      assert.ok(luminance(label) < luminance(backdrop), `${theme}: darker than the canvas`)
      assert.ok(luminance(label) > luminance(text), `${theme}: lighter than the text`)
    }
  })

  it('every theme shows its market colors, accent and buttons readably on its panels', () => {
    for (const theme of THEMES) {
      const declarations = themeDeclarations(theme)
      const color = (name: string) => resolveColor(requireDeclaration(declarations, name))
      const card = color('--card')
      for (const name of ['--up', '--down', '--destructive']) {
        assert.ok(contrast(color(name), card) >= 4.5, `${theme} ${name}`)
      }
      // Taupe keeps the darker accent of its shadcn preset.
      if (theme !== 'taupe') {
        assert.ok(contrast(color('--primary'), card) >= 3, `${theme} --primary`)
      }
      assert.ok(
        contrast(color('--primary-foreground'), color('--primary')) >= 4.5,
        `${theme} --primary-foreground`,
      )
    }
  })
})
