import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  CUSTOM_THEMES_STORAGE_KEY,
  customThemeAppearance,
  customThemeTokens,
  deleteCustomTheme,
  findCustomTheme,
  loadCustomThemes,
  nextCustomThemeName,
  saveCustomTheme,
  type CustomTheme,
} from '../customThemes.ts'
import { loadTheme, THEME_STORAGE_KEY } from '../themeStorage.ts'
import {
  copyThemeColors,
  deleteThemeColors,
  THEME_COLORS_STORAGE_KEY,
} from './themeColors.ts'

const memory = new Map<string, string>()
globalThis.localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
} as unknown as Storage

const DARK = { background: '#101820', card: '#182430', text: '#f0f0f0', accent: '#ffb000' }
const LIGHT = { background: '#ffffff', card: '#fafafa', text: '#202020', accent: '#203080' }
const theme = (id: string, name = 'Mine'): CustomTheme => ({
  id: `custom-${id}`,
  name,
  base: 'black',
  colors: DARK,
})

beforeEach(() => memory.clear())

describe('custom themes', () => {
  it('adds, replaces and deletes a theme', () => {
    saveCustomTheme(theme('a'))
    saveCustomTheme(theme('b'))
    saveCustomTheme(theme('a', 'Renamed'))
    assert.deepEqual(loadCustomThemes(), [theme('a', 'Renamed'), theme('b')])
    deleteCustomTheme('custom-a')
    assert.equal(findCustomTheme('custom-a'), undefined)
    assert.deepEqual(loadCustomThemes(), [theme('b')])
  })

  it('drops entries it cannot use', () => {
    const bad = [null, { ...theme('x'), id: 'neutral' }, { ...theme('y'), colors: { ...DARK, card: 'red' } }]
    memory.set(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify([...bad, theme('a')]))
    assert.deepEqual(loadCustomThemes(), [theme('a')])
    memory.set(CUSTOM_THEMES_STORAGE_KEY, '{')
    assert.deepEqual(loadCustomThemes(), [])
  })

  it('is restored as the saved theme, and Neutral once it is gone', () => {
    saveCustomTheme(theme('a'))
    memory.set(THEME_STORAGE_KEY, 'custom-a')
    assert.equal(loadTheme(), 'custom-a')
    deleteCustomTheme('custom-a')
    assert.equal(loadTheme(), 'neutral')
  })

  it('names a new theme so that it can be told apart', () => {
    assert.equal(nextCustomThemeName([]), 'My theme')
    assert.equal(nextCustomThemeName([theme('a', 'My theme'), theme('b', 'My theme 2')]), 'My theme 3')
  })

  it('derives valid colors for every token and none without a palette', () => {
    assert.equal(customThemeAppearance(DARK), 'dark')
    assert.equal(customThemeAppearance(LIGHT), 'light')
    for (const palette of [DARK, LIGHT]) {
      const tokens = customThemeTokens(palette)
      for (const color of Object.values(tokens)) assert.match(color ?? '', /^#[0-9a-f]{6}([0-9a-f]{2})?$/)
      assert.equal(tokens['--background'], palette.background)
      assert.equal(tokens['--chart-background'], palette.card)
    }
    assert.equal(customThemeTokens(DARK)['--primary-foreground'], '#171717')
    assert.equal(customThemeTokens(LIGHT)['--primary-foreground'], '#fafafa')
    assert.deepEqual(new Set(Object.values(customThemeTokens())), new Set([null]))
  })

  it('takes the chart colors of the copied theme and forgets them on delete', () => {
    const before = { p: { k: { black: { c: '#111111' }, '*': { c: '#222222' }, savedIn: 'black' } } }
    memory.set(THEME_COLORS_STORAGE_KEY, JSON.stringify(before))
    const stored = () => JSON.parse(memory.get(THEME_COLORS_STORAGE_KEY) ?? '')
    copyThemeColors('black', 'custom-a')
    assert.deepEqual(stored().p.k['custom-a'], { c: '#111111' })
    deleteThemeColors('custom-a')
    assert.deepEqual(stored(), before)
  })
})
