import { useEffect, useRef, useState } from 'react'
import { ChevronDownIcon } from 'lucide-react'

/**
 * Last child of a scrolling menu: an arrow over its bottom edge while more rows are below. The
 * system hides scrollbars, so a cut-off list would look complete.
 */
export function MenuMoreBelow() {
  const endRef = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)

  useEffect(() => {
    const end = endRef.current
    if (!end) return
    const observer = new IntersectionObserver(([entry]) => setMore(!entry.isIntersecting), {
      root: end.parentElement,
      rootMargin: '0px 0px 4px',
    })
    observer.observe(end)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div ref={endRef} className="h-px" />
      {more && (
        <div aria-hidden data-slot="menu-more-below" className="pointer-events-none sticky -bottom-1 h-0">
          <div className="absolute inset-x-0 bottom-0 flex h-8 items-end justify-center bg-linear-to-t from-popover from-40% to-transparent pb-0.5">
            <ChevronDownIcon className="size-3.5 text-muted-foreground" />
          </div>
        </div>
      )}
    </>
  )
}
