import { expect, test, type Locator, type Page } from '@playwright/test'

/**
 * The indicator panes keep their height when a chart is rebuilt (workspace
 * switch, reload), stay compact and never squeeze each other.
 */
const PANEL = 'btc-perpetual-chart-panes1'
const BAR_SECONDS = 15 * 60
const NOW_SECONDS = 1_795_000_000 - (1_795_000_000 % BAR_SECONDS)

function candles() {
  return Array.from({ length: 500 }, (_, index) => {
    const close = 80_000 + Math.round(Math.sin(index / 9) * 600)
    const open = close - (index % 2 === 0 ? 30 : -30)
    return {
      symbol: 'BTCUSDT',
      interval: '15m',
      time: NOW_SECONDS - (499 - index) * BAR_SECONDS,
      open,
      high: Math.max(open, close) + 20,
      low: Math.min(open, close) - 20,
      close,
      volume: 10,
      closed: true,
    }
  })
}

async function openChart(page: Page, position: 'top' | 'bottom', rows = 60) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      // An error here would put a notice over the chart.
      if (route.request().url().includes('/liquidations/buckets')) {
        return route.fulfill({
          json: { exchange: 'binance', symbol: 'BTCUSDT', interval: '15m', buckets: [], truncated: false },
        })
      }
      return route.request().url().includes('/klines')
        ? route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({
              exchange: 'binance',
              symbol: 'BTCUSDT',
              interval: '15m',
              candles: route.request().url().includes('/history') ? [] : candles(),
              available_from: null,
            }),
          })
        : route.fulfill({ status: 503, body: 'not mocked' })
    },
  )
  await page.addInitScript(
    ({ panel, position, rows }) => {
      const put = (key: string, value: unknown) =>
        localStorage.getItem(key) ?? localStorage.setItem(key, JSON.stringify(value))
      put('0xdeck-workspace', {
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          {
            id: 'ws-1',
            activePanels: [panel],
            layout: [{ i: panel, x: 0, y: 0, w: 36, h: rows }],
            gridVersion: 3,
          },
          { id: 'ws-2', activePanels: [], layout: [], gridVersion: 3 },
        ],
      })
      put('0xdeck-widget-market-intervals', { [panel]: '15m' })
      put('0xdeck-widget-market-indicators', {
        [panel]: ['rsi', 'rolling-vwap-distance', 'aggregated-liquidations'],
      })
      put('0xdeck-widget-liquidations-settings', { [panel]: { source: 'binance', position } })
    },
    { panel: PANEL, position, rows },
  )
  await page.goto('/')
}

/** Pane heights top to bottom, without the time axis. */
async function paneHeights(page: Page): Promise<number[]> {
  const chart = page.locator(`[data-panel-id="${PANEL}"]`)
  await expect(chart).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
  await page.waitForTimeout(1_200)
  return measurePanes(page)
}

async function measurePanes(page: Page): Promise<number[]> {
  return page.locator(`[data-panel-id="${PANEL}"]`).evaluate((element) =>
    [...element.querySelectorAll('table tr')]
      .map((row) => row.getBoundingClientRect().height)
      .filter((height) => height > 3)
      .slice(0, -1),
  )
}

