import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ColorType } from 'lightweight-charts'
import { btcPerpetualCurrentPriceLineOptions } from './btcPerpetualCurrentPriceLineOptions.ts'
import {
  CHART_LABEL_TEXT_FALLBACK_COLOR,
  chartThemeChromeOptions,
  type ChartThemeChromeColors,
} from './chartThemeChrome.ts'

/** `--muted-foreground` resolved for the dark themes. */
const DARK = {
  background: 'transparent',
  text: 'rgb(250, 250, 250)',
  labelText: 'rgb(161, 161, 161)',
  fontFamily: 'sans-serif',
} satisfies ChartThemeChromeColors

/** `--muted-foreground` resolved for the light `cream` theme. */
const CREAM = {
  background: '#fdf6e3',
  text: 'rgb(47, 36, 28)',
  labelText: 'rgb(103, 87, 75)',
  fontFamily: 'sans-serif',
} satisfies ChartThemeChromeColors

/** Every series/plate option that would change a candle, price line or value plate. */
const SERIES_OR_PLATE_KEYS = [
  'priceLineColor',
  'priceLineVisible',
  'lastValueVisible',
  'seriesLastValueMode',
  'color',
  'upColor',
  'downColor',
  'wickUpColor',
  'borderUpColor',
]

type Leaf = { path: string; key: string; value: unknown }

/** Depth-first walk of the chrome object; returns every key/value pair with its dotted path. */
function walk(value: unknown, path = ''): Leaf[] {
  if (value === null || typeof value !== 'object') return []
  const leaves: Leaf[] = []
  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key
    leaves.push({ path: childPath, key, value: child })
    leaves.push(...walk(child, childPath))
  }
  return leaves
}

describe('chartThemeChromeOptions', () => {
  it('paints both axes in the opaque muted gray, never in the full-strength text colour', () => {
    for (const colors of [DARK, CREAM]) {
      const options = chartThemeChromeOptions(colors)
      assert.equal(options.layout?.textColor, colors.labelText)
      assert.equal(options.rightPriceScale?.textColor, colors.labelText)
      assert.notEqual(options.layout?.textColor, colors.text)
    }
  })

  it('keeps the background, pane separator and crosshair chrome unchanged', () => {
    const options = chartThemeChromeOptions(DARK)
    assert.deepEqual(options.layout?.background, {
      type: ColorType.Solid,
      color: 'transparent',
    })
    assert.equal(options.layout?.panes?.separatorColor, DARK.background)
    assert.equal(options.layout?.panes?.separatorHoverColor, 'rgba(250, 250, 250, 0.24)')
    assert.equal(options.layout?.panes?.enableResize, true)
    assert.equal(options.crosshair?.vertLine?.color, 'rgba(250, 250, 250, 0.25)')
    assert.equal(options.crosshair?.horzLine?.color, 'rgba(250, 250, 250, 0.25)')

    const cream = chartThemeChromeOptions(CREAM)
    assert.deepEqual(cream.layout?.background, {
      type: ColorType.Solid,
      color: '#fdf6e3',
    })
    assert.equal(cream.layout?.panes?.separatorColor, '#fdf6e3')
    assert.equal(cream.layout?.panes?.separatorHoverColor, 'rgba(47, 36, 28, 0.24)')
  })

  it('carries no series or label-plate option, so plates cannot follow the label ink', () => {
    for (const colors of [DARK, CREAM]) {
      const options = chartThemeChromeOptions(colors)
      const leaves = walk(options)
      for (const leaf of leaves) {
        // `color` is also the key of the two documented chrome surfaces: the
        // chart background and the crosshair lines (fixed chrome, asserted
        // above). Every other `color`-like key would be a series/plate style.
        const isChromeColor =
          leaf.path === 'layout.background.color' ||
          leaf.path === 'crosshair.vertLine.color' ||
          leaf.path === 'crosshair.horzLine.color'
        if (isChromeColor) continue
        assert.ok(
          !SERIES_OR_PLATE_KEYS.includes(leaf.key),
          `unexpected series/plate key ${leaf.path} in the theme chrome options`,
        )
      }
      assert.equal(options.layout?.background?.color, colors.background)
    }

    // The plate/box source stays the opaque full text token, so group 3 plates
    // are untouched by the label gray and keep their library auto-contrast glyph.
    assert.equal(
      btcPerpetualCurrentPriceLineOptions('rgb(250, 250, 250)').priceLineColor,
      'rgba(250, 250, 250, 0.25)',
    )
  })

  it('documents the label gray fallback as a 6-digit hex', () => {
    assert.match(CHART_LABEL_TEXT_FALLBACK_COLOR, /^#[0-9a-f]{6}$/i)
  })
})
