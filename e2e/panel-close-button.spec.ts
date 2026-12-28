import { expect, test, type Page } from '@playwright/test'

const A = 'notes-close01'
const B = 'market-times-close02'

const panel = (page: Page, id: string) => page.locator(`[data-grid-panel="${id}"]`)
const box = async (page: Page, id: string) => (await panel(page, id).boundingBox())!

async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 8 })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 })
  await page.addInitScript(
    ([a, b]) => {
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

for (const id of [A, B]) {
  test(`the whole close button of ${id} closes the panel`, async ({ page }) => {
    const button = panel(page, id).locator('.panel-close')
    const { x, y, width, height } = (await button.boundingBox())!
    // The corners are rounded, so the points are just inside them.
    const points = [0.5, 0.15, 0.85].flatMap((fx) => [0.5, 0.15, 0.85].map((fy) => [fx, fy]))
    for (const [fx, fy] of points) {
      const hit = await page.evaluate(
        ([px, py]) => document.elementFromPoint(px, py)?.closest('.panel-close') !== null,
        [x + width * fx, y + height * fy],
      )
      expect(hit, `${fx}, ${fy}`).toBe(true)
    }
    await page.mouse.click(x + width / 2, y + height / 2)
    await expect(panel(page, id)).toHaveCount(0)
  })
}

test('the close button is visible while it has keyboard focus', async ({ page }) => {
  const button = panel(page, A).locator('.panel-close')
  await expect(button).toHaveCSS('opacity', '0')
  await page.keyboard.press('Tab')
  await button.focus()
  await expect(button).toHaveCSS('opacity', '1')
})

test('the header moves the panel below its 12px resize edge', async ({ page }) => {
  const before = await box(page, A)
  await drag(page, before.x + before.width - 100, before.y + 14, 0, 120)
  await expect.poll(async () => (await box(page, A)).y).toBeGreaterThan(before.y + 60)
  const after = await box(page, A)
  expect(after.height).toBe(before.height)
  expect(after.width).toBe(before.width)
})

// Points off the middle too: every edge resizes along its whole length.
const EDGES = [
  { name: 'left', at: [5, 60], by: [80, 0], size: 'width' },
  { name: 'right', at: [-5, 60], by: [-80, 0], size: 'width' },
  { name: 'top', at: [60, 5], by: [0, 60], size: 'height' },
  { name: 'bottom', at: [60, -5], by: [0, -60], size: 'height' },
  { name: 'top right corner', at: [-3, 3], by: [-80, 60], size: 'both' },
  { name: 'top left corner', at: [3, 3], by: [80, 60], size: 'both' },
  { name: 'bottom right corner', at: [-3, -3], by: [-80, -60], size: 'both' },
  { name: 'bottom left corner', at: [3, -3], by: [80, -60], size: 'both' },
] as const

for (const { name, at, by, size } of EDGES) {
  test(`the ${name} resizes the panel`, async ({ page }) => {
    const before = await box(page, A)
    const x = before.x + (at[0] < 0 ? before.width : 0) + at[0]
    const y = before.y + (at[1] < 0 ? before.height : 0) + at[1]
    await drag(page, x, y, by[0], by[1])
    if (size !== 'height') {
      await expect.poll(async () => (await box(page, A)).width).toBeLessThan(before.width - 30)
    }
    if (size !== 'width') {
      await expect.poll(async () => (await box(page, A)).height).toBeLessThan(before.height - 30)
    }
  })
}
