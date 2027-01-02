import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../perf/workload.mjs'
import { HISTORY_PANEL, seedHistoryWorkspace } from '../perf/history-workload.mjs'

/**
 * A chart whose feed stays connected but sends no new candle has to say so after 45 seconds, and
 * only new candle data may take that back. All four paths a candle can take are covered.
 */

type Exchange = 'binance' | 'hyperliquid'
type Mode = 'direct' | 'relay'
type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number }

const BASE_MS = 1_800_000_000_000
const BARS = 300
const OPEN_BAR_TIME = BASE_MS / 1000
const isOpenBar = (bar: Bar) => bar.time === OPEN_BAR_TIME

/** One provider: its history answers with `bars`, its sockets send what the test tells them to. */
async function mockFeed(page: Page, exchange: Exchange, mode: Mode) {
  const symbol = exchange === 'binance' ? 'BTCUSDT' : 'BTC'
  const bars: Bar[] = Array.from({ length: BARS }, (_, index) => ({
    time: OPEN_BAR_TIME - (BARS - 1 - index) * 60,
    open: 50_000,
    high: 50_050,
    low: 49_950,
    close: 50_000 + (index % 5),
    volume: 10,
  }))
  const sockets: WebSocketRoute[] = []
  let rangeReads = 0

  await mockApi(page, new Map())
  const relayCandle = (bar: Bar) => ({ symbol, interval: '1m', ...bar, closed: !isOpenBar(bar) })
  const hyperliquidCandle = (bar: Bar) => ({
    t: bar.time * 1000,
    T: bar.time * 1000 + 59_999,
    s: 'BTC',
    i: '1m',
    o: String(bar.open),
    h: String(bar.high),
    l: String(bar.low),
    c: String(bar.close),
    v: String(bar.volume),
    n: 1,
  })

  // No test may reach a real provider.
  await page.route(/^https:\/\//, (route) => route.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!localhost)/, () => {})

  if (mode === 'relay') {
    await page.route(
      (url) => url.pathname.startsWith('/api/') && url.pathname.includes('/klines'),
      (route) => {
        const { pathname, searchParams } = new URL(route.request().url())
        const isHyperliquid = pathname.includes('/hyperliquid/')
        const asked = {
          exchange: isHyperliquid ? 'hyperliquid' : 'binance',
          symbol: isHyperliquid ? 'BTC' : 'BTCUSDT',
          interval: searchParams.get('interval') ?? '1m',
        }
        const candles = pathname.endsWith('/history')
          ? []
          : bars.map((bar) => ({ ...relayCandle(bar), symbol: asked.symbol, interval: asked.interval }))
        return route.fulfill({ json: { ...asked, candles } })
      },
    )
    await page.routeWebSocket(/\/api\/ws\//, (socket) => {
      if (decodeURIComponent(socket.url()).includes('kline')) sockets.push(socket)
    })
  } else {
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
    const inRange = (from: number, to: number) => {
      rangeReads += 1
      return bars.filter((bar) => bar.time * 1000 >= from && bar.time * 1000 <= to)
    }
    await page.route('https://fapi.binance.com/fapi/v1/klines*', (route) => {
      const query = new URL(route.request().url()).searchParams
      const rows = inRange(Number(query.get('startTime') ?? 0), Number(query.get('endTime') ?? Infinity))
      return route.fulfill({
        json: rows.map((bar) => [
          bar.time * 1000,
          ...[bar.open, bar.high, bar.low, bar.close, bar.volume].map(String),
          bar.time * 1000 + 59_999,
        ]),
      })
    })
    await page.route('https://api.hyperliquid.xyz/info', (route) => {
      const body = route.request().postDataJSON()
      if (body.type !== 'candleSnapshot') return route.fulfill({ json: [] })
      return route.fulfill({
        json: inRange(body.req.startTime, body.req.endTime).map(hyperliquidCandle),
      })
    })
    await page.routeWebSocket(/^wss:\/\/fstream\.binance\.com\/.*kline/, (socket) => {
      sockets.push(socket)
    })
    await page.routeWebSocket('wss://api.hyperliquid.xyz/ws', (socket) => {
      socket.onMessage((message) => {
        if (String(message).includes('"candle"')) sockets.push(socket)
      })
    })
  }

  return {
    bars,
    sockets,
    rangeReads: () => rangeReads,
    send() {
      const socket = sockets.at(-1)!
      const bar = bars.at(-1)!
      if (mode === 'relay') {
        socket.send(
          JSON.stringify({
            type: 'event',
            channel: decodeURIComponent(socket.url().split('/api/ws/')[1]),
            timestamp: new Date(BASE_MS).toISOString(),
            payload: relayCandle(bar),
          }),
        )
      } else if (exchange === 'hyperliquid') {
        socket.send(JSON.stringify({ channel: 'candle', data: hyperliquidCandle(bar) }))
      } else {
        socket.send(
          JSON.stringify({
            e: 'kline',
            k: {
              t: bar.time * 1000,
              s: 'BTCUSDT',
              i: '1m',
              o: String(bar.open),
              h: String(bar.high),
              l: String(bar.low),
              c: String(bar.close),
              v: String(bar.volume),
              x: false,
            },
          }),
        )
      }
    },
  }
}

