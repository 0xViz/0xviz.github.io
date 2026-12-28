export type WidgetDataQuerySource = 'candles'

export type WidgetDataNotReadyState =
  | { status: 'loading' }
  | {
      status: 'error'
      message: string
      /** The user pressed Retry and the answer is not there yet. */
      retrying?: boolean
    }
