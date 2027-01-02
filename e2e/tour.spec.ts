import { expect, test, type Page } from '@playwright/test'

/** The tour for first visitors. The other specs start as a returning visitor (`playwright.config.ts`). */
test.use({ storageState: { cookies: [], origins: [] } })

const tour = (page: Page) => page.getByRole('region', { name: 'Tour' })
const savedTour = (page: Page) => page.evaluate(() => localStorage.getItem('0xdeck-tour'))

test('a first visitor does the four steps and the tour follows', async ({ page }) => {
  await page.goto('/')
  await expect(tour(page)).toContainText('New to 0xViz?')
  await page.reload()
  await tour(page).getByRole('button', { name: 'Start' }).click()

  await expect(tour(page)).toContainText('1 of 4')
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: '15min Countdown' }).click()

  await expect(tour(page)).toContainText('2 of 4')
  const header = page.locator('[data-grid-panel^="countdown-15m"] .panel-drag-handle')
  await expect(header).toBeInViewport({ ratio: 1 })
  const box = (await header.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + 12)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 300, box.y + 12, { steps: 8 })
  await expect(tour(page)).toContainText('2 of 4')
  await page.mouse.up()

  await expect(tour(page)).toContainText('3 of 4')
  await expect(tour(page)).toContainText('No Perp Chart is in view')
  await page.getByRole('button', { name: 'BTC Perp VWAP' }).click()
  await expect(tour(page)).toContainText('Choose another exchange or interval')
  await page.getByRole('button', { name: 'Interval' }).click()
  await page.getByRole('menuitemradio', { name: '1H', exact: true }).click()

  await expect(tour(page)).toContainText('4 of 4')
  await page.getByRole('button', { name: 'Add workspace' }).click()

  await expect(tour(page)).toContainText('That was the tour')
  expect(await savedTour(page)).toBe('closed')
  await tour(page).getByRole('button', { name: 'Done' }).click()
  await expect(tour(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Workspace 4' })).toBeVisible()
  await expect(tour(page)).toHaveCount(0)
})

test('a declined tour stays closed and can be started from the About menu', async ({ page }) => {
  await page.goto('/')
  await tour(page).getByRole('button', { name: 'No thanks' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'About' })).toBeVisible()
  await expect(tour(page)).toHaveCount(0)

  await page.getByRole('button', { name: 'About' }).click()
  await page.getByRole('menuitem', { name: 'Take the tour' }).click()
  await expect(tour(page)).toContainText('1 of 4')
  await tour(page).getByRole('button', { name: 'Close tour' }).click()
  await expect(tour(page)).toHaveCount(0)
})

test('the card stands next to its target and says when there is none', async ({ page }) => {
  await page.goto('/')
  await tour(page).getByRole('button', { name: 'Start' }).click()
  const button = (await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).boundingBox())!
  await expect
    .poll(async () => (await tour(page).boundingBox())!.y)
    .toBeCloseTo(button.y + button.height + 12, 0)
  await expect(tour(page)).toBeInViewport({ ratio: 1 })

  const skip = tour(page).getByRole('button', { name: 'Skip step' })
  await skip.click()
  await skip.click()
  await page.getByRole('button', { name: 'BTC Perp VWAP' }).click()
  await expect(tour(page)).toContainText('Choose another exchange or interval')
  await page.getByRole('button', { name: 'Go to Screen 3' }).click()
  await expect(tour(page)).toContainText('No Perp Chart is in view')
})

test('someone who was here before is not asked', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('0xdeck-theme', 'neutral'))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'About' })).toBeVisible()
  await expect(tour(page)).toHaveCount(0)
})
