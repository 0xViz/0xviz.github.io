/**
 * Saved viewport that reproduces the chart's first-open view from before it
 * showed 120 bars: the last 500 bars with the default right offset of 8, the
 * view these specs' geometry and pixel expectations were measured on.
 *
 * It is a viewport that follows the newest candle, so the app anchors it at the
 * newest loaded bar with the same width, exactly as the old default did
 * (`setVisibleLogicalRange(last 500)` then `scrollToPosition(8)`).
 */
export const LEGACY_VISIBLE_BARS = 500
const RIGHT_OFFSET = 8

export function legacyDefaultViewport(barCount: number) {
  const to = barCount - 1 + RIGHT_OFFSET
  return {
    version: 2,
    visibleLogicalRange: { from: to - (LEGACY_VISIBLE_BARS - 1), to },
    // Not used for a viewport that follows the newest candle; any valid range.
    visibleTimeRange: { from: 1, to: 2 },
    autoScale: true,
    priceRange: null,
    scaleMargins: { top: 0.1, bottom: 0.1 },
    rightOffset: RIGHT_OFFSET,
  }
}

export const VIEWPORT_STORAGE_KEY = '0xdeck-widget-market-chart-viewports'
