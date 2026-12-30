import { useEffect, useState } from 'react'
import { resolveThemeCssColor } from '@/lib/resolveCssColor'
import { activeBuiltInPalette, onThemeChange, THEME_APPEARANCES } from '@/themeStorage'

/** Liveline paints a canvas and only understands hex and `rgb()` colors. */
function readChartColors() {
  const style = getComputedStyle(document.documentElement)
  return {
    theme: THEME_APPEARANCES[activeBuiltInPalette()],
    up: resolveThemeCssColor(style.getPropertyValue('--win'), 'rgb(34, 197, 94)'),
    text: resolveThemeCssColor(style.getPropertyValue('--foreground'), 'rgb(228, 228, 231)'),
    card: resolveThemeCssColor(style.getPropertyValue('--card'), 'rgb(24, 24, 27)'),
    muted: resolveThemeCssColor(
      style.getPropertyValue('--muted-foreground'),
      'rgb(161, 161, 170)',
    ),
    down: resolveThemeCssColor(style.getPropertyValue('--down'), 'rgb(239, 68, 68)'),
  }
}

export type BinaryChartColors = ReturnType<typeof readChartColors>

/** The active theme's chart colors. */
export function useBinaryChartColors(): BinaryChartColors {
  const [colors, setColors] = useState(readChartColors)
  useEffect(() => onThemeChange(() => setColors(readChartColors())), [])
  return colors
}
