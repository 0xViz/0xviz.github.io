export type WidgetDataQuerySource = 'candles'

export type WidgetDataNotReadyState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
