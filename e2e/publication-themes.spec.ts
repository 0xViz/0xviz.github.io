import { expect, test, type Page } from '@playwright/test'

/** The themes after publications: colors, title and chart fonts, and what a reload keeps. */

const TIMES = 'market-times-pub'
const CHART = 'btc-perpetual-chart-pub'

const CANDLES = Array.from({ length: 300 }, (_, index) => {
  const base = 30_000 + Math.sin(index / 20) * 300
  return {
    symbol: 'BTCUSDT',
    interval: '1m',
    time: 1_700_000_000 + index * 60,
    open: base,
    close: base + (index % 2 === 0 ? 30 : -30),
    high: base + 40,
    low: base - 40,
    volume: 10,
    closed: true,
  }
})

/** Candle colors per theme: rising, falling. */
const CANDLE_COLORS = {
  Salmon: ['#0F5962', '#990F3D'],
  Terminal: ['#35D39A', '#FF6B6B'],
  Crimson: ['#006BA2', '#DB444B'],
  Slate: ['#4D6F91', '#D96550'],
  Ledger: ['#0274B6', '#C18B2E'],
  Atlas: ['#00857C', '#C0446D'],
  Forecast: ['#008FD5', '#F74D2F'],
  Vivid: ['#92E82A', '#FA114F'],
  Indigo: ['#635BFF', '#8792A2'],
  Print: ['#315B49', '#B6533B'],
} as const

async function chooseTheme(page: Page, name: string) {
  await page.getByRole('button', { name: 'Choose theme' }).click()
  await page.getByRole('menuitemradio', { name, exact: true }).click()
}

const titleFont = (page: Page) =>
  page.evaluate(
    () => getComputedStyle(document.querySelector('[data-slot="card-title"]')!).fontFamily,
  )
const loadedFonts = (page: Page) =>
  page.evaluate(() =>
    [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family.replaceAll('"', '')),
  )

test.beforeEach(async ({ page }) => {
  await page.routeWebSocket('**/api/ws/**', () => {})
  await page.route(
    ({ pathname }) => pathname.startsWith('/api/'),
    (route) =>
      route.request().url().includes('/klines')
        ? route.fulfill({
            json: {
              exchange: 'binance',
              symbol: 'BTCUSDT',
              interval: '1m',
              candles: CANDLES,
              available_from: CANDLES[0].time,
            },
          })
        : route.abort(),
  )
  await page.addInitScript(
    ([times, chart]) => {
      if (localStorage.getItem('0xdeck-workspace')) return
      localStorage.setItem('0xdeck-theme', 'black')
      localStorage.setItem(
        '0xdeck-workspace',
        JSON.stringify({
          version: 2,
          activeWorkspaceId: 'ws-1',
          workspaces: [
            {
              id: 'ws-1',
              activePanels: [times, chart],
              layout: [
                { i: times, x: 0, y: 0, w: 12, h: 30 },
                { i: chart, x: 12, y: 0, w: 24, h: 40 },
              ],
              gridVersion: 3,
            },
          ],
        }),
      )
    },
    [TIMES, CHART],
  )
  await page.goto('/')
})

test('a theme brings its colors and title font, loads only its own font and survives a reload', async ({
  page,
}) => {
  await expect(page.locator('[data-slot="card-title"]').first()).toBeVisible()
  expect(await titleFont(page)).toContain('Inter Variable')
  expect((await loadedFonts(page)).filter((family) => family !== 'Inter Variable')).toEqual([])

  await chooseTheme(page, 'Salmon')
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(255, 241, 229)')
  expect(await titleFont(page)).toContain('Libre Baskerville Variable')
  await expect.poll(() => loadedFonts(page)).toContain('Libre Baskerville Variable')
  expect(await loadedFonts(page)).not.toContain('Lora Variable')
  await expect(page.locator('html')).not.toHaveClass(/dark/)

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'salmon')

  await chooseTheme(page, 'Black')
  expect(await titleFont(page)).toContain('Inter Variable')
})

test('Terminal writes the whole interface and the chart labels in its mono font', async ({ page }) => {
  // Every font a canvas draws text with.
  await page.addInitScript(() => {
    const fonts = new Set<string>()
    Object.assign(window, { canvasFonts: fonts })
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      fonts.add(this.font)
      return draw.apply(this, args)
    }
  })
  await page.reload()
  const canvasFonts = () =>
    page.evaluate(() => [...(window as unknown as { canvasFonts: Set<string> }).canvasFonts].join())
  const chart = page.locator('[data-testid="btc-perp-chart"]')
  await expect(chart).toHaveAttribute('aria-hidden', 'false')

  await chooseTheme(page, 'Terminal')
  expect(await titleFont(page)).toContain('IBM Plex Mono')
  await chart.hover()
  await expect.poll(canvasFonts).toContain('IBM Plex Mono')

  await chooseTheme(page, 'Black')
  await page.evaluate(() => (window as unknown as { canvasFonts: Set<string> }).canvasFonts.clear())
  await page.mouse.move(5, 5)
  await chart.hover()
  await expect.poll(canvasFonts).not.toBe('')
  expect(await canvasFonts()).not.toContain('IBM Plex Mono')
})

test('every theme paints the candles in its own colors and never writes them', async ({ page }) => {
  const chart = page.locator('[data-testid="btc-perp-chart"]')
  await expect(chart).toHaveAttribute('aria-hidden', 'false')
  /** How many pixels of the chart have exactly this color. */
  const pixels = (hex: string) =>
    chart.evaluate((element, color) => {
      const value = Number.parseInt(color.slice(1), 16)
      let count = 0
      for (const canvas of element.querySelectorAll('canvas')) {
        if (canvas.width === 0 || canvas.height === 0) continue
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 255 && data[i] * 65536 + data[i + 1] * 256 + data[i + 2] === value) count += 1
        }
      }
      return count
    }, hex)

  for (const [theme, [rising, falling]] of Object.entries(CANDLE_COLORS)) {
    await chooseTheme(page, theme)
    await expect.poll(() => pixels(rising), theme).toBeGreaterThan(50)
    await expect.poll(() => pixels(falling), theme).toBeGreaterThan(50)
  }
  await chooseTheme(page, 'Black')
  await expect.poll(() => pixels('#DBDBDB')).toBeGreaterThan(50)
  expect(await page.evaluate(() => localStorage.getItem('0xdeck-widget-candle-colors'))).toBeNull()
})
