import type { ReactNode, Ref } from 'react'
import { cn } from '@/lib/utils'

/**
 * The one label style on the chart, shaped like Liveline's price badge: on the start and end line
 * and at the live price. The chart places it through `ref`: `data-side` is `right` or `left` of
 * what it points at, or `none` without a tail, and `data-short` leaves out the word. In a narrow
 * chart it is small and wordless.
 */
export function BinaryBadge({
  ref,
  word,
  title,
  tone = 'text-foreground',
  isStrong = false,
  isCompact = false,
  below,
  children,
}: {
  ref: Ref<HTMLDivElement>
  word?: string
  title: string
  /** Color class of the value. */
  tone?: string
  isStrong?: boolean
  /** A step smaller in a wide chart. */
  isCompact?: boolean
  /** Hangs below the badge and does not count for its size. */
  below?: ReactNode
  children: ReactNode
}) {
  return (
    <div
      ref={ref}
      title={title}
      className={cn(
        'group pointer-events-none invisible absolute top-0 left-0 flex items-center px-0.5 drop-shadow-md transition-colors duration-500 data-[side=left]:flex-row-reverse @lg:px-1',
        isStrong ? 'text-foreground' : 'text-secondary',
      )}
    >
      <svg
        viewBox="0 0 7 14"
        aria-hidden
        className="-mr-px h-2 w-1 fill-current group-data-[side=left]:mr-0 group-data-[side=left]:-ml-px group-data-[side=left]:rotate-180 group-data-[side=none]:hidden @lg:h-3.5 @lg:w-1.75"
      >
        <path d="M7 0C6 4 3 5.5 0 7C3 8.5 6 10 7 14Z" />
      </svg>
      <div
        className={cn(
          'flex items-baseline gap-1.5 rounded-full bg-current px-1.5 py-0.5 whitespace-nowrap',
          isCompact ? '@lg:px-2.5' : '@lg:px-3 @lg:py-1',
        )}
      >
        {word && (
          <span
            className={cn(
              'hidden text-[11px] font-medium transition-colors duration-500 group-data-[short=true]:hidden @lg:inline',
              isStrong ? 'text-background/70' : 'text-muted-foreground',
            )}
          >
            {word}
          </span>
        )}{' '}
        <span
          className={cn(
            'font-mono text-[11px]/3 font-semibold tabular-nums transition-colors duration-500',
            isCompact ? '@lg:text-[15px]/5' : '@lg:text-lg/6',
            isStrong ? 'text-background' : tone,
          )}
        >
          {children}
        </span>
      </div>
      {below}
    </div>
  )
}
