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
  await page.getByRole('button', { name: 'BTC Perp VWAP' }).click()

  await expect(tour(page)).toContainText('2 of 4')
  await expect(tour(page)).toContainText('Choose another exchange or interval')
  await page.getByRole('button', { name: 'Interval' }).click()
  await page.getByRole('menuitemradio', { name: '1H', exact: true }).click()

  await expect(tour(page)).toContainText('3 of 4')
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: '15min Countdown' }).click()

  await expect(tour(page)).toContainText('4 of 4')
  const header = page.locator('[data-grid-panel^="countdown-15m"] .panel-drag-handle')
  await expect(header).toBeInViewport({ ratio: 1 })
  // The page scrolls smoothly to the new panel.
  let top = -1
  await expect
    .poll(async () => {
      const before = top
      top = (await header.boundingBox())!.y
      return top === before
    })
    .toBe(true)
  const box = (await header.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + 12)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 300, box.y + 12, { steps: 8 })
  await expect(tour(page)).toContainText('4 of 4')
  await page.mouse.up()

  await expect(tour(page)).toContainText('Now build your own')
  expect(await savedTour(page)).toBe('closed')
  await tour(page).getByRole('button', { name: 'Done' }).click()
  await expect(tour(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'BTC Perp VWAP' })).toBeVisible()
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
  const button = (await page.getByRole('button', { name: 'BTC Perp VWAP' }).boundingBox())!
  await expect
    .poll(async () => (await tour(page).boundingBox())!.y)
    .toBeCloseTo(button.y + button.height + 12, 0)
  await expect(tour(page)).toBeInViewport({ ratio: 1 })

  await tour(page).getByRole('button', { name: 'Skip step' }).click()
  await expect(tour(page)).toContainText('No Perp Chart is in view')
  await page.getByRole('button', { name: 'BTC Perp VWAP' }).click()
  await expect(tour(page)).toContainText('Choose another exchange or interval')
})

test('with the example open already the tour starts at its chart', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'BTC Perp VWAP' }).click()
  await expect(tour(page)).toContainText('New to 0xViz?')
  await tour(page).getByRole('button', { name: 'Start' }).click()
  await expect(tour(page)).toContainText('Choose another exchange or interval')
  await expect(tour(page)).toContainText('1 of 3')
})

test('without the examples the tour has three steps', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('0xdeck-theme', 'neutral'))
  await page.goto('/')
  await page.getByRole('button', { name: 'About' }).click()
  await page.getByRole('menuitem', { name: 'Take the tour' }).click()
  await expect(tour(page)).toContainText('Set up a chart')
  await expect(tour(page)).toContainText('1 of 3')
})

test('someone who was here before is not asked', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('0xdeck-theme', 'neutral'))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'About' })).toBeVisible()
  await expect(tour(page)).toHaveCount(0)
})
