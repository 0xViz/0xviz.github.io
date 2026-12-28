import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { sanitizeCandleColors, candleColorsStore } from '../market/candleColors.ts'
import {
  loadWidgetMarketIndicatorPresentation,
  saveWidgetMarketIndicatorPresentation,
} from '../marketIndicatorPresentationStorage.ts'
import { applyTheme, type Theme } from '../themeStorage.ts'
import { copyPanelSettings } from './clonePanel.ts'
import {
  readThemedRecord,
  THEME_COLORS_STORAGE_KEY,
  withThemeColors,
  writeThemedRecord,
} from './themeColors.ts'

const memory = new Map<string, string>()
globalThis.localStorage = {
  get length() {
    return memory.size
  },
  key: (index: number) => [...memory.keys()][index] ?? null,
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
} as unknown as Storage
globalThis.document = {
  documentElement: { dataset: {}, style: { setProperty: () => {}, removeProperty: () => '' }, classList: { toggle: () => true } },
} as unknown as Document

const KEY = '0xdeck-widget-line-instances'
const show = (theme: Theme) => applyTheme(theme)
const line = (id: string, strokeColor?: string, width = 1) => ({ id, width, strokeColor })

beforeEach(() => {
  memory.clear()
  show('cream')
})

describe('theme colors', () => {
  it('keeps an edit in its own theme and shares everything that is not a color', () => {
    memory.set(KEY, JSON.stringify({ a: [line('l1', '#111111')], b: [line('l1', '#111111')] }))
    writeThemedRecord(KEY, 'a', [line('l1', '#ff0000', 3)])
    assert.deepEqual(readThemedRecord(KEY, 'a'), [line('l1', '#ff0000', 3)])

    show('black')
    assert.deepEqual(readThemedRecord(KEY, 'a'), [line('l1', '#111111', 3)])
    writeThemedRecord(KEY, 'a', [line('l1', '#00ff00', 2)])

    show('cream')
    assert.deepEqual(readThemedRecord(KEY, 'a'), [line('l1', '#ff0000', 2)])
    show('olive')
    assert.deepEqual(readThemedRecord(KEY, 'a'), [line('l1', '#111111', 2)])
    assert.deepEqual(readThemedRecord(KEY, 'b'), [line('l1', '#111111')])
  })

  it('gives a new object the default colors elsewhere and keeps a deleted one deleted', () => {
    writeThemedRecord(KEY, 'a', [line('old', '#111111'), line('new', '#ff0000')])
    show('black')
    assert.deepEqual(readThemedRecord(KEY, 'a'), [
      { id: 'old', width: 1 },
      { id: 'new', width: 1 },
    ])
    writeThemedRecord(KEY, 'a', [line('old', '#222222')])
    show('cream')
    assert.deepEqual(readThemedRecord(KEY, 'a'), [line('old', '#111111')])
  })

  it('recolors nested settings and opacity groups without touching other numbers', () => {
    const record = (color: string, opacity: number) => ({
      windowSettings: { minBars: 10 },
      bandColors: { band1: color },
      bandOpacities: { band1: opacity },
      upperOpacity: opacity,
    })
    writeThemedRecord(KEY, 'a', record('#111111', 40), record('#aaaaaa', 100))
    show('black')
    assert.deepEqual(withThemeColors(KEY, 'a', record('#111111', 40)), record('#aaaaaa', 100))
  })

  it('remembers candle colors per theme from the former shared record on', () => {
    memory.set('0xdeck-candle-colors', '{"rising":"#101010","falling":"#202020"}')
    const start = candleColorsStore.get('p')
    const edited = sanitizeCandleColors({ ...start, body: { ...start.body, rising: '#FF0000' } })
    candleColorsStore.set('p', edited)
    show('black')
    assert.deepEqual(candleColorsStore.get('p'), start)
    show('cream')
    assert.deepEqual(candleColorsStore.get('p'), edited)
  })

  it('remembers indicator colors, also when another theme goes back to the defaults', () => {
    saveWidgetMarketIndicatorPresentation('a', 'triple-ema', { color: '#ff0000' })
    show('black')
    assert.deepEqual(loadWidgetMarketIndicatorPresentation('a', 'triple-ema'), {})
    saveWidgetMarketIndicatorPresentation('a', 'triple-ema', {})
    show('cream')
    assert.deepEqual(loadWidgetMarketIndicatorPresentation('a', 'triple-ema'), { color: '#ff0000' })
  })

  it('reads a record changed by an older version as it is in the theme that saved it', () => {
    writeThemedRecord(KEY, 'a', [line('l1', '#111111')])
    memory.set(KEY, JSON.stringify({ a: [line('l2', '#ff0000')] }))
    assert.deepEqual(readThemedRecord(KEY, 'a'), [line('l2', '#ff0000')])
  })

  it('keeps widths, line styles and visibility in their own theme', () => {
    const record = (width: number, style: string, visible: boolean) => ({
      lineWidth: width,
      bandLineStyles: { band1: style },
      bandLineWidths: { band1: width },
      body: { visible },
      histogramWidthPercent: 30,
      hidden: false,
    })
    writeThemedRecord(KEY, 'a', record(3, 'dotted', false), record(1, 'solid', true))
    show('black')
    assert.deepEqual(readThemedRecord(KEY, 'a'), record(1, 'solid', true))
    writeThemedRecord(KEY, 'a', record(2, 'solid', true))
    show('cream')
    assert.deepEqual(readThemedRecord(KEY, 'a'), record(3, 'dotted', false))
  })

  it('starts every theme from the shared widths of colors stored before', () => {
    const styled = (strokeColor: string, lineWidth: number) => [{ id: 'l1', strokeColor, lineWidth }]
    memory.set(KEY, JSON.stringify({ a: styled('#00ff00', 3) }))
    memory.set(
      THEME_COLORS_STORAGE_KEY,
      JSON.stringify({
        a: {
          [KEY]: {
            '*': [['l1', { strokeColor: '#111111' }]],
            cream: [['l1', { strokeColor: '#ff0000' }]],
            black: [['l1', { strokeColor: '#00ff00' }]],
            savedIn: 'black',
          },
        },
      }),
    )
    assert.deepEqual(readThemedRecord(KEY, 'a'), styled('#ff0000', 3))
    writeThemedRecord(KEY, 'a', styled('#ff0000', 1))
    show('black')
    assert.deepEqual(readThemedRecord(KEY, 'a'), styled('#00ff00', 3))
    show('olive')
    assert.deepEqual(readThemedRecord(KEY, 'a'), styled('#111111', 3))
  })

  it('is cloned with the panel', () => {
    memory.set(KEY, JSON.stringify({ a: [line('l1', '#111111')] }))
    writeThemedRecord(KEY, 'a', [line('l1', '#ff0000')])
    copyPanelSettings(localStorage, 'a', 'copy')
    assert.deepEqual(readThemedRecord(KEY, 'copy'), [line('l1', '#ff0000')])
    show('black')
    assert.deepEqual(readThemedRecord(KEY, 'copy'), [line('l1', '#111111')])
  })
})
