import { expect, test, type Page } from '@playwright/test'

/** A widget added from the menu opens in free space, at a usable size and on the visible screen. */
type Item = { i: string; x: number; y: number; w: number; h: number }

test.use({ viewport: { width: 1280, height: 800 } })

async function open(page: Page, layout: Item[]) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript((layout) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          { id: 'ws-1', activePanels: layout.map((item) => item.i), layout, gridVersion: 3 },
        ],
      }),
    )
  }, layout)
  await page.goto('/')
  await expect(page.getByRole('banner').getByRole('button', { name: 'Add widget' })).toBeVisible()
}

async function places(page: Page): Promise<Item[]> {
  const layout = await page.evaluate(
    () => JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces[0].layout as Item[],
  )
  return layout.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }))
}

/** Adds a widget and returns its panel and its stored place. */
async function add(page: Page, name: string) {
  const before = new Set((await places(page)).map((item) => item.i))
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name, exact: true }).click()
  await expect.poll(async () => (await places(page)).length).toBe(before.size + 1)
  const item = (await places(page)).find(({ i }) => !before.has(i))!
  const { i, ...place } = item
  return { panel: page.locator(`[data-grid-panel="${i}"]`), place }
}

const scrollTop = (page: Page) =>
  page.locator('.workspace-scroller').evaluate((element) => element.scrollTop)

test('two charts added in a row stand side by side, both in view', async ({ page }) => {
  await open(page, [])
  const first = await add(page, 'Perp Chart')
  const second = await add(page, 'Perp Chart')
  expect(first.place).toEqual({ x: 0, y: 0, w: 18, h: 18 })
  expect(second.place).toEqual({ x: 18, y: 0, w: 18, h: 18 })
  await expect(first.panel).toBeInViewport({ ratio: 1 })
  await expect(second.panel).toBeInViewport({ ratio: 1 })
})

test('a widget that opens below the screen is scrolled into view', async ({ page }) => {
  await open(page, [{ i: 'notes-aaa111', x: 0, y: 0, w: 36, h: 36 }])
  const { panel, place } = await add(page, 'Perp Chart')
  expect(place).toEqual({ x: 0, y: 36, w: 18, h: 18 })
  await expect(panel).toBeInViewport({ ratio: 1, timeout: 1_500 })
})

test('a widget opens on the screen in view, not on an earlier one', async ({ page }) => {
  await open(page, [{ i: 'notes-aaa111', x: 0, y: 0, w: 12, h: 18 }])
  await page.keyboard.press('m')
  await page.keyboard.press('3')
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(1_300)
  await page.waitForTimeout(500)
  const before = await scrollTop(page)
  const { panel } = await add(page, 'Market Times')
  await expect(panel).toBeInViewport({ ratio: 1 })
  expect(Math.abs((await scrollTop(page)) - before)).toBeLessThan(20)
})

test('Market Times opens large enough for all its exchanges', async ({ page }) => {
  await open(page, [])
  const { panel } = await add(page, 'Market Times')
  const body = panel.locator('.panel-body')
  await expect(body).toContainText('Sydney')
  expect(await body.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)
})

test('Notes and Market Times open at their smallest width', async ({ page }) => {
  await open(page, [])
  const notes = await add(page, 'Notes')
  const times = await add(page, 'Market Times')
  expect(notes.place).toEqual({ x: 0, y: 0, w: 5, h: 18 })
  expect(times.place).toEqual({ x: 5, y: 0, w: 5, h: 18 })
})

test('Screen Lock keeps the workspace still', async ({ page }) => {
  await open(page, [{ i: 'notes-aaa111', x: 0, y: 0, w: 36, h: 36 }])
  await page.getByRole('button', { name: /lock/i }).click()
  await add(page, 'Perp Chart')
  await page.waitForTimeout(700)
  expect(await scrollTop(page)).toBe(0)
})

test('in a narrow window a new widget goes last and comes into view', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 })
  await open(page, [
    { i: 'notes-aaa111', x: 0, y: 0, w: 12, h: 30 },
    { i: 'notes-bbb222', x: 0, y: 30, w: 12, h: 30 },
  ])
  const { panel, place } = await add(page, 'Perp Chart')
  expect(place.y).toBe(60)
  await expect(panel).toBeInViewport({ ratio: 1 })
})

test('the button in an empty workspace adds a widget and then goes away', async ({ page }) => {
  await open(page, [])
  const button = page.getByRole('main').getByRole('button', { name: 'Add widget' })
  await button.click()
  await page.getByRole('menuitem', { name: 'Market Times' }).click()
  await expect(page.locator('[data-grid-panel^="market-times-"]')).toBeInViewport({ ratio: 1 })
  await expect(button).toHaveCount(0)
  // The closing menu leaves nothing behind that blocks the page.
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await expect(page.getByRole('menuitem', { name: 'Notes' })).toBeVisible()
})
