import { useEffect, useState, useSyncExternalStore } from 'react'
import type { LiveCandleDelay } from '@/market/liveCandleDelay'

const REFRESH_MS = 5_000

type ChartTextSummaryProps = {
  /** What the chart shows, e.g. `BTC Perp Chart, Binance, 15m`. */
  description: string
  getLastPrice: () => number | undefined
  delay: LiveCandleDelay
}

/**
 * The chart is a canvas, so a screen reader finds nothing in it. This hidden sentence says what it
 * shows, the last price and whether live data is late. It is not a live region, and it reads the price on a slow timer, so
 * live ticks neither announce themselves nor render the chart panel.
 */
export function ChartTextSummary({ description, getLastPrice, delay }: ChartTextSummaryProps) {
  const [lastPrice, setLastPrice] = useState<number>()
  const delayNotice = useSyncExternalStore(delay.subscribe, delay.getNotice)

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
      {delayNotice !== null && ` ${delayNotice}.`}
    </p>
  )
}