async function openChart(page: Page, exchange: Exchange, mode: Mode) {
  await page.clock.install({ time: BASE_MS })
  await seedHistoryWorkspace(page.context())
  await page.addInitScript(
    ({ panel, exchange }) => {
      localStorage.setItem('0xdeck-widget-market-exchanges', JSON.stringify({ [panel]: exchange }))
    },
    { panel: HISTORY_PANEL, exchange },
  )
  const feed = await mockFeed(page, exchange, mode)
  await page.goto('/')
  await expect(page.getByTestId('btc-perp-chart')).toHaveAttribute('aria-hidden', 'false', {
    timeout: 30_000,
  })
  await expect.poll(() => feed.sockets.length).toBe(1)
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500)
  return feed
}

/** A new price that the page has taken over: the summary reads it every 5 seconds. */
async function sendNewPrice(page: Page, feed: Awaited<ReturnType<typeof mockFeed>>, close: number) {
  Object.assign(feed.bars.at(-1)!, { close, high: 60_000, volume: close })
  feed.send()
  // The message arrives in real time while the page's clock stands still.
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __prices: string }).__prices))
    .toContain(String(close))
}

/** Remembers every live message the page received, so a test can wait without moving its clock. */
async function recordMessages(page: Page) {
  await page.addInitScript(() => {
    const target = window as unknown as { __prices: string }
    target.__prices = ''
    const parse = JSON.parse
    JSON.parse = function (text: string, ...rest) {
      if (typeof text === 'string' && /"(kline|candle|event)"/.test(text)) target.__prices += text
      return parse.call(this, text, ...rest)
    }
  })
}

