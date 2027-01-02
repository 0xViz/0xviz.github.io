import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../perf/workload.mjs'
import { HISTORY_PANEL, seedHistoryWorkspace } from '../perf/history-workload.mjs'

/**
 * `relay` mode: candles that the backend or the browser missed are on the chart once the
 * connection is back, each once. `direct` mode never asks the backend.
 */

const START_MS = 1_800_000_000_000
const VIEWPORTS = '0xdeck-widget-market-chart-viewports'
type Exchange = 'binance' | 'hyperliquid'

/** The backend knows a candle for every minute up to the page's clock. */
async function openChart(page: Page, exchange: Exchange) {
  const symbol = exchange === 'binance' ? 'BTCUSDT' : 'BTC'
  const feed = { nowMs: START_MS + 5_000, sockets: [] as WebSocketRoute[], reads: [] as string[] }
  const candleAt = (time: number, close = 50_000 + ((time / 60) % 7)) => ({
    symbol, interval: '1m', time, open: 50_000, high: 50_050, low: 49_950, close, volume: 10,
    closed: (time + 60) * 1000 <= feed.nowMs,
  })
  await page.clock.install({ time: feed.nowMs })
  await seedHistoryWorkspace(page.context())
  await page.addInitScript(
    ({ panel, exchange }) =>
      localStorage.setItem('0xdeck-widget-market-exchanges', JSON.stringify({ [panel]: exchange })),
    { panel: HISTORY_PANEL, exchange },
  )
  await mockApi(page, new Map())
  await page.route(/^https:\/\//, (route) => route.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!localhost)/, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/') && url.pathname.includes('/klines'),
    (route) => {
      const { pathname, searchParams } = new URL(route.request().url())
      feed.reads.push(pathname + '?' + searchParams)
      const newest = Math.floor(feed.nowMs / 60_000) * 60
      const end = searchParams.has('before') ? Number(searchParams.get('before')) - 60 : newest
      const count = Number(searchParams.get('limit') ?? 500)
      const candles = Array.from({ length: count }, (_, index) => candleAt(end - (count - 1 - index) * 60))
      return route.fulfill({ json: { exchange, symbol, interval: '1m', candles } })
    },
  )
  await page.routeWebSocket(/\/api\/ws\//, (socket) => {
    if (decodeURIComponent(socket.url()).includes('kline')) feed.sockets.push(socket)
  })
  await page.goto('/')
  await expect(page.getByTestId('btc-perp-chart')).toHaveAttribute('aria-hidden', 'false', {
    timeout: 30_000,
  })
  await expect.poll(() => feed.sockets.length).toBe(1)

  return {
    feed,
    send(minute: number, close: number) {
      const socket = feed.sockets.at(-1)!
      socket.send(
        JSON.stringify({
          type: 'event',
          channel: decodeURIComponent(socket.url().split('/api/ws/')[1]),
          timestamp: new Date(feed.nowMs).toISOString(),
          payload: candleAt(START_MS / 1000 + minute * 60, close),
        }),
      )
    },
    async runFor(ms: number) {
      feed.nowMs += ms
      await page.clock.runFor(ms)
    },
  }
}

/** The places and times of the first and last candle in view; a hole makes them differ. */
async function candlesInView(page: Page) {
  await page.getByTestId('btc-perp-chart').dispatchEvent('pointerup')
  await page.clock.runFor(400)
  const { visibleLogicalRange: places, visibleTimeRange: times } = await page.evaluate(
    ([key, panel]) => JSON.parse(localStorage.getItem(key)!)[panel]['1m'],
    [VIEWPORTS, HISTORY_PANEL] as const,
  )
  const first = Math.max(0, Math.ceil(places.from))
  const last = first + (times.to - times.from) / 60
  return { newest: times.to as number, rightGap: places.to - last }
}

