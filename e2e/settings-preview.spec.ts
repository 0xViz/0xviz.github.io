import { expect, test, type Page } from '@playwright/test'

/**
 * Settings dialogs show an edit on the chart before `Save`, put the saved look
 * back on every other way out, and can be moved by their header.
 */
const PANEL = 'btc-perpetual-chart-preview1'
const COLORS_KEY = '0xdeck-widget-candle-colors'
const LINES_KEY = '0xdeck-widget-line-instances'
const INTERVAL = '15m'
const BAR_SECONDS = 15 * 60
const NOW_SECONDS = 1_795_000_000 - (1_795_000_000 % BAR_SECONDS)

function candles() {
  return Array.from({ length: 300 }, (_, index) => {
    const close = 80_000 + Math.round(Math.sin(index / 9) * 200)
    const open = close - (index % 2 === 0 ? 30 : -30)
    return {
      symbol: 'BTCUSDT',
      interval: INTERVAL,
      time: NOW_SECONDS - (299 - index) * BAR_SECONDS,
      open,
      high: Math.max(open, close) + 20,
      low: Math.min(open, close) - 20,
      close,
      volume: 10,
      closed: true,
    }
  })
}

async function openChart(page: Page, indicators: string[] = []) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) =>
      route.request().url().includes('/klines')
        ? route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({
              exchange: 'binance',
              symbol: 'BTCUSDT',
              interval: INTERVAL,
              candles: route.request().url().includes('/history') ? [] : candles(),
              available_from: null,
            }),
          })
        : route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript(
    ({ panel, interval, active }) => {
      const put = (key: string, value: unknown) =>
        localStorage.getItem(key) ?? localStorage.setItem(key, JSON.stringify(value))
      put('0xdeck-workspace', {
        version: 2,
        activeWorkspaceId: 'ws',
        workspaces: [
          {
            id: 'ws',
            activePanels: [panel],
            layout: [{ i: panel, x: 0, y: 0, w: 24, h: 40 }],
            gridVersion: 3,
          },
        ],
      })
      put('0xdeck-widget-market-intervals', { [panel]: interval })
      put('0xdeck-widget-market-indicators', { [panel]: active })
    },
    { panel: PANEL, interval: INTERVAL, active: indicators },
  )
  await page.goto('/')
  await expect(chart(page)).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
  await page.waitForTimeout(800)
}

const chart = (page: Page) => page.locator(`[data-panel-id="${PANEL}"]`)
const stored = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(name), key)

async function openCandleColors(page: Page) {
  await page.locator(`#${PANEL}-chart-settings`).click()
  await page.getByRole('menuitem', { name: 'Candle colors' }).click()
  const dialog = page.getByRole('dialog', { name: 'Candle colors' })
  await expect(dialog).toBeVisible()
  return dialog
}

async function pickColor(page: Page, fieldId: string, swatch: string) {
  await page.locator(`#${fieldId}`).click()
  const popover = page.locator('[data-slot="popover-content"]')
  await popover.getByRole('gridcell', { name: swatch }).click()
  await page.keyboard.press('Escape')
  await expect(popover).toHaveCount(0)
}

/** The chart without the dialog over it: the dialog is centred, this part is not. */
const chartCorner = async (page: Page) => {
  await page.mouse.move(1430, 890)
  await page.waitForTimeout(300)
  return page.screenshot({ clip: { x: 20, y: 90, width: 420, height: 420 } })
}

/** Pixels that visibly differ; repaints can round an antialiased pixel by one level. */
const changedPixels = (page: Page, before: Buffer, after: Buffer) =>
  page.evaluate(
    async (images) => {
      const [a, b] = await Promise.all(
        images.map(async (base64) => {
          const image = new Image()
          image.src = `data:image/png;base64,${base64}`
          await image.decode()
          const canvas = document.createElement('canvas')
          canvas.width = image.width
          canvas.height = image.height
          const context = canvas.getContext('2d')!
          context.drawImage(image, 0, 0)
          return context.getImageData(0, 0, image.width, image.height).data
        }),
      )
      let changed = 0
      for (let i = 0; i < a.length; i += 4) {
        if ([0, 1, 2].some((c) => Math.abs(a[i + c] - b[i + c]) > 4)) changed += 1
      }
      return changed
    },
    [before.toString('base64'), after.toString('base64')],
  )

