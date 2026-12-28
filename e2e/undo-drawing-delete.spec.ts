import { expect, test, type Page } from '@playwright/test'

/** A deleted drawing comes back with the shortcut, the message on the chart or the Tools menu. */
const PANEL = 'btc-perpetual-chart-undo1'
const INTERVAL = '15m'
const BAR_SECONDS = 15 * 60
const NOW_SECONDS = 1_795_000_000 - (1_795_000_000 % BAR_SECONDS)
const at = (barsAgo: number) => NOW_SECONDS - barsAgo * BAR_SECONDS

const KEYS = {
  'Line 1': '0xdeck-widget-line-instances',
  'Box 1': '0xdeck-widget-rectangle-instances',
  'Anchored VWAP 1': '0xdeck-widget-anchored-vwap-instances',
  'Volume Profile 1': '0xdeck-widget-fixed-range-vp-instances',
} as const
type Name = keyof typeof KEYS

const SEED = {
  'Line 1': {
    id: 'line-a',
    timeA: at(100),
    priceA: 80_300,
    timeB: at(1),
    priceB: 80_300,
    displaySequence: 1,
    strokeColor: '#ff0000',
    strokeOpacity: 80,
    lineWidth: 3,
    lineStyle: 'dotted',
  },
  'Box 1': {
    id: 'rect-a',
    fromTime: at(60),
    toTime: at(40),
    lowPrice: 80_100,
    highPrice: 80_160,
    displaySequence: 1,
    fillColor: '#00aa00',
    fillOpacity: 40,
  },
  'Anchored VWAP 1': {
    id: 'avwap-a',
    anchorTime: at(35),
    displaySequence: 1,
    settings: { vwapLine: { lineWidth: 3 } },
  },
  'Volume Profile 1': {
    id: 'frvp-a',
    fromTime: at(80),
    toTime: at(65),
    selectionInterval: INTERVAL,
    rowCount: 24,
    valueAreaPercent: 70,
    enabled: true,
    displaySequence: 1,
  },
} satisfies Record<Name, object>

function candles() {
  return Array.from({ length: 300 }, (_, index) => {
    const close = 80_000 + Math.round(Math.sin(index / 9) * 200)
    const open = close - (index % 2 === 0 ? 30 : -30)
    return {
      symbol: 'BTCUSDT',
      interval: INTERVAL,
      time: at(299 - index),
      open,
      high: Math.max(open, close) + 20,
      low: Math.min(open, close) - 20,
      close,
      volume: 10,
      closed: true,
    }
  })
}

const chart = (page: Page) => page.locator(`[data-panel-id="${PANEL}"]`)
const message = (page: Page) => page.getByTestId('deleted-drawing-message')
const stored = (page: Page, name: Name) =>
  page.evaluate(
    ({ key, panel }) => JSON.parse(localStorage.getItem(key) ?? '{}')[panel] ?? [],
    { key: KEYS[name], panel: PANEL },
  )

async function waitForChart(page: Page) {
  await expect(chart(page)).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
  await page.waitForTimeout(800)
}

async function openChart(page: Page, names: Name[]) {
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
  const seed: Record<string, unknown> = {
    '0xdeck-workspace': {
      version: 2,
      activeWorkspaceId: 'ws',
      workspaces: [
        {
          id: 'ws',
          activePanels: [PANEL],
          layout: [{ i: PANEL, x: 0, y: 0, w: 24, h: 40 }],
          gridVersion: 3,
        },
      ],
    },
    '0xdeck-widget-market-intervals': { [PANEL]: INTERVAL },
    '0xdeck-widget-market-indicators': { [PANEL]: [] },
  }
  for (const name of names) seed[KEYS[name]] = { [PANEL]: [SEED[name]] }
  await page.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value))
    }
  }, seed)
  await page.goto('/')
  await waitForChart(page)
}

async function deleteFromMenu(page: Page, name: Name) {
  await page.locator(`#${PANEL}-tools`).click()
  await page.getByRole('menuitem', { name: `Delete ${name}`, exact: true }).click()
  await expect.poll(() => stored(page, name)).toEqual([])
}

/** Clicks down the chart until a drawing that `Delete` removes is under the pointer. */
async function deleteLineOnChart(page: Page) {
  const box = (await chart(page).boundingBox())!
  for (let y = box.y + 4; y < box.y + box.height - 40; y += 5) {
    await page.mouse.click(box.x + box.width * 0.75, y)
    await page.keyboard.press('Delete')
    if ((await stored(page, 'Line 1')).length === 0) return
  }
  throw new Error('no line under the pointer')
}

test('Delete on the chart, then the shortcut, gives the same line back', async ({ page }) => {
  await openChart(page, ['Line 1'])
  await deleteLineOnChart(page)
  await expect(message(page)).toContainText('Line 1 deleted.')

  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => stored(page, 'Line 1')).toEqual([expect.objectContaining(SEED['Line 1'])])
  await expect(message(page)).toHaveCount(0)

  await page.reload()
  await waitForChart(page)
  expect(await stored(page, 'Line 1')).toEqual([expect.objectContaining(SEED['Line 1'])])
})

test('every kind of drawing comes back, the last deleted first', async ({ page }) => {
  const names = Object.keys(KEYS) as Name[]
  await openChart(page, names)
  for (const name of names) await deleteFromMenu(page, name)

  for (const name of [...names].reverse()) {
    await page.keyboard.press('ControlOrMeta+z')
    await expect
      .poll(async () => (await stored(page, name)).map((item: { id: string }) => item.id))
      .toEqual([SEED[name].id])
  }
  expect(await stored(page, 'Box 1')).toEqual([expect.objectContaining(SEED['Box 1'])])
})

test('the message and the Tools menu bring a drawing back too', async ({ page }) => {
  await openChart(page, ['Line 1', 'Box 1'])
  await deleteFromMenu(page, 'Line 1')
  await deleteFromMenu(page, 'Box 1')

  await message(page).getByRole('button', { name: 'Undo' }).click()
  await expect.poll(async () => (await stored(page, 'Box 1')).length).toBe(1)
  expect(await stored(page, 'Line 1')).toEqual([])

  await page.locator(`#${PANEL}-tools`).click()
  await page.getByRole('menuitem', { name: 'Undo delete Line 1' }).click()
  await expect.poll(async () => (await stored(page, 'Line 1')).length).toBe(1)

  await page.locator(`#${PANEL}-tools`).click()
  await expect(page.getByRole('menuitem', { name: /^Delete Line 1/ })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: /^Undo delete/ })).toHaveCount(0)
})

test('the message leaves by itself and the shortcut still works', async ({ page }) => {
  await openChart(page, ['Line 1'])
  await deleteFromMenu(page, 'Line 1')
  await expect(message(page)).toBeVisible()
  await expect(message(page)).toHaveCount(0, { timeout: 12_000 })
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await stored(page, 'Line 1')).length).toBe(1)
})

test('the shortcut does nothing on the chart while another part of the page is used', async ({
  page,
}) => {
  await openChart(page, ['Line 1'])
  await deleteFromMenu(page, 'Line 1')
  await page.locator('header').first().click({ position: { x: 3, y: 3 } })
  await page.keyboard.press('ControlOrMeta+z')
  await page.waitForTimeout(300)
  expect(await stored(page, 'Line 1')).toEqual([])
})
