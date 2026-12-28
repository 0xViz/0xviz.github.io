import { useEffect, useState } from 'react'
import {
  appendTrendPoint,
  KPI_TREND_SECONDS,
  mergeTrendHistory,
  type TrendPoint,
} from '@/lib/kpiTrend'
import { createRequestCache } from '@/lib/requestCache'
import {
  fetchPriceHistory,
  perpTickerChannel,
  type PerpTicker,
  type TickerExchange,
} from '@/market/perpTicker'
import type { WidgetStreamConnectionState } from '@/widgets/stream/client'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const historyCache = createRequestCache()
const HISTORY_SHARE_MS = 10_000

export type KpiReading = {
  value: number | null
  changePercent: number | null
  trend: TrendPoint[]
  connection: WidgetStreamConnectionState
}

/** Mount one per exchange (`key`): a reading never mixes two of them. */
export function useBtcPriceKpi(exchange: TickerExchange): KpiReading {
  const [reading, setReading] = useState<KpiReading>({
    value: null,
    changePercent: null,
    trend: [],
    connection: 'connecting',
  })

  useEffect(() => {
    let active = true
    const loadHistory = () => {
      historyCache
        .share(exchange, HISTORY_SHARE_MS, () => fetchPriceHistory(exchange, KPI_TREND_SECONDS))
        .then(
          (history) => {
            if (!active) return
            setReading((current) => ({
              ...current,
              trend: mergeTrendHistory(history, current.trend),
            }))
          },
          () => {
            // The price does not need it: the line then starts with the live values.
          },
        )
    }
    const unsubscribe = subscribeWidgetStream(perpTickerChannel(exchange), {
      onStateChange: (connection) => {
        setReading((current) => ({ ...current, connection }))
        if (connection === 'open') loadHistory()
      },
      onMessage: (message) => {
        if (message.type !== 'event') return
        const { price, changePercent } = message.payload as PerpTicker
        const point = { time: Date.now() / 1000, value: price }
        setReading((current) => ({
          ...current,
          value: price,
          changePercent,
          trend: appendTrendPoint(current.trend, point),
        }))
      },
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [exchange])

  return reading
}
