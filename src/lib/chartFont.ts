/** The font Lightweight Charts uses by default, which most themes keep. */
const DEFAULT_CHART_FONT = "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif"

/**
 * The font of the chart's labels: the theme's `--chart-font`, or the default without one.
 *
 * A canvas does not repaint once a web font arrives, so the default is used until the file is there.
 * `onChartFontLoaded` tells when to read this again.
 */
export function chartFontFamily(): string {
  const font = getComputedStyle(document.documentElement).getPropertyValue('--chart-font').trim()
  if (!font) return DEFAULT_CHART_FONT
  if (document.fonts.check(`12px ${font}`)) return font
  // A file that cannot be loaded leaves the default font.
  document.fonts.load(`12px ${font}`).catch(() => {})
  return DEFAULT_CHART_FONT
}

export function onChartFontLoaded(listener: () => void): () => void {
  document.fonts.addEventListener('loadingdone', listener)
  return () => document.fonts.removeEventListener('loadingdone', listener)
}