for (const exchange of ['binance', 'hyperliquid'] as const) {
  for (const mode of ['direct', 'relay'] as const) {
    test(`${exchange} ${mode}: late candles are named from 45 seconds until new data`, async ({
      page,
    }) => {
      await recordMessages(page)
      const feed = await openChart(page, exchange, mode)
      const notice = page.getByTestId('live-delay-notice')
      const summary = page.getByTestId('chart-text-summary')

      await sendNewPrice(page, feed, 51_234)
      await page.clock.runFor(44_000)
      await expect(summary).toContainText('Last price 51,234 USD.')
      await expect(notice).toHaveCount(0)
      await expect(summary).not.toContainText('delayed')

      await page.clock.runFor(1_000)
      await expect(notice).toHaveText('Live data delayed · last update 45s ago')
      await expect(notice).toBeInViewport()
      await expect(summary).toContainText('Live data delayed · last update 45s ago.')
      if (process.env.OXDECK_E2E_SCREENSHOT_DIR) {
        await page.screenshot({
          path: `${process.env.OXDECK_E2E_SCREENSHOT_DIR}/live-delay-${exchange}-${mode}.png`,
        })
      }

      // A new connection that brings the same candle again is no new data.
      const connections = feed.sockets.length
      const readsBefore = feed.rangeReads()
      await feed.sockets.at(-1)!.close()
      await expect
        .poll(async () => {
          await page.clock.runFor(250)
          return feed.sockets.length
        })
        .toBeGreaterThan(connections)
      feed.send()
      if (mode === 'direct') {
        await expect
          .poll(async () => {
            await page.clock.runFor(250)
            return feed.rangeReads()
          })
          .toBeGreaterThan(readsBefore)
      }
      await page.clock.runFor(2_000)
      await expect(page.getByText('Live reconnecting…')).toHaveCount(0)
      await expect(notice).toContainText('Live data delayed · last update')
      await expect(summary).toContainText('Live data delayed')

      // New data takes the warning back at once, and the 45 seconds start again.
      await sendNewPrice(page, feed, 52_345)
      await expect(notice).toHaveCount(0)
      await expect(summary).not.toContainText('delayed')
      await page.clock.runFor(44_000)
      await expect(summary).toContainText('Last price 52,345 USD.')
      await expect(notice).toHaveCount(0)
      await page.clock.runFor(1_000)
      await expect(notice).toHaveText('Live data delayed · last update 45s ago')
    })
  }

  test(`${exchange} direct: candles read after a silent connection count as new data`, async ({
    page,
  }) => {
    await recordMessages(page)
    const feed = await openChart(page, exchange, 'direct')
    await sendNewPrice(page, feed, 51_234)
    await page.clock.runFor(20_000)
    // The socket stays silent, but the exchange has a newer price to read.
    Object.assign(feed.bars.at(-1)!, { close: 53_456, volume: 99 })
    const reads = feed.rangeReads()
    await page.clock.runFor(10_000)
    const steps = { intervals: [100] }
    await expect
      .poll(async () => {
        await page.clock.runFor(250)
        return feed.rangeReads()
      }, steps)
      .toBeGreaterThan(reads)
    await expect
      .poll(async () => {
        await page.clock.runFor(250)
        return page.getByTestId('chart-text-summary').textContent()
      }, steps)
      .toContain('53,456')
    await page.clock.runFor(10_000)
    await expect(page.getByTestId('live-delay-notice')).toHaveCount(0)
  })
}

test('a chart that never gets a live candle says so', async ({ page }) => {
  await openChart(page, 'binance', 'relay')
  await page.clock.runFor(45_000)
  await expect(page.getByTestId('live-delay-notice')).toContainText('Live data delayed · no update for')
})

test('another interval or exchange starts its own 45 seconds', async ({ page }) => {
  const feed = await openChart(page, 'binance', 'relay')
  const notice = page.getByTestId('live-delay-notice')
  for (const [menu, choice] of [
    ['Interval', '5m'],
    ['Exchange', 'HL'],
  ]) {
    await page.clock.runFor(46_000)
    await expect(notice).toContainText('Live data delayed')
    await page.getByRole('button', { name: menu, exact: true }).click()
    await page.clock.runFor(300)
    const connections = feed.sockets.length
    await page.getByRole('menuitemradio', { name: choice, exact: true }).click()
    // The time counts from the new feed, which opens once its history is there.
    await expect
      .poll(async () => {
        await page.clock.runFor(100)
        return feed.sockets.length
      })
      .toBeGreaterThan(connections)
    await expect(notice).toHaveCount(0)
    await page.clock.runFor(30_000)
    await expect(notice).toHaveCount(0)
  }
  await page.clock.runFor(16_000)
  await expect(notice).toContainText('Live data delayed · no update for')
})
