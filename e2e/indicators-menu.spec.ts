import { expect, test, type Page } from '@playwright/test'

/** The Indicators menu shows every row, or that there are more, and why a row is off. */
async function openMenu(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size)
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Indicators' }).click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  return menu
}

const hiddenPixels = (element: Element) => element.scrollHeight - element.clientHeight

test('every row fits a 1440×900 window, under headings', async ({ page }) => {
  const menu = await openMenu(page, { width: 1440, height: 900 })
  expect(await menu.evaluate(hiddenPixels)).toBe(0)
  await expect(menu.getByText('Position Markers')).toBeInViewport({ ratio: 1 })
  await expect(menu.locator('[data-slot="menu-more-below"]')).toHaveCount(0)
  for (const name of ['EMA and RSI', 'VWAP', 'Rolling VWAP', 'Liquidations and orders', 'Wallet']) {
    await expect(menu.getByRole('group', { name, exact: true })).toBeVisible()
  }
})

test('a row that is off names the intervals it works on', async ({ page }) => {
  const menu = await openMenu(page, { width: 1440, height: 900 })
  const vwap = menu.getByRole('group', { name: 'VWAP', exact: true })
  await expect(vwap).toContainText('Monthly VWAP· only on 4H, 1D')
  await expect(vwap).toContainText('Yearly VWAP· only on 1D, 1W')
  await expect(vwap).not.toContainText('Daily VWAP·')
})

test('a short window shows an arrow until the end of the list', async ({ page }) => {
  const menu = await openMenu(page, { width: 1000, height: 420 })
  const more = menu.locator('[data-slot="menu-more-below"]')
  expect(await menu.evaluate(hiddenPixels)).toBeGreaterThan(50)
  await expect(more).toHaveCount(1)
  const box = (await menu.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(420)
  await menu.hover()
  await page.mouse.wheel(0, 1000)
  await expect(more).toHaveCount(0)
  await expect(menu.getByText('Position Markers')).toBeInViewport({ ratio: 1 })
})
