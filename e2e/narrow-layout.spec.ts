import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const A = 'notes-narrow01'
const B = 'market-times-narrow02'
const WIDE = { width: 1440, height: 900 }

const panel = (page: Page, id: string) => page.locator(`[data-grid-panel="${id}"]`)
const box = async (page: Page, id: string) => (await panel(page, id).boundingBox())!
const boxes = async (page: Page) => [await box(page, A), await box(page, B)]

/** Waits until the panels have finished moving to their places. */
async function settled(page: Page) {
  let last = ''
  await expect
    .poll(async () => {
      const now = JSON.stringify(await boxes(page))
      const same = now === last
      last = now
      return same
    }, { intervals: [250] })
    .toBe(true)
  return boxes(page)
}

async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 8 })
  await page.mouse.up()
}

/** Makes A narrower and moves it down and to the right. */
async function arrange(page: Page) {
  const start = await box(page, A)
  await drag(page, start.x + start.width - 5, start.y + 60, -start.width * 0.3, 0)
  await expect.poll(async () => (await box(page, A)).width).toBeLessThan(start.width - 40)
  await settled(page)
  const { x, y, width } = await box(page, A)
  await drag(page, x + width - 100, y + 15, 60, 90)
  await expect.poll(async () => (await box(page, A)).y).toBeGreaterThan(y + 40)
  return settled(page)
}

test.beforeEach(async ({ page }) => {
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
                { i: a, x: 0, y: 0, w: 14, h: 20 },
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
})

for (const width of [900, 375]) {
  test(`a layout arranged at ${width}px survives a reload, a resize and a backup`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize(WIDE)
    await page.goto('/')
    const wide = await settled(page)

    const narrowSize = { width, height: 900 }
    await page.setViewportSize(narrowSize)
    await settled(page)
    const narrow = await arrange(page)

    await page.reload()
    expect(await settled(page)).toEqual(narrow)

    await page.setViewportSize(WIDE)
    expect(await settled(page)).toEqual(wide)
    await page.reload()
    expect(await settled(page)).toEqual(wide)

    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Backup' }).click()
    await page.getByRole('menuitem', { name: /download/i }).click()
    const backup = await readFile(await (await download).path())

    const context = await browser.newContext({
      baseURL: new URL(page.url()).origin,
      viewport: narrowSize,
    })
    const fresh = await context.newPage()
    await fresh.goto('/')
    await fresh
      .getByLabel('Backup file', { exact: true })
      .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup })
    await fresh.getByRole('dialog').getByRole('button', { name: 'Replace' }).click()
    await expect(panel(fresh, A)).toBeVisible()
    expect(await settled(fresh)).toEqual(narrow)
    await context.close()
  })
}

test('a reopened panel is back at its narrow place', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 })
  await page.goto('/')
  await settled(page)
  const before = await arrange(page)
  await panel(page, A).hover()
  await panel(page, A).locator('.panel-close').click()
  await expect(panel(page, A)).toHaveCount(0)
  await page.getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: /Reopen closed/ }).click()
  await expect(panel(page, A)).toBeVisible()
  expect(await settled(page)).toEqual(before)
})

test('a click on a header does not store a narrow layout', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 })
  await page.goto('/')
  const before = await settled(page)
  // A click on the header is not an arrangement.
  await page.mouse.click(before[0].x + before[0].width - 100, before[0].y + 15)
  expect(await page.evaluate(() => localStorage.getItem('0xdeck-workspace'))).not.toContain(
    'narrowLayouts',
  )
})

// The grid switches to the wide layout one pixel later than this window width.
test('the last narrow pixel never overwrites the wide layout', async ({ page }) => {
  await page.setViewportSize(WIDE)
  await page.goto('/')
  const wide = await settled(page)
  await page.setViewportSize({ width: 1216, height: 900 })
  await settled(page)
  await arrange(page)
  await page.reload()
  await page.setViewportSize(WIDE)
  expect(await settled(page)).toEqual(wide)
})

// On a busy computer the width changes again before the grid has drawn the previous layout.
test('quick changes between narrow and wide end in the wide layout', async ({ page }) => {
  await page.setViewportSize(WIDE)
  await page.goto('/')
  const wide = await settled(page)
  await page.setViewportSize({ width: 900, height: 900 })
  await settled(page)
  await arrange(page)
  await page.setViewportSize(WIDE)
  await expect.poll(() => boxes(page)).toEqual(wide)

  const session = await page.context().newCDPSession(page)
  for (let round = 0; round < 4; round += 1) {
    await session.send('Emulation.setCPUThrottlingRate', { rate: 6 })
    await page.locator('.workspace-scroller').evaluate(async (scroller: HTMLElement) => {
      for (const maxWidth of ['860px', '', '860px', '', '860px', '', '860px', '']) {
        scroller.style.maxWidth = maxWidth
        for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame)
      }
    })
    await session.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await expect.poll(() => boxes(page)).toEqual(wide)
  }
})
