import { expect, test, type Page } from '@playwright/test'

const A = 'notes-arrange01'
const B = 'market-times-arrange02'

const panel = (page: Page, id: string) => page.locator(`[data-grid-panel="${id}"]`)
const bar = (page: Page) => page.getByRole('group', { name: /^Move or resize/ })
const arrangeButton = (page: Page, id: string) => panel(page, id).locator('.panel-arrange')
const stored = (page: Page, id: string) =>
  page.evaluate((panelId) => {
    const [workspace] = JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces
    const { x, y, w, h } = workspace.layout.find((item: { i: string }) => item.i === panelId)
    return [x, y, w, h]
  }, id)

async function openMenu(page: Page, id: string) {
  const { x, y } = (await panel(page, id).locator('.panel-drag-handle').boundingBox())!
  await page.mouse.click(x + 20, y + 14, { button: 'right' })
  await page.getByRole('menuitem', { name: 'Move or resize' }).click()
  await expect(bar(page)).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 })
  await page.addInitScript(
    ([a, b]) => {
      if (localStorage.getItem('0xdeck-workspace')) return
      localStorage.setItem(
        '0xdeck-workspace',
        JSON.stringify({
          version: 2,
          activeWorkspaceId: 'ws-1',
          workspaces: [
            {
              id: 'ws-1',
              activePanels: [a, b],
              layout: [
                { i: a, x: 3, y: 5, w: 14, h: 20 },
                { i: b, x: 20, y: 5, w: 12, h: 20 },
              ],
              gridVersion: 3,
            },
          ],
        }),
      )
    },
    [A, B],
  )
  await page.goto('/')
  await expect(panel(page, A)).toBeVisible()
})

test('a panel is moved and resized with the keyboard only', async ({ page }) => {
  const before = (await panel(page, A).boundingBox())!
  // The header's own controls come first; the button shows once the focus reaches it.
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab')
    if (await arrangeButton(page, A).evaluate((el) => el === document.activeElement)) break
  }
  await expect(arrangeButton(page, A)).toBeFocused()
  await expect(arrangeButton(page, A)).toHaveCSS('opacity', '1')
  await page.keyboard.press('Enter')
  await expect(bar(page)).toBeVisible()

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowUp')
  await expect(bar(page).getByRole('status')).toHaveText('Column 6, row 7, 15 wide, 19 high')
  await expect.poll(async () => (await panel(page, A).boundingBox())!.x).toBeGreaterThan(before.x + 50)
  await page.keyboard.press('Enter')

  await expect(bar(page)).toHaveCount(0)
  await expect(arrangeButton(page, A)).toBeFocused()
  expect(await stored(page, A)).toEqual([5, 6, 15, 19])
  await page.reload()
  await expect(panel(page, A)).toBeVisible()
  expect(await stored(page, A)).toEqual([5, 6, 15, 19])
})

test('Esc puts the panel back', async ({ page }) => {
  const before = await panel(page, A).boundingBox()
  await arrangeButton(page, A).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Escape')
  await expect(bar(page)).toHaveCount(0)
  await expect.poll(() => panel(page, A).boundingBox()).toEqual(before)
  expect(await stored(page, A)).toEqual([3, 5, 14, 20])
})

test('the same is done with clicks, from the right-click menu of the header', async ({ page }) => {
  await openMenu(page, B)
  await bar(page).getByRole('button', { name: 'Move left' }).click()
  await bar(page).getByRole('button', { name: 'Taller' }).click()
  // The keys go on working after a click.
  await page.keyboard.press('ArrowUp')
  await bar(page).getByRole('button', { name: 'Done' }).click()
  expect(await stored(page, B)).toEqual([19, 4, 12, 21])
  expect(await stored(page, A)).toEqual([3, 5, 14, 20])
})

test('a panel moved below the window stays in view, above the bar', async ({ page }) => {
  await openMenu(page, A)
  for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowDown')
  await expect
    .poll(async () => {
      const box = (await panel(page, A).boundingBox())!
      return box.y > 0 && box.y + box.height <= (await bar(page).boundingBox())!.y
    })
    .toBe(true)
})

test('a narrow window keeps its bar inside and saves its own layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await openMenu(page, A)
  const box = (await bar(page).boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(375)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  expect(await stored(page, A)).toEqual([3, 5, 14, 20])
  const narrow = await page.evaluate(
    () => JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces[0].narrowLayouts,
  )
  expect(narrow.sm).toHaveLength(2)
})

test('switching the workspace ends arranging without saving', async ({ page }) => {
  await openMenu(page, A)
  await page.keyboard.press('ArrowDown')
  await page.getByRole('button', { name: 'Add workspace' }).click()
  await page.getByRole('menuitem', { name: 'Empty workspace' }).click()
  await expect(bar(page)).toHaveCount(0)
  expect(await stored(page, A)).toEqual([3, 5, 14, 20])
})

test('closing panels by key keeps the focus in the workspace', async ({ page }) => {
  await panel(page, A).locator('.panel-close').focus()
  await page.keyboard.press('Enter')
  await expect(arrangeButton(page, B)).toBeFocused()
  await panel(page, B).locator('.panel-close').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main').getByRole('button', { name: 'Add widget' })).toBeFocused()
})