for (const exchange of ['binance', 'hyperliquid'] as const) {
  for (const [cut, title] of [
    ['browser', 'the browser was cut off'],
    ['backend', 'the backend was cut off'],
    ['silent', 'the connection was silent for 30 seconds'],
  ] as const) {
    test(`${exchange}: no candle is missing after ${title}`, async ({ page }) => {
      const { feed, send, runFor } = await openChart(page, exchange)
      const summary = page.getByTestId('chart-text-summary')
      send(0, 50_111)
      await runFor(6_000)
      await expect(summary).toContainText('50,111')
      const before = await candlesInView(page)
      expect(before.newest).toBe(START_MS / 1000)
      const reads = feed.reads.length

      if (cut === 'browser') {
        await feed.sockets[0].close()
        await expect(page.getByText('Live reconnecting…')).toBeVisible()
      }
      // Ten minutes pass; the next live candle is the one of minute 10.
      feed.nowMs += 600_000
      await page.clock.setSystemTime(feed.nowMs)
      if (cut === 'backend') send(10, 50_222)
      if (cut === 'silent') await runFor(31_000)
      await expect
        .poll(async () => {
          await page.clock.runFor(250)
          return feed.sockets.length
        })
        .toBe(2)
      send(10, 50_222)
      await expect.poll(() => feed.reads.length).toBeGreaterThan(reads)
      await page.clock.runFor(6_000)
      await expect(page.getByText('Live reconnecting…')).toHaveCount(0)
      await expect(summary).toContainText('50,222')

      const after = await candlesInView(page)
      expect(after.newest).toBe(START_MS / 1000 + 600)
      // The chart follows the newest candle, so its distance to the edge only stays when none is missing.
      expect(Math.abs(after.rightGap - before.rightGap)).toBeLessThan(1)
    })
  }
}

test('direct mode fills the same hole from the exchange and never asks the backend', async ({ page }) => {
  // The tab icon has its own 1h feed, which would count as one of the chart's.
  await page.route('**/src/liveFavicon.ts*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export const startLiveFavicon = () => {}',
    }),
  )
  await page.route('**/src/api/marketDataSource.ts*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: "export const MARKET_DATA_SOURCE = 'direct'",
    }),
  )
  const backend: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) backend.push(request.url())
  })
  page.on('websocket', (socket) => {
    if (socket.url().includes('/api/ws/')) backend.push(socket.url())
  })

  let nowMs = START_MS + 5_000
  const sockets: WebSocketRoute[] = []
  const starts: number[] = []
  await page.clock.install({ time: nowMs })
  await seedHistoryWorkspace(page.context())
  await page.route(/^https:\/\//, (route) => route.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!localhost)/, () => {})
  await page.route('https://fapi.binance.com/fapi/v1/klines*', (route) => {
    const query = new URL(route.request().url()).searchParams
    const newest = Math.floor(nowMs / 60_000) * 60_000
    const end = Math.min(newest, Number(query.get('endTime') ?? newest))
    const start = Number(query.get('startTime') ?? end - 499 * 60_000)
    starts.push(start)
    const rows = []
    for (let time = Math.ceil(start / 60_000) * 60_000; time <= end && rows.length < 1_500; time += 60_000) {
      rows.push([time, '50000', '50050', '49950', '50001', '10', time + 59_999])
    }
    return route.fulfill({ json: rows })
  })
  await page.routeWebSocket(/^wss:\/\/fstream\.binance\.com\/.*kline/, (socket) => {
    sockets.push(socket)
  })
  const send = (minute: number, close: string) =>
    sockets.at(-1)!.send(
      JSON.stringify({
        e: 'kline',
        k: { t: START_MS + minute * 60_000, s: 'BTCUSDT', i: '1m', o: '50000', h: '50300', l: '49950', c: close, v: '10', x: false },
      }),
    )
  await page.goto('/')
  await expect(page.getByTestId('btc-perp-chart')).toHaveAttribute('aria-hidden', 'false', {
    timeout: 30_000,
  })
  await expect.poll(() => sockets.length).toBe(1)
  send(0, '50111')
  await page.clock.runFor(6_000)
  await expect(page.getByTestId('chart-text-summary')).toContainText('50,111')
  const before = await candlesInView(page)

  starts.length = 0
  await sockets[0].close()
  nowMs += 600_000
  await page.clock.setSystemTime(nowMs)
  await expect
    .poll(async () => {
      await page.clock.runFor(250)
      return sockets.length
    })
    .toBe(2)
  send(10, '50222')
  await page.clock.runFor(6_000)
  await expect(page.getByTestId('chart-text-summary')).toContainText('50,222')
  const after = await candlesInView(page)
  expect(starts).toEqual([START_MS])
  expect(after.newest).toBe(START_MS / 1000 + 600)
  expect(Math.abs(after.rightGap - before.rightGap)).toBeLessThan(1)
  expect(backend).toEqual([])
})
