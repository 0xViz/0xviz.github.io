import { expect, test } from '@playwright/test'

/** The note of one chart: saved as typed, resizable, marked on its icon and not cloned. */
const PANEL = 'btc-perpetual-chart-aaa111'

test('a chart keeps its own note and its size', async ({ page }) => {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route((url) => url.pathname.startsWith('/api/'), (route) =>
    route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript((panel) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    const layout = [{ i: panel, x: 0, y: 0, w: 24, h: 20 }]
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', activePanels: [panel], layout, gridVersion: 3 }],
      }),
    )
  }, PANEL)
  await page.goto('/')

  const card = page.locator(`[data-grid-panel="${PANEL}"]`)
  const pad = page.getByRole('textbox', { name: 'Chart note' })
  await card.getByRole('button', { name: 'Chart note', exact: true }).click()
  await expect(pad).toBeFocused()
  await page.keyboard.type('Long above 49k')

  // Drag the bottom-right corner.
  await page.waitForTimeout(200)
  const before = (await pad.boundingBox())!
  const corner = { x: before.x + before.width - 4, y: before.y + before.height - 4 }
  await page.mouse.move(corner.x, corner.y)
  await page.mouse.down()
  await page.mouse.move(corner.x + 80, corner.y + 60, { steps: 4 })
  await page.mouse.up()
  const resized = (await pad.boundingBox())!
  expect(resized.width - before.width).toBeCloseTo(80, -1)
  expect(resized.height - before.height).toBeCloseTo(60, -1)
  await page.keyboard.press('Escape')
  await expect(pad).toHaveCount(0)

  await page.reload()
  // Hovering shows the note without taking the focus; leaving hides it.
  const icon = card.getByRole('button', { name: 'Chart note (has text)' })
  await icon.hover()
  await expect(pad).toHaveValue('Long above 49k')
  await expect(pad).not.toBeEditable()
  await expect(pad).not.toBeFocused()
  await page.mouse.move(5, 5)
  await expect(pad).toHaveCount(0)
  await expect(icon).not.toBeFocused()

  // A click turns the shown note into the editor, a second one closes it.
  await icon.hover()
  await expect(pad).toBeVisible()
  await icon.click()
  await expect(pad).toBeFocused()
  await page.mouse.move(5, 5)
  await page.keyboard.type('!')
  await expect(pad).toHaveValue('Long above 49k!')
  await page.keyboard.press('Backspace')
  await icon.click()
  await expect(pad).toHaveCount(0)
  await page.mouse.move(5, 5)

  await card.getByRole('button', { name: 'Chart note (has text)' }).click()
  await expect(pad).toHaveValue('Long above 49k')
  await page.waitForTimeout(200)
  expect((await pad.boundingBox())!.width).toBeCloseTo(resized.width, 0)
  expect((await pad.boundingBox())!.height).toBeCloseTo(resized.height, 0)
  await page.keyboard.press('Escape')

  await card.getByRole('button', { name: 'Chart settings' }).click()
  await page.getByRole('menuitem', { name: 'Clone chart' }).click()
  const clone = page.locator(`[data-grid-panel^="btc-"]:not([data-grid-panel="${PANEL}"])`)
  // An empty note has nothing to show on hover.
  await clone.getByRole('button', { name: 'Chart note', exact: true }).hover()
  await expect(page.getByRole('tooltip')).toHaveText(['Chart note'])
  await page.waitForTimeout(400)
  await expect(pad).toHaveCount(0)
  await clone.getByRole('button', { name: 'Chart note', exact: true }).click()
  await expect(pad).toHaveValue('')
})

test('chart header icons are named by the shared tooltip', async ({ page }) => {
  await page.goto('/')
  const card = page.locator('[data-grid-panel^="btc-"]').first()
  const tooltip = page.getByRole('tooltip')
  for (const name of ['Indicators', 'Tools', 'Chart settings', 'Chart note']) {
    const icon = card.getByRole('button', { name, exact: true })
    await icon.hover()
    await expect(tooltip).toHaveText([name])
    await expect(icon).not.toHaveAttribute('title')
  }
  // Closing a menu with the mouse leaves no tooltip behind.
  await card.getByRole('button', { name: 'Tools', exact: true }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(tooltip).toHaveCount(0)
  await page.mouse.click(5, 600)
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.waitForTimeout(300)
  await expect(tooltip).toHaveCount(0)
  // Neither does closing it with the keyboard, but tabbing to an icon names it.
  await card.getByRole('button', { name: 'Tools', exact: true }).press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.waitForTimeout(300)
  await expect(tooltip).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(tooltip).toHaveText(['Chart settings'])
})
