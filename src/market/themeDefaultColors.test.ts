import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { readThemedRecord, writeThemedRecord } from '../lib/themeColors.ts'
import { applyTheme, THEMES } from '../themeStorage.ts'
import { COLOR_PICKER_FLAT_COLORS } from '../widgetSettings/colorPickerPalette.ts'
import { createDefaultCandleColors, sanitizeCandleColors } from './candleColors.ts'
import { createDefaultRollingVwapSettings, sanitizeRollingVwapSettings } from './rollingVwapSettings.ts'
import { themeDefaultColors, withThemeDefaults } from './themeDefaultColors.ts'

/** `--card` of the themes with chart colors of their own, which is also their chart background. */
const CHART_BACKGROUND = {
  cream: '#FDF6E3',
  salmon: '#FFF1E5',
  terminal: '#0B0E14',
  crimson: '#FFFFFF',
  slate: '#FFFFFF',
  ledger: '#FFFFFF',
  atlas: '#FFFFFF',
  forecast: '#F0F0F0',
  vivid: '#1C1C1E',
  indigo: '#FFFFFF',
  print: '#F7F4EC',
} as const

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

function installBrowser(entries: Record<string, string> = {}) {
  const store = new Map(Object.entries(entries))
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
    document: {
      documentElement: {
        dataset: {},
        style: { setProperty() {}, removeProperty() {} },
        classList: { toggle() {} },
      },
    },
  })
}

describe('default chart colors of a theme', () => {
  afterEach(() => {
    installBrowser()
    applyTheme('neutral')
    Reflect.deleteProperty(globalThis, 'localStorage')
    Reflect.deleteProperty(globalThis, 'document')
  })

  it('shows candles, lines and markers at 3:1 or more on the chart of every theme that has its own', () => {
    installBrowser()
    const own = THEMES.filter((theme) => themeDefaultColors(theme) !== themeDefaultColors('neutral'))
    assert.deepEqual(own, Object.keys(CHART_BACKGROUND))
    for (const [theme, background] of Object.entries(CHART_BACKGROUND)) {
      applyTheme(theme as keyof typeof CHART_BACKGROUND)
      const { body } = createDefaultCandleColors()
      const colors = [body.rising, body.falling, ...['#D4D4D4', '#A3A3A3', '#737373', '#22C55E', '#EF4444'].map(withThemeDefaults)]
      for (const color of colors) assert.ok(contrast(color, background) >= 3, `${theme} ${color}`)
    }
  })

  it('never gives a color two roles, so a default can be translated back', () => {
    const roles = new Map<string, string>()
    for (const theme of THEMES) {
      const colors = Object.entries(themeDefaultColors(theme))
      assert.equal(new Set(colors.map(([, color]) => color)).size, colors.length, theme)
      for (const [role, color] of colors) {
        assert.equal(color, color.toUpperCase())
        assert.equal(roles.get(color) ?? role, role, `${theme} ${color}`)
        roles.set(color, role)
      }
    }
  })

  it('has no color of the picker as a default of its own, so a choice stays a choice', () => {
    const picker = new Set<string>(COLOR_PICKER_FLAT_COLORS)
    for (const theme of Object.keys(CHART_BACKGROUND) as (keyof typeof CHART_BACKGROUND)[]) {
      for (const [role, color] of Object.entries(themeDefaultColors(theme))) {
        if (role !== 'positive') assert.ok(!picker.has(color), `${theme} ${color}`)
      }
    }
  })

  it('gives a custom theme the defaults of its base, or readable ones when it changed sides', () => {
    const custom = (base: string, card: string, text: string) => ({
      id: 'custom-a', name: 'A', base, colors: { background: card, card, text, accent: text },
    })
    for (const [theme, expected] of [
      [custom('salmon', '#FFEEDD', '#111111'), 'salmon'],
      [custom('salmon', '#111111', '#EEEEEE'), 'neutral'],
      [custom('terminal', '#FFFFFF', '#111111'), 'cream'],
    ] as const) {
      installBrowser({ '0xdeck-custom-themes': JSON.stringify([theme]) })
      applyTheme('custom-a')
      assert.equal(withThemeDefaults('#DBDBDB'), themeDefaultColors(expected).up)
    }
  })

  it('translates colors with an opacity and leaves other colors and the object alone', () => {
    installBrowser()
    applyTheme('cream')
    assert.equal(withThemeDefaults('rgba(163, 163, 163, 0.7)'), 'rgba(122, 102, 83, 0.7)')
    const own = { a: '#112233', list: [{ id: 'x', color: '#abcdef' }], width: 2 }
    assert.equal(withThemeDefaults(own), own)
    applyTheme('black')
    assert.equal(withThemeDefaults('rgba(122, 102, 83, 0.7)'), 'rgba(163, 163, 163, 0.7)')
  })

  it('shows a chart saved in Black with the Cream defaults in Cream, and the other way round', () => {
    for (const [made, seen] of [['black', 'cream'], ['cream', 'black'], ['salmon', 'terminal'], ['vivid', 'print']] as const) {
      installBrowser()
      applyTheme(made)
      const candles = createDefaultCandleColors()
      writeThemedRecord('candles', 'p', candles, candles)
      writeThemedRecord('vwap', 'p', [{ id: 'v', settings: createDefaultRollingVwapSettings() }])
      applyTheme(seen)
      assert.deepEqual(sanitizeCandleColors(readThemedRecord('candles', 'p')), createDefaultCandleColors())
      const [{ settings }] = readThemedRecord('vwap', 'p') as [{ settings: unknown }]
      assert.deepEqual(sanitizeRollingVwapSettings(settings), createDefaultRollingVwapSettings())
      applyTheme(made)
      assert.deepEqual(readThemedRecord('candles', 'p'), candles)
    }
  })

  it('keeps chosen colors, also from the time when all themes shared them', () => {
    installBrowser({ candles: JSON.stringify({ p: { body: { rising: '#00FF00', falling: '#808080' } } }) })
    applyTheme('cream')
    const { body } = sanitizeCandleColors(readThemedRecord('candles', 'p'))
    assert.equal(body.rising, '#00FF00')
    assert.equal(body.falling, themeDefaultColors('cream').down)
    // Saved in Cream itself, a dark default is a choice.
    writeThemedRecord('candles', 'p', { body: { rising: '#DBDBDB' } })
    assert.deepEqual(readThemedRecord('candles', 'p'), { body: { rising: '#DBDBDB' } })
  })
})
