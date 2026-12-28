import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../perf/workload.mjs'
import {
  HISTORY_EDGE_TIME,
  historyCandleAt,
  mockHistoryMarket,
  seedHistoryWorkspace,
} from '../perf/history-workload.mjs'

/**
 * The highlighted price on the axis is the live price, also while the user looks at history.
 * The library's own label shows the close of the last *visible* candle instead.
 */

type Plate = { text: string; y: number; height: number }
declare global {
  interface Window {
    __plate: Plate | null
  }
}

const LAST_CLOSE = String(Math.round(historyCandleAt(-1).close))

/** Remembers the last black text (the glyphs on the light plate) painted on the candle axis. */
async function recordPlate(page: Page) {
  await page.addInitScript(() => {
    window.__plate = null
    const fillText = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
      const row = document.querySelector<HTMLTableElement>('[data-testid="btc-perp-chart"] table')
        ?.rows[0]
      if (this.fillStyle === '#000000' && row?.cells[2]?.contains(this.canvas)) {
        window.__plate = { text, y, height: this.canvas.clientHeight }
      }
      return fillText.call(this, text, x, y, ...rest)
    }
  })
}

const plateText = (page: Page) => page.evaluate(() => window.__plate?.text ?? null)

test('the highlighted price stays live while scrolled back', async ({ page }) => {
  const sockets: WebSocketRoute[] = []
  await seedHistoryWorkspace(page.context())
  await recordPlate(page)
  const requestLog = new Map()
  await mockApi(page, requestLog)
  await mockHistoryMarket(page, requestLog)
  await page.routeWebSocket(/\/api\/ws\//, (socket) => {
    sockets.push(socket)
  })
  await page.goto('/')
  const chart = page.getByTestId('btc-perp-chart')
  await expect(chart).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
  await expect.poll(() => plateText(page)).toBe(LAST_CLOSE)

  // Drag the chart into history, so the last candle leaves the screen on the right.
  const box = (await chart.boundingBox())!
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + 100, y)
  await page.mouse.down()
  await page.evaluate(() => {
    window.__plate = null
  })
  await page.mouse.move(box.x + 500, y, { steps: 8 })
  await page.mouse.up()
  await page.mouse.move(box.x + 500, box.y - 20)
  await expect.poll(() => plateText(page)).toBe(LAST_CLOSE)

  // A new price far above the visible range: the label follows it and stays on the axis.
  const kline = sockets.find((socket) => decodeURIComponent(socket.url()).includes('kline'))!
  kline.send(
    JSON.stringify({
      type: 'event',
      channel: decodeURIComponent(kline.url().split('/api/ws/')[1]),
      timestamp: new Date().toISOString(),
      payload: {
        ...historyCandleAt(-1),
        time: HISTORY_EDGE_TIME - 60,
        high: 41_000,
        close: 40_123,
      },
    }),
  )
  await expect.poll(() => plateText(page)).toBe('40123')
  const plate = await page.evaluate(() => window.__plate!)
  expect(plate.y).toBeGreaterThan(5)
  expect(plate.y).toBeLessThan(plate.height / 2)
  if (process.env.OXDECK_E2E_SCREENSHOT_DIR) {
    await page.screenshot({ path: `${process.env.OXDECK_E2E_SCREENSHOT_DIR}/live-price.png` })
  }
})
