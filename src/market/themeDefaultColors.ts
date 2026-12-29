import { activeBuiltInPalette, THEMES, type BuiltInTheme } from '../themeStorage.ts'
import { BTC_PERPETUAL_CANDLESTICK_COLORS } from './btcPerpetualCandleColors.ts'
import { MARKET_SEMANTIC_POSITIVE_COLOR } from './marketSemanticColors.ts'
import { MARKET_STYLE_PALETTE, marketStyleColorWithOpacity } from './marketStylePalette.ts'

/** What a default color is used for. `up` and `down` also color the volume profile bars. */
type DefaultColorRole = 'up' | 'down' | 'light' | 'medium' | 'dark' | 'subtle' | 'positive'

type DefaultColors = Readonly<Record<DefaultColorRole, string>>

/** The defaults in the code, made for a dark chart. */
const DARK_DEFAULTS: DefaultColors = {
  up: BTC_PERPETUAL_CANDLESTICK_COLORS.upColor,
  down: BTC_PERPETUAL_CANDLESTICK_COLORS.downColor,
  light: MARKET_STYLE_PALETTE.light,
  medium: MARKET_STYLE_PALETTE.medium,
  dark: MARKET_STYLE_PALETTE.dark,
  subtle: MARKET_STYLE_PALETTE.subtle,
  positive: MARKET_SEMANTIC_POSITIVE_COLOR,
}

/**
 * Default chart colors of the themes that have their own.
 *
 * Each default in the code has a counterpart with the same role: the prominent line stays the most
 * prominent one. Candles, lines (all but `subtle`) and position markers reach 3:1 on the chart of
 * their theme. A default without a role, like the red of a sell marker, is readable on all of them.
 *
 * A color must never have two roles, not even in two themes, because a default is also translated
 * back. `medium` is a gray in every theme, because it also marks what is inactive, like the bars
 * below a threshold. A default must not be a color of the picker either: that would turn a choice
 * into a default.
 */
const THEME_DEFAULTS: Partial<Record<BuiltInTheme, DefaultColors>> = {
  cream: { up: '#957B60', down: '#4A3A2E', light: '#3F3127', medium: '#7A6653', dark: '#998570', subtle: '#B3A28D', positive: '#178A43' },
  salmon: { up: '#0F5962', down: '#990F3D', light: '#33302E', medium: '#7D6A5A', dark: '#97816F', subtle: '#BFAE9E', positive: '#178A43' },
  terminal: { up: '#35D39A', down: '#FF6B6B', light: '#F59E0B', medium: '#7C8BA1', dark: '#22D3EE', subtle: '#4B5768', positive: '#22C55E' },
  crimson: { up: '#006BA2', down: '#DB444B', light: '#1F2A33', medium: '#5E7382', dark: '#81919C', subtle: '#B4BEC5', positive: '#178A43' },
  slate: { up: '#4D6F91', down: '#D96550', light: '#2B2B2B', medium: '#686868', dark: '#8C8C8C', subtle: '#BDBDBD', positive: '#178A43' },
  ledger: { up: '#0274B6', down: '#C18B2E', light: '#1C2B3A', medium: '#757575', dark: '#8E8A80', subtle: '#C2BEB4', positive: '#178A43' },
  atlas: { up: '#00857C', down: '#C0446D', light: '#4C51A5', medium: '#8290A0', dark: '#C96524', subtle: '#B7C0CA', positive: '#178A43' },
  forecast: { up: '#008FD5', down: '#F74D2F', light: '#3C3C3C', medium: '#848484', dark: '#AE842B', subtle: '#B0B0B0', positive: '#178A43' },
  vivid: { up: '#92E82A', down: '#FA114F', light: '#00F5EA', medium: '#9A9AA0', dark: '#76767C', subtle: '#54545A', positive: '#22C55E' },
  indigo: { up: '#635BFF', down: '#8792A2', light: '#0A2540', medium: '#7F8B9D', dark: '#3CA0BC', subtle: '#B8C1CD', positive: '#178A43' },
  print: { up: '#315B49', down: '#B6533B', light: '#1E1E1C', medium: '#8C8676', dark: '#A67C12', subtle: '#BDB7A6', positive: '#178A43' },
}

/** The default chart colors of a built-in theme by role. */
export function themeDefaultColors(theme: BuiltInTheme): DefaultColors {
  return THEME_DEFAULTS[theme] ?? DARK_DEFAULTS
}

const ROLES = new Map<string, DefaultColorRole>()
for (const theme of THEMES) {
  for (const [role, color] of Object.entries(themeDefaultColors(theme))) {
    ROLES.set(color, role as DefaultColorRole)
  }
}

/** The active theme's counterpart of a default color of any theme. */
function counterpart(hex: string): string | undefined {
  const role = ROLES.get(hex.toUpperCase())
  return role && themeDefaultColors(activeBuiltInPalette())[role]
}

function themeColor(color: string): string {
  if (color.startsWith('#')) {
    const next = counterpart(color)
    return next === undefined || next === color.toUpperCase() ? color : next
  }
  const channels = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(color)
  if (!channels) return color
  const hex = channels.slice(1, 4).map((channel) => Number(channel).toString(16).padStart(2, '0'))
  const next = counterpart(`#${hex.join('')}`)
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
