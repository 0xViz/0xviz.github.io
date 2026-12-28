import { expect, test, type Page } from '@playwright/test'

const PANEL = 'notes-theme1'

const token = (page: Page, name: string) =>
  page.evaluate((key) => getComputedStyle(document.documentElement).getPropertyValue(key), name)
const bodyColor = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const openMenu = (page: Page) => page.getByRole('button', { name: 'Choose theme' }).click()

async function setHex(page: Page, field: string, hex: string) {
  await page.locator(`#custom-theme-${field}`).click()
  const picker = page.locator('[data-slot="popover-content"]')
  await picker.getByRole('button', { name: 'Custom color' }).click()
  await picker.getByRole('textbox').fill(hex)
  await picker.getByRole('textbox').press('Enter')
  await page.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript((panel) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem('0xdeck-theme', 'black')
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          {
            id: 'ws-1',
            activePanels: [panel],
            layout: [{ i: panel, x: 0, y: 0, w: 18, h: 30 }],
            gridVersion: 3,
          },
        ],
      }),
    )
  }, PANEL)
  await page.goto('/')
})

test('a theme is made, survives a reload, is edited and deleted', async ({ page }) => {
  const black = await bodyColor(page)
  await openMenu(page)
  await page.getByRole('menuitem', { name: 'New theme' }).click()
  const dialog = page.getByRole('dialog', { name: 'New theme' })
  await dialog.getByLabel('Name').fill('Ocean')

  // Shown while it is edited, gone after Cancel.
  await setHex(page, 'background', '#102030')
  await expect.poll(() => bodyColor(page)).toBe('rgb(16, 32, 48)')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect.poll(() => bodyColor(page)).toBe(black)
  expect(await page.evaluate(() => localStorage.getItem('0xdeck-custom-themes'))).toBeNull()

  await openMenu(page)
  await page.getByRole('menuitem', { name: 'New theme' }).click()
  await dialog.getByLabel('Name').fill('Ocean')
  await setHex(page, 'background', '#102030')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect.poll(() => bodyColor(page)).toBe('rgb(16, 32, 48)')

  // A built-in theme takes every color back.
  await openMenu(page)
  await expect(page.getByRole('menuitemradio', { name: 'Ocean' })).toBeChecked()
  await page.getByRole('menuitemradio', { name: 'Black' }).click()
  await expect.poll(() => bodyColor(page)).toBe(black)
  expect(await token(page, '--card')).toBe('#000000')

  // Light panels with dark text switch the page to the light controls.
  await openMenu(page)
  await page.getByRole('menuitem', { name: 'Edit Ocean' }).click()
  await setHex(page, 'card', '#F0F0F0')
  await setHex(page, 'text', '#202020')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await expect(page.locator(`[data-grid-panel="${PANEL}"]`)).toHaveCSS(
    'background-color',
    'rgb(240, 240, 240)',
  )

  await openMenu(page)
  await page.getByRole('menuitem', { name: 'Edit Ocean' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Click again to delete' }).click()
  await expect.poll(() => bodyColor(page)).toBe(black)
  await openMenu(page)
  await expect(page.getByRole('menuitemradio', { name: 'Ocean' })).toHaveCount(0)
})

test('any tone can be picked with the mouse', async ({ page }) => {
  await openMenu(page)
  await page.getByRole('menuitem', { name: 'New theme' }).click()
  await page.locator('#custom-theme-background').click()
  const picker = page.locator('[data-slot="popover-content"]')
  await picker.getByRole('button', { name: 'Custom color' }).click()

  // Black has no hue in its hex; the chosen one is kept for the square.
  const hue = picker.getByRole('slider', { name: 'Background hue' })
  await hue.focus()
  await page.keyboard.press('End')
  await expect(hue).toHaveAttribute('aria-valuenow', '359')

  const area = picker.getByRole('slider', { name: 'Background tone' })
  const box = (await area.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width + 40, box.y - 40, { steps: 4 })
  await page.mouse.up()
  // Dragged past the corner: full saturation and brightness of the chosen hue.
  await expect(picker.getByRole('textbox')).toHaveValue('#FF0004')
  await expect.poll(() => bodyColor(page)).toBe('rgb(255, 0, 4)')
  await expect(page.getByRole('dialog', { name: 'New theme' })).toBeVisible()
})