for (const position of ['top', 'bottom'] as const) {
  test(`pane heights survive a workspace switch and a reload (${position})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 })
    await openChart(page, position)
    const first = await paneHeights(page)
    await page.getByRole('button', { name: 'Workspace 2' }).click()
    await expect(page.locator(`[data-panel-id="${PANEL}"]`)).toHaveCount(0)
    await page.getByRole('button', { name: 'Workspace 1' }).click()
    const back = await paneHeights(page)
    await page.reload()
    const reloaded = await paneHeights(page)
    expect(first).toHaveLength(4)
    expect(back).toEqual(first)
    expect(reloaded).toEqual(first)

    const ordered = position === 'top' ? first : [first[3], ...first.slice(0, 3)]
    const [liquidations, candlePane, rsi, distance] = ordered
    expect(rsi).toBeLessThanOrEqual(110)
    for (const height of [distance, liquidations]) {
      expect(Math.abs(rsi - height)).toBeLessThanOrEqual(1)
    }
    expect(rsi).toBeGreaterThan(80)
    expect(candlePane).toBeGreaterThan(700)
  })
}

for (const position of ['top', 'bottom'] as const) {
  test(`dragged pane heights are kept (${position})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 })
    await openChart(page, position)
    const opened = await paneHeights(page)
    const stored = () => page.evaluate(() => localStorage.getItem('0xdeck-widget-market-pane-heights'))

    // A click in the chart saves nothing, so untouched panes keep opening alike.
    const box = (await page.getByTestId('btc-perp-chart').boundingBox())!
    await page.mouse.click(box.x + 300, box.y + 300)
    expect(await stored()).toBeNull()

    // Drag the lowest border up, then the one above it.
    for (const [border, distance] of [[2, 60], [1, 90]]) {
      const heights = await paneHeights(page)
      const y =
        box.y + heights.slice(0, border + 1).reduce((sum, height) => sum + height, 0) + border + 0.5
      await page.mouse.move(box.x + 300, y)
      await page.mouse.down()
      await page.mouse.move(box.x + 300, y - distance, { steps: 5 })
      await page.mouse.up()
    }
    const dragged = await paneHeights(page)
    expect(dragged).not.toEqual(opened)
    const expectKept = (heights: number[]) => {
      expect(heights).toHaveLength(4)
      heights.forEach((height, index) => {
        expect(Math.abs(height - dragged[index])).toBeLessThanOrEqual(1)
      })
    }

    await page.reload()
    expectKept(await paneHeights(page))

    await page.getByRole('button', { name: 'Workspace 2' }).click()
    await expect(page.locator(`[data-panel-id="${PANEL}"]`)).toHaveCount(0)
    await page.getByRole('button', { name: 'Workspace 1' }).click()
    expectKept(await paneHeights(page))

    for (const name of [/^RSI.* settings$/, /^Aggregated Liquidations.* settings$/]) {
      for (let press = 0; press < 2; press += 1) {
        await page.getByRole('button', { name: 'Indicators' }).click()
        const row = page.getByRole('menuitem', { name }).locator('..')
        await row.getByLabel(press === 0 ? /^Hide / : /^Show /).click()
        await page.keyboard.press('Escape')
        await page.waitForTimeout(300)
      }
    }
    // Not `paneHeights`: the menu takes the chart's `aria-hidden` away.
    // The heights differ, so this also checks that every pane is back in its place.
    expectKept(await measurePanes(page))
  })
}

test('a small chart keeps every pane visible', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openChart(page, 'top', 12)
  const [liquidations, candlePane, rsi, distance] = await paneHeights(page)
  for (const height of [liquidations, rsi, distance]) expect(height).toBeGreaterThan(15)
  for (const height of [liquidations, distance]) {
    expect(Math.abs(rsi - height)).toBeLessThanOrEqual(1)
  }
  expect(candlePane).toBeGreaterThan(rsi * 2)
})

/** A panel slides to its size after a load, so two equal readings in a row are needed. */
async function settledHeight(locator: Locator) {
  let height: number | undefined
  await expect
    .poll(async () => {
      const before = height
      height = (await locator.boundingBox())?.height
      return height !== undefined && height === before
    }, { intervals: [250] })
    .toBe(true)
  return height
}

test('a connection notice covers no height of the chart', async ({ page }) => {
  await openChart(page, 'bottom')
  const chart = page.getByTestId('btc-perp-chart')
  await expect(chart).toHaveAttribute('aria-hidden', 'false')
  await expect(page.getByTestId('chart-notices')).toHaveCount(0)
  const height = await settledHeight(chart)

  await page.routeWebSocket(/\/api\/ws\//, (socket) => void socket.close())
  await page.reload()
  await expect(page.getByTestId('chart-notices')).toContainText('Live reconnecting…')
  await expect(chart).toHaveAttribute('aria-hidden', 'false')
  expect(await settledHeight(chart)).toBe(height)
})
