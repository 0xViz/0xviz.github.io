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
