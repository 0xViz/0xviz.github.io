import { useLayoutEffect, useRef, useState } from 'react'

function contentWidth(node: HTMLElement): number {
  const { paddingLeft, paddingRight } = getComputedStyle(node)
  return node.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight)
}

/**
 * Width inside the workspace scroller, `0` until it is measured before the first paint.
 *
 * Not `useContainerWidth` of react-grid-layout: it starts at 1280px, then counts the padding, and
 * is right only a frame or two later. A chart whose candles arrived in between kept the visible
 * range of the wrong width.
 */
export function useGridWidth() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const node = containerRef.current
    if (!node) return
    const measure = () => setWidth(contentWidth(node))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    let frame = 0
    // One frame later: resizing the grid inside the callback would loop the observer.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    })
    observer.observe(node)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return { width, containerRef }
}
