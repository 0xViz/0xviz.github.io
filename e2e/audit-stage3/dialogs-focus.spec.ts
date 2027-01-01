import { expect, test, type Page } from '@playwright/test'

// Audit A09-004 (temporary branch, never merged): focus stays inside an open modal and returns on close.
async function inDialog(page: Page, name: string) {
  return page.evaluate((n) => {
    const d = [...document.querySelectorAll('[role="dialog"]')].find((e) => e.getAttribute('aria-label') === n || e.querySelector('h2')?.textContent === n)
    return !!d && d.contains(document.activeElement)
  }, name)
}

for (const name of ['Shortcuts', 'Credits']) {
  test(`A09-004 ${name} dialog keeps focus and returns it`, async ({ page }) => {
    await page.goto('/')
    const about = page.getByRole('button', { name: 'About' })
    await about.click()
    await page.getByRole('menuitem', { name }).click()
    const dialog = page.getByRole('dialog', { name })
    await expect(dialog).toBeVisible()
    const trace: boolean[] = []
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); trace.push(await inDialog(page, name)) }
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Shift+Tab'); trace.push(await inDialog(page, name)) }
    console.log(`OBS A09-004 ${name}: focus inside on ${trace.filter(Boolean).length}/${trace.length} Tab/Shift+Tab presses`)
    expect(trace.every(Boolean)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    const back = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName)
    console.log(`OBS A09-004 ${name}: focus after Esc on ${back}`)
    expect(back).toBe('About')
  })
}

test('A09-004 chart settings dialog keeps focus and returns it', async ({ page }) => {
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Chart settings' }).first()
  await trigger.click()
  const dialog = page.getByRole('dialog').first()
  await expect(dialog).toBeVisible()
  const name = (await dialog.getAttribute('aria-label')) ?? (await dialog.locator('h2').first().textContent()) ?? ''
  const trace: boolean[] = []
  for (let i = 0; i < 20; i++) { await page.keyboard.press('Tab'); trace.push(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))) }
  for (let i = 0; i < 20; i++) { await page.keyboard.press('Shift+Tab'); trace.push(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))) }
  console.log(`OBS A09-004 chart settings (${name}): focus inside on ${trace.filter(Boolean).length}/${trace.length}`)
  expect(trace.every(Boolean)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const back = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName)
  console.log(`OBS A09-004 chart settings: focus after Esc on ${back}`)
  expect(back).toBe('Chart settings')
})
