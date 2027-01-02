/**
 * Draws the last 24 hours of Binance BTCUSDT into the browser tab icon.
 *
 * It joins the one-hour candle channel the widgets use, so a chart on `1H` shares its connection.
 * In `relay` mode, whose suites count requests, the icon of `index.html` stays.
 */
import { MARKET_DATA_SOURCE } from '@/api/marketDataSource'
import {
  FAVICON_CANDLES,
  faviconLinePath,
  faviconSvg,
  mergeFaviconCandles,
  type FaviconCandle,
} from '@/lib/faviconLine'
import { fetchBinanceKlinesLatest } from '@/market/binanceKlinesDirect'
import { marketKlineChannelForInterval, type MarketCandle } from '@/market/types'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const REDRAW_MS = 2000
/** Without live data for this long the end of the line is no longer the price. */
const STALE_MS = 120_000
/** After a failed request for the past. */
const RETRY_MS = 60_000

export function startLiveFavicon(): void {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (MARKET_DATA_SOURCE !== 'direct' || !link) return

  const staticIcon = link.href
  let candles: FaviconCandle[] = []
  let drawnAt = 0
  let receivedAt = 0
  let askedAt = 0
  let isLoading = false

  const show = (href: string) => {
    if (link.href !== href) link.href = href
  }

  const draw = () => {
    if (candles.length < FAVICON_CANDLES) return show(staticIcon)
    drawnAt = Date.now()
    const svg = faviconSvg(faviconLinePath(candles.map((candle) => candle.close)))
    show(`data:image/svg+xml,${encodeURIComponent(svg)}`)
  }

  const loadPast = async () => {
    if (isLoading || Date.now() - askedAt < RETRY_MS) return
    isLoading = true
    askedAt = Date.now()
    try {
      const past = await fetchBinanceKlinesLatest('1h', FAVICON_CANDLES)
      candles = mergeFaviconCandles(candles, past.candles)
      draw()
    } catch {
      // A later candle asks again.
    } finally {
      isLoading = false
    }
  }

  subscribeWidgetStream(marketKlineChannelForInterval('binance', '1h'), {
    onStateChange: (state) => {
      if (state === 'open') {
        if (candles.length < FAVICON_CANDLES) void loadPast()
        return
      }
      if (Date.now() - receivedAt > STALE_MS) show(staticIcon)
    },
    onMessage: (message) => {
      if (message.type !== 'event') return
      const candle = message.payload as MarketCandle
      receivedAt = Date.now()
      const isNewHour = candle.time !== candles.at(-1)?.time
      candles = mergeFaviconCandles(candles, [candle])
      if (candles.length < FAVICON_CANDLES) void loadPast()
      // No timer: a hidden tab slows timers down, but its messages still arrive.
      if (isNewHour || Date.now() - drawnAt >= REDRAW_MS) draw()
    },
  })
}
