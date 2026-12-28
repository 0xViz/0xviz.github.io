import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { WidgetDataNotReadyState } from '@/widgets/data/types'

type WidgetDataStateViewProps = {
  state: WidgetDataNotReadyState
  loadingFallback?: ReactNode
  /** Shows a Retry button. Pass it only when the widget also retries by itself. */
  onRetry?: () => void
  className?: string
}

export function WidgetDataStateView({
  state,
  loadingFallback,
  onRetry,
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
      {onRetry && (
        <>
          <p className="text-xs text-muted-foreground">Trying again automatically.</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-1 self-start"
            aria-disabled={state.retrying}
            onClick={state.retrying ? undefined : onRetry}
          >
            {state.retrying ? 'Retrying…' : 'Retry'}
          </Button>
        </>
      )}
    </div>
  )
}
