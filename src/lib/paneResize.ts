/** Smallest height of a strip and of the chart above them, in pixels. */
export const MIN_STRIP_HEIGHT = 36
export const MIN_CHART_HEIGHT = 80

/**
 * Heights after the border above pane `index` moved down by `delta` pixels: the pane above it
 * gets what that pane loses. The first pane is the chart. No pane gets smaller than its minimum.
 */
export function movePaneBorder(
  heights: readonly number[],
  index: number,
  delta: number,
): number[] {
  const minimum = (pane: number) => (pane === 0 ? MIN_CHART_HEIGHT : MIN_STRIP_HEIGHT)
  const up = Math.max(0, heights[index - 1] - minimum(index - 1))
  const down = Math.max(0, heights[index] - minimum(index))
  const moved = Math.min(down, Math.max(-up, delta))
  return heights.map((height, pane) => {
    if (pane === index - 1) return height + moved
    return pane === index ? height - moved : height
  })
}
