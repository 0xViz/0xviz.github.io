import { expect, test } from '@playwright/test'
import { THEMES } from '../src/themeStorage.ts'

const ID = 'market-times-size01'

test('Market Times shrinks to 5 columns and 6 rows with every text whole', async ({ page }) => {
  await page.setViewportSize({ width: 1728, height: 900 })
  // Tokyo shows the longest text, "Opens in tmrw 9h 32m"; London and CME show their progress.
  await page.clock.setFixedTime(new Date('2026-12-29T14:28:00Z'))
  await page.addInitScript((id) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          {
            id: 'ws-1',
            activePanels: [id],
            layout: [{ i: id, x: 0, y: 0, w: 10, h: 21 }],
            gridVersion: 3,
          },
        ],
      }),
    )
  }, ID)
  await page.goto('/')
  const panel = page.locator(`[data-grid-panel="${ID}"]`)
  await expect(panel).toContainText('Opens in tmrw')
  const stored = () =>
    page.evaluate(() => {
      const { w, h } = JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces[0].layout[0]
      return [w, h]
    })
  const cutTexts = () =>
    panel.locator('.truncate').evaluateAll((nodes) =>
      nodes.filter((node) => node.scrollWidth > node.clientWidth).map((node) => node.textContent),
    )

  const box = (await panel.boundingBox())!
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 10 })
  await page.mouse.up()
  await expect.poll(stored).toEqual([5, 21])
  await expect.poll(async () => (await panel.boundingBox())!.width).toBeLessThan(230)
  expect(await cutTexts()).toEqual([])

  const narrow = (await panel.boundingBox())!
  await page.mouse.move(narrow.x + narrow.width / 2, narrow.y + narrow.height - 2)
  await page.mouse.down()
  await page.mouse.move(narrow.x + narrow.width / 2, narrow.y + 20, { steps: 10 })
  await page.mouse.up()
  await expect.poll(stored).toEqual([5, 6])
  await expect.poll(async () => (await panel.boundingBox())!.height).toBeLessThan(110)

  await page.reload()
  await expect(panel).toContainText('New York [NYSE]')
  expect(await stored()).toEqual([5, 6])

  // Themes bring their own fonts, some wider than the default one.
  for (const theme of THEMES) {
    await page.evaluate((id) => localStorage.setItem('0xdeck-theme', id), theme)
    await page.reload()
    await expect(panel).toContainText('Opens in tmrw')
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    expect(await cutTexts(), theme).toEqual([])
  }
})
