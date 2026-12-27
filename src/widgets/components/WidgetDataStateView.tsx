import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { WidgetDataNotReadyState } from '@/widgets/data/types'

type WidgetDataStateViewProps = {
  state: WidgetDataNotReadyState
  loadingFallback?: ReactNode
  className?: string
}

export function WidgetDataStateView({
  state,
  loadingFallback,
  className,
}: WidgetDataStateViewProps) {
  if (state.status === 'loading') {
    return (
      <div className={cn('min-h-0 flex-1', className)}>
        {loadingFallback ?? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="min-h-16 w-full flex-1" />
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex min-h-16 flex-col justify-center gap-1 rounded-md px-1 py-2',
        className,
      )}
    >
      <p className="text-xs font-medium text-destructive">Could not load data</p>
      <p className="text-xs text-muted-foreground">{state.message}</p>
    </div>
  )
}
