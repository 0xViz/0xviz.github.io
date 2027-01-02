import { expect, test, type Page } from '@playwright/test'

/** The other specs start as a returning visitor (`playwright.config.ts`). */
test.use({ storageState: { cookies: [], origins: [] } })

const workspace = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const panels = (page: Page) => page.locator('[data-grid-panel]')

test('a first visitor gets an empty workspace and three examples', async ({ page }) => {
  await page.goto('/')
  await expect(workspace(page, 'Workspace 1')).toHaveAttribute('aria-pressed', 'true')
  await expect(panels(page)).toHaveCount(0)

  await workspace(page, 'BTC Perp VWAP').click()
  await expect(panels(page)).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Interval' })).toContainText('15m')
  await expect(page.locator('textarea')).toHaveValue(/Rolling VWAP/)

  await workspace(page, 'BTC 15m Binary').click()
  await expect(panels(page)).toHaveCount(5)
  await expect(page.locator('textarea')).toHaveValue(/Watchlist/)
  for (const panel of await panels(page).all()) await expect(panel).toBeInViewport({ ratio: 1 })

  await workspace(page, 'BTC Time Based VWAPs').click()
  await expect(panels(page)).toHaveCount(5)
  await expect(page.getByRole('button', { name: 'Interval' })).toHaveText([/30m/, /1D/, /4H/, /1D/, /1W/])
  for (const panel of await panels(page).all()) await expect(panel).toBeInViewport({ ratio: 1 })
})

test('a deleted example stays deleted', async ({ page }) => {
  await page.goto('/')
  await workspace(page, 'BTC 15m Binary').click({ button: 'right' })
  await page.getByRole('menuitem', { name: /Delete/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Delete/ }).click()
  await expect(workspace(page, 'BTC 15m Binary')).toHaveCount(0)
  await page.reload()
  await expect(workspace(page, 'BTC Perp VWAP')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(workspace(page, 'BTC 15m Binary')).toHaveCount(0)
})

test('somebody who was here before keeps the default panels', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('0xdeck-theme', 'neutral'))
  await page.goto('/')
  await expect(panels(page)).toHaveCount(2)
  await expect(workspace(page, 'BTC Perp VWAP')).toHaveCount(0)
})

test('somebody who was here before can add an example, also twice', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('0xdeck-theme', 'neutral'))
  await page.goto('/')
  await expect(panels(page)).toHaveCount(2)
  const add = async (name: string) => {
    await page.getByRole('button', { name: 'Add workspace' }).click()
    await page.getByRole('menuitem', { name, exact: true }).click()
  }

  await add('BTC Time Based VWAPs')
  await expect(workspace(page, 'BTC Time Based VWAPs')).toHaveAttribute('aria-pressed', 'true')
  await expect(panels(page)).toHaveCount(5)
  await expect(page.getByRole('button', { name: 'Interval' })).toHaveText([/30m/, /1D/, /4H/, /1D/, /1W/])

  await add('BTC Perp VWAP')
  await expect(panels(page)).toHaveCount(3)
  await expect(page.locator('textarea')).toHaveValue(/Rolling VWAP/)
  await page.reload()
  await expect(panels(page)).toHaveCount(3)
  await expect(page.locator('textarea')).toHaveValue(/Rolling VWAP/)

  await add('BTC Time Based VWAPs')
  await expect(workspace(page, 'BTC Time Based VWAPs')).toHaveCount(2)
  await workspace(page, 'Workspace 1').click()
  await expect(panels(page)).toHaveCount(2)
  await expect(page.getByRole('alert')).toHaveCount(0)
})
