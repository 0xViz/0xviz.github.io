import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { readThemedRecord, writeThemedRecord } from '../lib/themeColors.ts'
import { applyTheme } from '../themeStorage.ts'
import { createDefaultCandleColors, sanitizeCandleColors } from './candleColors.ts'
import { createDefaultRollingVwapSettings, sanitizeRollingVwapSettings } from './rollingVwapSettings.ts'
import { LIGHT_THEME_DEFAULT_COLORS, withThemeDefaults } from './themeDefaultColors.ts'

const CREAM_CHART = '#FDF6E3'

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

describe('default colors of a light theme', () => {
  afterEach(() => {
    installBrowser()
    applyTheme('neutral')
    Reflect.deleteProperty(globalThis, 'localStorage')
    Reflect.deleteProperty(globalThis, 'document')
  })

  it('shows candles, lines and markers at 3:1 or more on the Cream chart', () => {
    installBrowser()
    applyTheme('cream')
    const { body } = createDefaultCandleColors()
    const colors = [body.rising, body.falling, ...['#D4D4D4', '#A3A3A3', '#737373', '#22C55E', '#EF4444'].map(withThemeDefaults)]
    for (const color of colors) assert.ok(contrast(color, CREAM_CHART) >= 3, color)
  })

  it('has one unique counterpart for every default, so it can be translated back', () => {
    const all = Object.entries(LIGHT_THEME_DEFAULT_COLORS).flat()
    assert.equal(new Set(all).size, all.length)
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
    for (const [made, seen] of [['black', 'cream'], ['cream', 'black']] as const) {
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
    assert.equal(body.falling, LIGHT_THEME_DEFAULT_COLORS['#808080'])
    // Saved in Cream itself, a dark default is a choice.
    writeThemedRecord('candles', 'p', { body: { rising: '#DBDBDB' } })
    assert.deepEqual(readThemedRecord('candles', 'p'), { body: { rising: '#DBDBDB' } })
  })
})
