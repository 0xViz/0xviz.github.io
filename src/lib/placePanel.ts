import type { Layout, LayoutItem } from 'react-grid-layout'

type Size = Pick<LayoutItem, 'w' | 'h'>
type Place = Pick<LayoutItem, 'x' | 'y'>

function overlaps(a: Place & Size, b: LayoutItem): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/**
 * The first place from row `fromY` down where a panel of this size covers no other one: column
 * `firstX` first, then left to right. Below every panel there is always one.
 */
export function firstFreePlace(
  layout: Layout,
  { w, h }: Size,
  cols: number,
  fromY: number,
  firstX = 0,
): Place {
  const columns = [firstX, ...Array.from({ length: Math.max(0, cols - w) + 1 }, (_, x) => x)]
  const end = layout.reduce((max, item) => Math.max(max, item.y + item.h), fromY)

  for (let y = fromY; y < end; y += 1) {
    const x = columns.find((x) => !layout.some((item) => overlaps({ x, y, w, h }, item)))
    if (x !== undefined) return { x, y }
  }
  return { x: firstX, y: end }
}

/**
 * The free place closest to `near`. Of equally close ones the one level with it, then the one
 * whose left edge is closer, which is the one to its right. A column is about two rows wide.
 */
export function nearestFreePlace(
  layout: Layout,
  { w, h }: Size,
  cols: number,
  near: Place & Size,
): Place {
  const end = layout.reduce((max, item) => Math.max(max, item.y + item.h), near.y + near.h)
  let best: Place = { x: 0, y: end }
  let bestScore = [Infinity]
  for (let y = 0; y <= end; y += 1) {
    for (let x = 0; x <= Math.max(0, cols - w); x += 1) {
      const dx = Math.max(0, near.x - (x + w), x - (near.x + near.w))
      const dy = Math.max(0, near.y - (y + h), y - (near.y + near.h))
      const score = [Math.hypot(dx * 2, dy), Math.abs(y - near.y), Math.abs(x - near.x), -x]
      const differs = score.findIndex((value, index) => value !== bestScore[index])
      if (differs === -1 || score[differs] >= (bestScore[differs] ?? Infinity)) continue
      if (layout.some((item) => overlaps({ x, y, w, h }, item))) continue
      best = { x, y }
      bestScore = score
    }
  }
  return best
}
