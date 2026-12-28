import { expect, test, type Page } from '@playwright/test'

const A = 'notes-fill01'
const B = 'market-times-fill02'

const panel = (page: Page, id: string) => page.locator(`[data-grid-panel="${id}"]`)
const box = async (page: Page, id: string) => (await panel(page, id).boundingBox())!
/** The free strip left of the Notes buttons; its top is covered by the resize edge. */
async function doubleClickHeader(page: Page, id: string, y = 26) {
  const { x, y: top, width } = await box(page, id)
  await page.mouse.dblclick(x + width - 100, top + y)
}

async function expectFilled(page: Page, id: string) {
  await expect.poll(async () => (await box(page, id)).width).toBeGreaterThan(1000)
  const main = (await page.locator('main.workspace-scroller').boundingBox())!
  const filled = await box(page, id)
  expect(filled.x).toBe(16)
  expect(filled.x + filled.width).toBe(main.x + main.width - 16)
  expect(Math.abs(filled.y - main.y - 16)).toBeLessThanOrEqual(10)
  expect(Math.abs(main.y + main.height - filled.y - filled.height - 16)).toBeLessThanOrEqual(10)
  return filled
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
                { i: a, x: 3, y: 2, w: 14, h: 20 },
                { i: b, x: 18, y: 4, w: 14, h: 20 },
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

test('a double-click on the header fills the screen and the next one goes back', async ({ page }) => {
  const [beforeA, beforeB] = [await box(page, A), await box(page, B)]
  await doubleClickHeader(page, A)
  await expectFilled(page, A)
  // On top of the other panel, which keeps its place.
  expect(await box(page, B)).toEqual(beforeB)
  const covered = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest('[data-grid-panel]')?.getAttribute('data-grid-panel'),
    [beforeB.x + 50, beforeB.y + 100],
  )
  expect(covered).toBe(A)

  await page.reload()
  await expect(panel(page, A)).toBeVisible()
  await expectFilled(page, A)
  await doubleClickHeader(page, A, 5)
  await expect.poll(() => box(page, A)).toEqual(beforeA)
  await page.reload()
  await expect.poll(() => box(page, A)).toEqual(beforeA)
})

test('it fills the screen that is in view', async ({ page }) => {
  await page.getByRole('button', { name: 'Go to Screen 2' }).click()
  await expect
    .poll(() => page.locator('main.workspace-scroller').evaluate((el) => el.scrollTop / el.clientHeight))
    .toBe(1)
  // Bring a panel to the second screen, then fill it there.
  await page.evaluate((a) => {
    const stored = JSON.parse(localStorage.getItem('0xdeck-workspace')!)
    stored.workspaces[0].layout.find((item: { i: string }) => item.i === a).y = 50
    localStorage.setItem('0xdeck-workspace', JSON.stringify(stored))
  }, A)
  await page.waitForTimeout(300)
  await page.reload()
  await expect(panel(page, A)).toBeInViewport()
  await doubleClickHeader(page, A)
  await expectFilled(page, A)
})

test('a resized panel fills again, and controls or the body never do', async ({ page }) => {
  await doubleClickHeader(page, A)
  const filled = await expectFilled(page, A)
  await page.mouse.move(filled.x + filled.width - 2, filled.y + filled.height / 2)
  await page.mouse.down()
  await page.mouse.move(filled.x + filled.width - 400, filled.y + filled.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => (await box(page, A)).width).toBeLessThan(filled.width - 300)
  const resized = await box(page, A)

  await panel(page, A).locator('.panel-body').dblclick({ position: { x: 200, y: 200 } })
  await page.waitForTimeout(200)
  expect(await box(page, A)).toEqual(resized)

  await doubleClickHeader(page, A)
  await expectFilled(page, A)
  await doubleClickHeader(page, A)
  await expect.poll(() => box(page, A)).toEqual(resized)
})

test('a double-click inside a chart control or its dialog leaves the chart alone', async ({ page }) => {
  await page.getByRole('button', { name: 'Widget ekle' }).click()
  await page.getByRole('menuitem', { name: 'Perp Chart', exact: true }).click()
  const chart = page.locator('[data-grid-panel^="btc-perpetual-chart-"]')
  await chart.scrollIntoViewIfNeeded()
  const width = (await chart.boundingBox())!.width
  await chart.getByRole('button', { name: 'Chart settings' }).click()
  await page.getByRole('menuitem', { name: 'Candle colors' }).click()
  await page.getByRole('dialog').getByRole('heading').dblclick()
  await page.keyboard.press('Escape')
  await chart.getByRole('button', { name: 'Indicators' }).dblclick()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  expect((await chart.boundingBox())!.width).toBe(width)
})
