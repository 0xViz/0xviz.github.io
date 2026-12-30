import { expect, test, type Page } from '@playwright/test'

/** The large one is added last, so without a stored order it covers the small one. */
const SMALL = 'market-times-small1'
const BIG = 'notes-big001'

const panel = (page: Page, id: string) => page.locator(`[data-grid-panel="${id}"]`)
const box = async (page: Page, id: string) => (await panel(page, id).boundingBox())!

/** The panel that is really visible where the two overlap. */
async function onTop(page: Page) {
  const { x, y, width, height } = await box(page, SMALL)
  return page.evaluate(
    ([px, py]) =>
      document.elementFromPoint(px, py)?.closest('[data-grid-panel]')?.getAttribute('data-grid-panel'),
    [x + width / 2, y + height / 2],
  )
}
const expectOnTop = (page: Page, id: string) => expect.poll(() => onTop(page)).toBe(id)

async function headerPoint(page: Page, y = 26) {
  const { x, y: top, width } = await box(page, BIG)
  return [x + width - 100, top + y] as const
}

async function arrange(page: Page, id: string, ...keys: string[]) {
  await panel(page, id).locator('.panel-arrange').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('group', { name: /^Move or resize/ })).toBeVisible()
  await expectOnTop(page, id)
  for (const key of keys) await page.keyboard.press(key)
  await expect(page.getByRole('group', { name: /^Move or resize/ })).toBeHidden()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 })
  await page.addInitScript(
    ([small, big]) => {
      if (localStorage.getItem('0xdeck-workspace')) return
      localStorage.setItem('0xdeck-panel-stack', JSON.stringify({ 'ws-1': [big, small] }))
      localStorage.setItem(
        '0xdeck-workspace',
        JSON.stringify({
          version: 2,
          activeWorkspaceId: 'ws-1',
          workspaces: [
            {
              id: 'ws-1',
              activePanels: [small, big],
              layout: [
                { i: small, x: 8, y: 10, w: 14, h: 14 },
                { i: big, x: 2, y: 2, w: 30, h: 30 },
              ],
              gridVersion: 3,
            },
          ],
        }),
      )
    },
    [SMALL, BIG],
  )
  await page.goto('/')
  await expect(panel(page, BIG)).toBeVisible()
  await expectOnTop(page, SMALL)
})

for (const [name, y] of [['header', 26], ['top edge', 4]] as const) {
  test(`a panel that filled the screen goes back below the small one (${name})`, async ({ page }) => {
    const before = await box(page, BIG)
    await page.mouse.dblclick(...(await headerPoint(page, y)))
    await expect.poll(async () => (await box(page, BIG)).width).toBeGreaterThan(before.width)
    await expectOnTop(page, BIG)
    await page.reload()
    await expect(panel(page, BIG)).toBeVisible()
    await expectOnTop(page, BIG)

    await page.mouse.dblclick(...(await headerPoint(page, y)))
    await expect.poll(() => box(page, BIG)).toEqual(before)
    await expectOnTop(page, SMALL)
    await page.reload()
    await expect(panel(page, BIG)).toBeVisible()
    await expectOnTop(page, SMALL)
  })
}

test('a click on an edge changes nothing, a real move or resize brings the panel to the front', async ({
  page,
}) => {
  await page.mouse.click(...(await headerPoint(page, 4)))
  await page.waitForTimeout(200)
  expect(await onTop(page)).toBe(SMALL)

  const [x, y] = await headerPoint(page)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 80, y, { steps: 5 })
  await page.mouse.up()
  await expectOnTop(page, BIG)
  await page.reload()
  await expect(panel(page, BIG)).toBeVisible()
  await expectOnTop(page, BIG)

  await arrange(page, SMALL, 'ArrowRight', 'Enter')
  await expectOnTop(page, SMALL)
  const { x: left, y: top, width, height } = await box(page, BIG)
  await page.mouse.move(left + width - 3, top + height - 60)
  await page.mouse.down()
  await page.mouse.move(left + width - 90, top + height - 60, { steps: 5 })
  await page.mouse.up()
  await expectOnTop(page, BIG)
})

test('a cancelled move leaves the order alone', async ({ page }) => {
  await arrange(page, BIG, 'ArrowRight', 'Escape')
  await expectOnTop(page, SMALL)
})

test('a reopened panel is back below the small one', async ({ page }) => {
  const before = await box(page, BIG)
  const [x, y] = await headerPoint(page)
  await page.mouse.move(x, y)
  await panel(page, BIG).locator('.panel-close').click()
  await expect(panel(page, BIG)).toHaveCount(0)
  // Another change of the order in between must not forget its place.
  await arrange(page, SMALL, 'ArrowRight', 'Enter')
  await page.reload()
  await page.getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: /^Reopen closed/ }).click()
  await expect.poll(() => panel(page, BIG).boundingBox()).toEqual(before)
  await expectOnTop(page, SMALL)
})

test('filling in a narrow window keeps the place of the wide one', async ({ page }) => {
  const before = await box(page, BIG)
  const fill = async () => {
    const { width } = await box(page, BIG)
    await page.mouse.dblclick(...(await headerPoint(page)))
    await expect.poll(async () => (await box(page, BIG)).width).not.toBe(width)
  }
  await fill()
  const filled = await box(page, BIG)
  await page.setViewportSize({ width: 1000, height: 900 })
  await expect.poll(async () => (await box(page, BIG)).width).toBeLessThan(960)
  const narrow = await box(page, BIG)
  await page.mouse.dblclick(...(await headerPoint(page)))
  await expect.poll(() => box(page, BIG)).not.toEqual(narrow)
  await page.mouse.dblclick(...(await headerPoint(page)))
  await expect.poll(() => box(page, BIG)).toEqual(narrow)
  await page.setViewportSize({ width: 1400, height: 900 })
  await expect.poll(() => box(page, BIG)).toEqual(filled)
  await fill()
  await expect.poll(() => box(page, BIG)).toEqual(before)
})
