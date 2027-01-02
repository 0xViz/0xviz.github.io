import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../perf/workload.mjs'
import { historyContextCandles, mockHistoryMarket, seedHistoryWorkspace } from '../perf/history-workload.mjs'

/** A chart whose candles could not be loaded comes back without a page reload. */

async function openWithoutConnection(page: Page) {
  const connection = { down: true, requests: 0, feed: null as WebSocketRoute | null }
  await seedHistoryWorkspace(page.context())
  const requestLog = new Map()
  await mockApi(page, requestLog)
  await mockHistoryMarket(page, requestLog)
  await page.route(
    (url) => url.pathname.endsWith('/klines/daily-context') || url.pathname.endsWith('/klines'),
    async (route) => {
      connection.requests += 1
      if (connection.down) await route.abort('internetdisconnected')
      else await route.fallback()
    },
  )
  await page.routeWebSocket(/\/api\/ws\/.*kline/, (socket) => {
    connection.feed = socket
  })
  await page.clock.install()
  await page.goto('/')
  await expect(page.getByText('Could not load data')).toBeVisible({ timeout: 30_000 })
  return connection
}

const chart = (page: Page) => page.getByTestId('btc-perp-chart')

async function expectLoaded(page: Page) {
  await expect(chart(page)).toHaveAttribute('aria-hidden', 'false')
  await expect(page.getByText('Could not load data')).toHaveCount(0)
}

test('the chart loads by itself once the data can be reached again', async ({ page }) => {
  const connection = await openWithoutConnection(page)

  // The message stays on screen while the retries fail.
  const before = connection.requests
  await page.clock.runFor(6_000)
  await expect.poll(() => connection.requests).toBeGreaterThan(before)
  await expect(page.getByText('Could not load data')).toBeVisible()

  connection.down = false
  await page.clock.runFor(6_000)
  await expectLoaded(page)

  // A loaded chart is left alone while its live candles arrive.
  const loaded = connection.requests
  const feed = connection.feed!
  for (let second = 0; second < 70; second += 10) {
    feed.send(
      JSON.stringify({
        type: 'event',
        channel: decodeURIComponent(feed.url().split('/api/ws/')[1]),
        timestamp: new Date().toISOString(),
        payload: historyContextCandles().at(-1),
      }),
    )
    await page.clock.runFor(10_000)
  }
  expect(connection.requests).toBe(loaded)
})

test('the chart loads at once when the browser is online again', async ({ page }) => {
  const connection = await openWithoutConnection(page)
  connection.down = false
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.clock.runFor(200)
  await expectLoaded(page)
})

test('Retry loads the chart at once and keeps its place while it fails', async ({ page }) => {
  const connection = await openWithoutConnection(page)
  const retry = page.getByRole('button', { name: 'Retry' })

  const before = connection.requests
  await retry.click()
  await expect.poll(() => connection.requests).toBeGreaterThan(before)
  await expect(retry).toBeFocused()
  if (process.env.OXDECK_E2E_SCREENSHOT_DIR) {
    await page.screenshot({ path: `${process.env.OXDECK_E2E_SCREENSHOT_DIR}/retry.png` })
  }

  connection.down = false
  await retry.click()
  await page.clock.runFor(200)
  await expectLoaded(page)
})
