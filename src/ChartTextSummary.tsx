import { useEffect, useState } from 'react'

const REFRESH_MS = 5_000

type ChartTextSummaryProps = {
  /** What the chart shows, e.g. `BTC perpetual chart, Binance, 15m`. */
  description: string
  getLastPrice: () => number | undefined
}

/**
 * The chart is a canvas, so a screen reader finds nothing in it. This hidden sentence says what it
 * shows and the last price. It is not a live region, and it reads the price on a slow timer, so
 * live ticks neither announce themselves nor render the chart panel.
 */
export function ChartTextSummary({ description, getLastPrice }: ChartTextSummaryProps) {
  const [lastPrice, setLastPrice] = useState<number>()

  useEffect(() => {
    const read = () => setLastPrice(getLastPrice())
    const first = window.setTimeout(read, 1_000)
    const timer = window.setInterval(read, REFRESH_MS)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [description, getLastPrice])

  return (
    <p className="sr-only" data-testid="chart-text-summary">
      {description}.{' '}
      {lastPrice === undefined
        ? 'No price yet.'
        : `Last price ${lastPrice.toLocaleString('en-US')} USD.`}
    </p>
  )
}
