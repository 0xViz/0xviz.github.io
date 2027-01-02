import { expect, test } from '@playwright/test'

test('the About button sits at the bottom of the right-side bar and links out', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 850 })
  await page.goto('/')
  const button = page.getByRole('button', { name: 'About' })
  const box = (await button.boundingBox())!
  const bar = (await page.getByRole('group', { name: 'Screen navigation' }).boundingBox())!
  expect(box.x).toBe(bar.x)
  expect(box.width).toBe(bar.width)
  expect(box.y + box.height).toBe(850 - 16)

  await button.click()
  for (const [name, href] of [
    ['GitHub', 'https://github.com/0xViz/0xviz.github.io'],
    ['Licenses', '/third-party-licenses.txt'],
    ['Dev', 'https://x.com/0xAnre'],
  ]) {
    const link = page.getByRole('menuitem', { name, exact: true })
    await expect(link).toHaveAttribute('href', href)
    await expect(link).toHaveAttribute('target', '_blank')
  }

  // A window too short for both groups scrolls instead of covering the screen buttons.
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1300, height: 200 })
  await button.scrollIntoViewIfNeeded()
  await expect(button).toBeInViewport({ ratio: 1 })
})

test('the About menu lists the shortcuts', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'About' }).click()
  await page.getByRole('menuitem', { name: 'Shortcuts' }).click()
  const dialog = page.getByRole('dialog', { name: 'Shortcuts' })
  for (const text of ['Rename a workspace or screen', 'm, then 1–9', 'Double-click the panel header']) {
    await expect(dialog.getByText(text)).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await page.getByRole('button', { name: 'About' }).click()
  await expect(page.getByRole('menuitem', { name: 'GitHub' })).toBeVisible()
})

test('the About menu credits TradingView with its notice and a link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'About' }).click()
  await page.getByRole('menuitem', { name: 'Credits' }).click()
  const dialog = page.getByRole('dialog', { name: 'Credits' })
  await expect(dialog).toBeVisible()
  // The NOTICE text of lightweight-charts 5.2.0, verbatim (its "(с)" is not a Latin c).
  await expect(dialog).toContainText('TradingView Lightweight Charts™')
  await expect(dialog).toContainText(
    'Copyright (с) 2025 TradingView, Inc. https://www.tradingview.com/',
  )
  const link = dialog.getByRole('link', { name: 'TradingView', exact: true })
  await expect(link).toHaveAttribute('href', 'https://www.tradingview.com/')
  await expect(link).toHaveAttribute('target', '_blank')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('the About menu names the data sources and says that 0xViz is independent', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'About' }).click()
  await page.getByRole('menuitem', { name: 'Data sources' }).click()
  const dialog = page.getByRole('dialog', { name: 'Data sources' })
  await expect(dialog).toContainText(
    'Market data comes from Binance, Hyperliquid, Lighter, Polymarket and MarketLens. Outfox and Outcome markets are read through Hyperliquid.',
  )
  await expect(dialog).toContainText(
    '0xViz is an independent project and is not affiliated with or endorsed by any of them. Data can be late, incomplete or wrong. Nothing here is financial advice.',
  )
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})
