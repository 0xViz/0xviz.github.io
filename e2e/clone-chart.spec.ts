import { expect, test, type Page } from '@playwright/test'

/**
 * Chart settings → Clone chart: the copy opens in the same workspace with the settings and drawings
 * of the original, and the two charts are independent afterwards. The market feed is not mocked
 * with candles; nothing here depends on chart pixels.
 */

const SOURCE = 'btc-perpetual-chart-aaa111'
const RECTANGLE = {
  id: 'rect-1',
  startTime: 1_795_000_000,
  endTime: 1_795_090_000,
  priceHigh: 81_000,
  priceLow: 80_000,
}

async function seed(page: Page, layout: Record<string, unknown>[]) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route((url) => url.pathname.startsWith('/api/'), (route) =>
    route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript(
    ({ layout, source, rectangle }) => {
      if (localStorage.getItem('0xdeck-workspace')) return
      const put = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value))
      put('0xdeck-workspace', {
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          { id: 'ws-1', activePanels: layout.map((item) => item.i), layout, gridVersion: 3 },
        ],
      })
      put('0xdeck-widget-market-exchanges', { [source]: 'hyperliquid' })
      put('0xdeck-widget-market-intervals', { [source]: '4h' })
      put('0xdeck-widget-market-indicators', { [source]: ['rsi'] })
      put('0xdeck-widget-rectangle-instances', { [source]: [rectangle] })
    },
    { layout, source: SOURCE, rectangle: RECTANGLE },
  )
  await page.goto('/')
}

const panels = (page: Page) => page.locator('[data-grid-panel^="btc-perpetual-chart-"]')

async function clone(page: Page) {
  await page
    .locator(`[data-grid-panel="${SOURCE}"]`)
    .getByRole('button', { name: 'Chart settings' })
    .click()
  await page.getByRole('menuitem', { name: 'Clone chart' }).click()
  await expect(panels(page)).toHaveCount(2)
  const ids = await panels(page).evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLElement).dataset.gridPanel ?? ''),
  )
  return ids.find((id) => id !== SOURCE) ?? ''
}

const records = (page: Page, key: string) =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? '{}'), key) as Promise<
    Record<string, unknown>
  >

test('the clone has the settings of the original and is independent of it', async ({ page }) => {
  await seed(page, [{ i: SOURCE, x: 0, y: 0, w: 20, h: 40 }])
  const cloneId = await clone(page)
  const copy = page.locator(`[data-grid-panel="${cloneId}"]`)

  await expect(copy.getByRole('button', { name: 'Exchange' })).toContainText('HL')
  await expect(copy.getByRole('button', { name: 'Interval' })).toContainText('4H')
  for (const key of ['0xdeck-widget-market-indicators', '0xdeck-widget-rectangle-instances']) {
    const stored = await records(page, key)
    expect(stored[cloneId]).toEqual(stored[SOURCE])
  }

  // Same size, directly below, and scrolled into view.
  const original = await page.locator(`[data-grid-panel="${SOURCE}"]`).boundingBox()
  await expect(copy).toBeInViewport({ ratio: 0.9 })
  const box = await copy.boundingBox()
  expect(box?.width).toBe(original?.width)
  expect(box?.height).toBe(original?.height)

  await copy.getByRole('button', { name: 'Interval' }).click()
  await page.getByRole('menuitemradio', { name: '1D' }).click()
  await expect
    .poll(() => records(page, '0xdeck-widget-market-intervals'))
    .toEqual({ [SOURCE]: '4h', [cloneId]: '1d' })

  await page.reload()
  await expect(panels(page)).toHaveCount(2)
  await expect(
    page.locator(`[data-grid-panel="${cloneId}"]`).getByRole('button', { name: 'Interval' }),
  ).toContainText('1D')

  // Closing the original leaves the clone and its drawing in place.
  await page.locator(`[data-grid-panel="${SOURCE}"]`).hover()
  await page.locator(`[data-grid-panel="${SOURCE}"] .panel-close`).dispatchEvent('click')
  await expect(panels(page)).toHaveCount(1)
  expect((await records(page, '0xdeck-widget-rectangle-instances'))[cloneId]).toHaveLength(1)
})

test('the clone never covers or moves another widget', async ({ page }) => {
  const layout = [
    { i: SOURCE, x: 0, y: 0, w: 18, h: 14 },
    { i: 'notes-bbb222', x: 0, y: 14, w: 18, h: 14 },
  ]
  await seed(page, layout)
  const cloneId = await clone(page)
  const stored = (await records(page, '0xdeck-workspace')) as {
    workspaces: { layout: { i: string; x: number; y: number; w: number; h: number }[] }[]
  }
  const items = stored.workspaces[0].layout.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }))
  expect(items).toEqual([...layout, { i: cloneId, x: 18, y: 14, w: 18, h: 14 }])
})
