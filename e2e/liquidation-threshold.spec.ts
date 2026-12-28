import { expect, test, type Page } from '@playwright/test'

/** Aggregated Liquidations highlight threshold: small bars fade to gray. */
const PANEL = 'btc-perpetual-chart-threshold'
const SETTINGS_KEY = '0xdeck-widget-liquidations-settings'
const BAR_SECONDS = 15 * 60
const NOW_SECONDS = 1_795_000_000 - (1_795_000_000 % BAR_SECONDS)

const candles = Array.from({ length: 60 }, (_, index) => ({
  symbol: 'BTCUSDT',
  interval: '15m',
  time: NOW_SECONDS - (59 - index) * BAR_SECONDS,
  open: 80_000,
  high: 80_040,
  low: 79_960,
  close: 80_020,
  volume: 10,
  closed: true,
}))

/** One long and one short bar per candle; the newest long is by far the largest. */
const buckets = candles.map(({ time }, index) => ({
  time,
  long: index === 59 ? 2_000_000 : 300_000,
  short: index === 58 ? 900_000 : 200_000,
}))

async function openChart(page: Page) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const { pathname } = new URL(route.request().url())
      const json = (body: unknown) =>
        route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) })
      const market = { exchange: 'binance', symbol: 'BTCUSDT', interval: '15m' }
      if (pathname.endsWith('/liquidations/buckets')) {
        return json({ ...market, buckets, truncated: false })
      }
      if (pathname.includes('/klines')) {
        return json({
          ...market,
          candles: pathname.includes('/history') ? [] : candles,
          available_from: null,
        })
      }
      return route.fulfill({ status: 503, body: 'not mocked' })
    },
  )
  await page.addInitScript((panel) => {
    const put = (key: string, value: unknown) =>
      localStorage.getItem(key) ?? localStorage.setItem(key, JSON.stringify(value))
    put('0xdeck-workspace', {
      version: 2,
      activeWorkspaceId: 'ws-1',
      workspaces: [
        {
          id: 'ws-1',
          activePanels: [panel],
          layout: [{ i: panel, x: 0, y: 0, w: 36, h: 40 }],
          gridVersion: 3,
        },
      ],
    })
    put('0xdeck-widget-market-intervals', { [panel]: '15m' })
    put('0xdeck-widget-market-indicators', { [panel]: ['aggregated-liquidations'] })
  }, PANEL)
  await page.goto('/')
}

/** Pixels painted in the long and short colors in the last pane. */
async function coloredPixels(page: Page): Promise<{ long: number; short: number }> {
  return page.getByTestId('btc-perp-chart').evaluate((root) => {
    const rows = [...(root.querySelector('table')?.rows ?? [])].filter(
      (row) => row.getBoundingClientRect().height > 30,
    )
    const ink = { long: 0, short: 0 }
    for (const canvas of rows.at(-1)?.cells[1]?.querySelectorAll('canvas') ?? []) {
      const data = canvas
        .getContext('2d')
        ?.getImageData(0, 0, canvas.width, canvas.height).data
      if (!data) continue
      for (let i = 0; i < data.length; i += 4) {
        const rgb = `${data[i]},${data[i + 1]},${data[i + 2]}`
        if (data[i + 3] !== 255) continue
        if (rgb === '239,68,68') ink.long += 1
        else if (rgb === '34,197,94') ink.short += 1
      }
    }
    return ink
  })
}

async function openSettings(page: Page) {
  await page.locator(`#${PANEL}-indicators`).click()
  await page
    .getByRole('menuitem', { name: 'Aggregated Liquidations · Binance data settings' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Aggregated Liquidations settings' })
  await expect(dialog).toBeVisible()
  return dialog
}

test('highlight threshold fades small bars, previews live and survives a reload', async ({
  page,
}) => {
  await openChart(page)
  await expect
    .poll(async () => (await coloredPixels(page)).short, { timeout: 30_000 })
    .toBeGreaterThan(100)
  const all = await coloredPixels(page)

  // Manual previews while typing; Cancel puts every color back.
  let dialog = await openSettings(page)
  await dialog.getByRole('radio', { name: 'Manual' }).click()
  await dialog.getByLabel('Highlight threshold (USD)').fill('1000000')
  await expect.poll(async () => (await coloredPixels(page)).short).toBe(0)
  const manual = await coloredPixels(page)
  expect(manual.long).toBeGreaterThan(20)
  expect(manual.long).toBeLessThan(all.long)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect.poll(() => coloredPixels(page)).toEqual(all)

  // A threshold above every bar fades all of them.
  dialog = await openSettings(page)
  await dialog.getByRole('radio', { name: 'Manual' }).click()
  await dialog.getByLabel('Highlight threshold (USD)').fill('5000000')
  await expect.poll(() => coloredPixels(page)).toEqual({ long: 0, short: 0 })

  // Auto keeps the largest bars.
  await dialog.getByRole('radio', { name: 'Auto' }).click()
  await expect(dialog.getByLabel('Highlight threshold (USD)')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect.poll(async () => (await coloredPixels(page)).long).toBeGreaterThan(20)
  const auto = await coloredPixels(page)
  expect(auto.short).toBeGreaterThan(0)
  expect(auto.short).toBeLessThan(all.short)

  await page.reload()
  await expect
    .poll(async () => (await coloredPixels(page)).long, { timeout: 30_000 })
    .toBeGreaterThan(20)
  expect((await coloredPixels(page)).short).toBeLessThan(all.short)
  const stored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SETTINGS_KEY,
  )
  expect(stored[PANEL].thresholdMode).toBe('auto')
})