test('candle colors show at once, and only Save keeps them', async ({ page }) => {
  await openChart(page)
  const rising = 'data-candle-rising-color'
  for (const leave of ['Cancel', 'Escape'] as const) {
    const dialog = await openCandleColors(page)
    await pickColor(page, 'candle-part-body-rising', 'Red base')
    await expect(chart(page)).toHaveAttribute(rising, '#D15F5B')
    expect(await stored(page, COLORS_KEY)).toBeNull()
    if (leave === 'Cancel') await dialog.getByRole('button', { name: 'Cancel' }).click()
    else await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(chart(page)).toHaveAttribute(rising, '#DBDBDB')
    expect(await stored(page, COLORS_KEY)).toBeNull()
  }

  const dialog = await openCandleColors(page)
  await pickColor(page, 'candle-part-body-rising', 'Red base')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(chart(page)).toHaveAttribute(rising, '#D15F5B')
  await page.reload()
  await expect(chart(page)).toHaveAttribute(rising, '#D15F5B')
})

test('an indicator goes back to its own default colors on Cancel', async ({ page }) => {
  await openChart(page, ['triple-ema'])
  const before = await chartCorner(page)

  await page.locator(`#${PANEL}-indicators`).click()
  await page.getByRole('menuitem', { name: '3 EMA settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Indicator style' })
  await pickColor(page, 'indicator-color', 'Red base')
  expect(await changedPixels(page, before, await chartCorner(page))).toBeGreaterThan(50)
  expect(await stored(page, '0xdeck-widget-market-indicator-presentation')).toBeNull()

  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
  expect(await changedPixels(page, before, await chartCorner(page))).toBe(0)
})

test('a drawn line previews its color and Save stores only the final one', async ({ page }) => {
  await openChart(page)
  await page.locator(`#${PANEL}-tools`).click()
  await page.getByRole('menuitem', { name: 'Line', exact: true }).click()
  await page.mouse.move(60, 200)
  await page.mouse.down()
  await page.mouse.move(380, 420, { steps: 8 })
  await page.mouse.up()
  await expect.poll(() => stored(page, LINES_KEY)).not.toBeNull()
  await page.keyboard.press('Escape')
  const savedLine = await stored(page, LINES_KEY)

  const openLine = async () => {
    await page.locator(`#${PANEL}-tools`).click()
    await page.getByRole('menuitem', { name: /^Line .*settings$/ }).click()
    return page.getByRole('dialog', { name: 'Line style' })
  }
  // Closing an untouched dialog gives the resting look, without the draw selection.
  let dialog = await openLine()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
  const before = await chartCorner(page)

  dialog = await openLine()
  await pickColor(page, 'line-stroke-color', 'Red base')
  expect(await changedPixels(page, before, await chartCorner(page))).toBeGreaterThan(50)
  expect(await stored(page, LINES_KEY)).toBe(savedLine)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  expect(await changedPixels(page, before, await chartCorner(page))).toBe(0)
  expect(await stored(page, LINES_KEY)).toBe(savedLine)

  dialog = await openLine()
  await pickColor(page, 'line-stroke-color', 'Green base')
  await pickColor(page, 'line-stroke-color', 'Red base')
  await dialog.getByRole('button', { name: 'Save' }).click()
  expect((await stored(page, LINES_KEY))?.toUpperCase()).toContain('#D15F5B')
})

test('a settings dialog moves with its header and stays inside the window', async ({ page }) => {
  await openChart(page)
  const dialog = await openCandleColors(page)
  await page.waitForTimeout(300)
  const start = (await dialog.boundingBox())!
  const drag = async (dx: number, dy: number) => {
    const box = (await dialog.boundingBox())!
    const x = box.x + 60
    const y = box.y + 20
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 6 })
    await page.mouse.up()
    return (await dialog.boundingBox())!
  }

  const moved = await drag(200, -90)
  expect(Math.abs(moved.x - start.x - 200)).toBeLessThanOrEqual(1)
  expect(Math.abs(moved.y - start.y + 90)).toBeLessThanOrEqual(1)

  // Editing after a move keeps the dialog where the user put it.
  await pickColor(page, 'candle-part-body-rising', 'Red base')
  expect((await dialog.boundingBox())!.x).toBeCloseTo(moved.x, 0)

  const cornered = await drag(-3000, -3000)
  expect(cornered.x).toBeGreaterThanOrEqual(-1)
  expect(cornered.y).toBeGreaterThanOrEqual(-1)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)
})
