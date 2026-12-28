import { activeAppearance } from '../themeStorage.ts'
import { BTC_PERPETUAL_CANDLESTICK_COLORS } from './btcPerpetualCandleColors.ts'
import { MARKET_SEMANTIC_POSITIVE_COLOR } from './marketSemanticColors.ts'
import { MARKET_STYLE_PALETTE, marketStyleColorWithOpacity } from './marketStylePalette.ts'

/**
 * Default chart colors on light themes.
 *
 * The defaults in the code are made for a dark chart. On a light one each of them has its own
 * counterpart with the same role: the prominent line stays the most prominent one and the rising
 * candle stays the lighter one, all of them warm like Cream. Candles, lines and position markers
 * reach 3:1 on the Cream chart. A default that is not listed is readable on both.
 *
 * Every pair must be unique in both columns, because a default is also translated back.
 */
export const LIGHT_THEME_DEFAULT_COLORS: Readonly<Record<string, string>> = {
  /** Candles, and the volume profile bars that share their colors. */
  [BTC_PERPETUAL_CANDLESTICK_COLORS.upColor]: '#957B60',
  [BTC_PERPETUAL_CANDLESTICK_COLORS.downColor]: '#4A3A2E',
  [MARKET_STYLE_PALETTE.light]: '#3F3127',
  [MARKET_STYLE_PALETTE.medium]: '#7A6653',
  [MARKET_STYLE_PALETTE.dark]: '#998570',
  [MARKET_STYLE_PALETTE.subtle]: '#B3A28D',
  /** The red counterpart is readable on both. */
  [MARKET_SEMANTIC_POSITIVE_COLOR]: '#178A43',
}

const TO_LIGHT = new Map(Object.entries(LIGHT_THEME_DEFAULT_COLORS))
const TO_DARK = new Map([...TO_LIGHT].map(([dark, light]) => [light, dark]))

function themeColor(color: string): string {
  const defaults = activeAppearance() === 'light' ? TO_LIGHT : TO_DARK
  if (color.startsWith('#')) return defaults.get(color.toUpperCase()) ?? color
  const channels = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(color)
  if (!channels) return color
  const hex = channels.slice(1, 4).map((channel) => Number(channel).toString(16).padStart(2, '0'))
  const next = defaults.get(`#${hex.join('')}`.toUpperCase())
  return next ? marketStyleColorWithOpacity(next, Number(channels[4]) * 100) : color
}

/**
 * `value` (a color, or any settings record) with every default color as the active theme has it.
 * Other colors stay, and so does the object itself when nothing in it changes.
 */
export function withThemeDefaults<T>(value: T): T {
  if (typeof value === 'string') return themeColor(value) as T
  if (value === null || typeof value !== 'object') return value
  let changed = false
  const entries = Object.entries(value).map(([key, field]) => {
    const next = withThemeDefaults(field)
    if (next !== field) changed = true
    return [key, next] as const
  })
  if (!changed) return value
  return (Array.isArray(value) ? entries.map(([, field]) => field) : Object.fromEntries(entries)) as T
}
