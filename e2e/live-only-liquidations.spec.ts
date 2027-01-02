import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../perf/workload.mjs'
import { HISTORY_PANEL, seedHistoryWorkspace } from '../perf/history-workload.mjs'

/**
 * The published app reads no stored liquidations: it shows those its own connection to Binance
 * brought, and says from when on.
 */

const NOW = Date.UTC(2027, 0, 2, 14, 2, 0)
const MINUTE = 60_000

async function open(page: Page, indicators: string[], isReachable = true) {
  const sockets: WebSocketRoute[] = []
  const asked: string[] = []
  await page.clock.install({ time: NOW })
  await seedHistoryWorkspace(page.context())
  await page.addInitScript(
    ({ panel, indicators }) => {
      localStorage.setItem('0xdeck-widget-market-indicators', JSON.stringify({ [panel]: indicators }))
      localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [panel]: '1m' }))
    },
    { panel: HISTORY_PANEL, indicators },
  )
  await mockApi(page, new Map())
  page.on('request', (request) => asked.push(request.url()))
  await page.route(/^https:\/\//, (route) => route.abort())
  await page.routeWebSocket(/^wss?:\/\/(?!localhost)/, () => {})
  await page.route('**/src/api/marketDataSource.ts*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: "export const MARKET_DATA_SOURCE = 'direct'",
    }),
  )
  await page.route('https://fapi.binance.com/fapi/v1/klines*', (route) =>
    route.fulfill({
      json: Array.from({ length: 300 }, (_, index) => {
        const time = NOW - (299 - index) * MINUTE
        return [time, '50000', '50050', '49950', '50010', '10', time + MINUTE - 1]
      }),
    }),
  )
  await page.routeWebSocket(/^wss:\/\/fstream\.binance\.com\/.*forceOrder/, (socket) => {
    if (!isReachable) return void socket.close()
    sockets.push(socket)
    // Only the heartbeat asks for something here.
    socket.onMessage(() => socket.send('{"result":[],"id":1}'))
  })
  await page.goto('/')
  await expect(page.getByTestId('btc-perp-chart')).toHaveAttribute('aria-hidden', 'false', {
    timeout: 30_000,
  })
  return { sockets, asked }
}

const liquidation = (time: number) =>
  JSON.stringify({
    e: 'forceOrder',
    E: time,
    o: { s: 'BTCUSDT', S: 'SELL', ap: '50000', z: '4', T: time },
  })

/** Pixels in the red of a long bar, or the marks the chart holds. */
function drawn(page: Page, indicator: string) {
  return page.evaluate((indicator) => {
    if (indicator === 'liquidation-event-marks') {
      const marks = document.querySelector('[data-liquidation-event-marks-events]')
      return Number(marks?.getAttribute('data-liquidation-event-marks-events'))
    }
    let red = 0
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>('[data-testid="btc-perp-chart"] canvas')) {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width || 1, canvas.height || 1)
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 0xef && data[i + 1] === 0x44 && data[i + 2] === 0x44) red += 1
      }
    }
    return red
  }, indicator)
}

for (const indicator of ['aggregated-liquidations', 'liquidation-event-marks']) {
  test(`${indicator}: starts at the connection, says so and reads no history`, async ({ page }) => {
    const { sockets, asked } = await open(page, [indicator])
    const notices = page.getByTestId('chart-notices')
    await expect.poll(() => sockets.length).toBe(1)
    await expect(notices).toContainText('Binance liquidations shown from 2027-01-02 14:02:')
    await expect(notices).not.toContainText('Could not load')
    sockets[0].send(liquidation(NOW + 1_000))
    await page.clock.runFor(6_000)
    await expect.poll(() => drawn(page, indicator)).toBeGreaterThan(0)

    // A lost connection leaves a gap, and the gap is named.
    await sockets[0].close()
    await expect(notices).toContainText('none received since 2027-01-02 14:02:')
    await page.clock.runFor(5_000)
    await expect.poll(() => sockets.length).toBeGreaterThan(1)
    await expect(notices).toContainText(/none received 2027-01-02 14:02:\d\d UTC – 2027-01-02 14:02:\d\d UTC/)
    await expect(page.getByText(/Binance liquidations shown from/)).toHaveCount(1)
    if (process.env.OXDECK_E2E_SCREENSHOT_DIR) {
      // The notices fade in after 1.5 seconds.
      await page.waitForTimeout(2_000)
      await page.screenshot({ path: `${process.env.OXDECK_E2E_SCREENSHOT_DIR}/${indicator}.png` })
    }
    expect(asked.filter((url) => /liquidations\/(history|buckets)/.test(url))).toEqual([])
  })
  test(`${indicator}: says so when Binance cannot be reached`, async ({ page }) => {
    await open(page, [indicator], false)
    await expect(page.getByTestId('chart-notices')).toContainText(
      'Binance liquidations: not connected yet, none received',
    )
    expect(await drawn(page, indicator)).toBe(0)
  })
}
