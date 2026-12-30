import { expect, test, type Page } from '@playwright/test'

type Item = { i: string; x: number; y: number; w: number; h: number }
const BUTTON = { i: 'widget-button-aaa111', x: 14, y: 8, w: 1, h: 2 }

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
}

const places = (page: Page): Promise<Item[]> =>
  page.evaluate(() =>
    (JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces[0].layout as Item[]).map(
      ({ i, x, y, w, h }) => ({ i, x, y, w, h }),
    ),
  )
const button = (page: Page) => page.getByRole('button', { name: 'Choose a widget' })
const gallery = (page: Page) => page.getByRole('dialog', { name: 'Widgets' })

test('a click opens the gallery and the chosen widget opens beside the button', async ({ page }) => {
  await open(page, [BUTTON])
  const box = (await button(page).boundingBox())!
  expect([box.width, box.height]).toEqual([30, 30])
  await button(page).click()
  await expect(gallery(page).getByRole('option')).toHaveCount(13)
  await expect(gallery(page)).toBeInViewport({ ratio: 1 })
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${process.env.SHOTS}/open.png` })
  }
  await gallery(page).getByRole('option', { name: 'Stat Card' }).click()
  await expect(gallery(page)).toHaveCount(0)
  await expect.poll(async () => (await places(page)).length).toBe(2)
  expect((await places(page))[1]).toMatchObject({ x: 15, y: 8 })
  await expect(page.locator('[data-grid-panel^="stat-card-"]')).toBeInViewport({ ratio: 1 })
  await expect(button(page)).toBeVisible()
})

test('dragging moves the button and does not open the gallery', async ({ page }) => {
  await open(page, [BUTTON])
  const box = (await button(page).boundingBox())!
  await page.mouse.move(box.x + 15, box.y + 15)
  await page.mouse.down()
  await page.mouse.move(box.x + 315, box.y + 215, { steps: 8 })
  await page.mouse.up()
  await expect.poll(async () => (await places(page))[0].x).toBeGreaterThan(BUTTON.x + 5)
  await expect(gallery(page)).toHaveCount(0)
  const moved = (await places(page))[0]
  await page.reload()
  await expect(button(page)).toBeVisible()
  expect((await places(page))[0]).toEqual(moved)
  await button(page).click()
  await expect(gallery(page)).toBeVisible()
})

test('search, arrow keys, Enter and Shift work without the mouse', async ({ page }) => {
  await open(page, [BUTTON])
  await button(page).focus()
  await page.keyboard.press('Enter')
  const search = page.getByRole('combobox', { name: 'Search widgets' })
  await expect(search).toBeFocused()
  const selected = gallery(page).getByRole('option', { selected: true })
  await expect(selected).toHaveAccessibleName('Perp Chart')
  await page.keyboard.press('ArrowRight')
  await expect(selected).toHaveAccessibleName('15min Binary Wide')
  await page.keyboard.press('ArrowDown')
  await expect(selected).toHaveAccessibleName('BTC 15m Watchlist')
  await page.keyboard.press('ArrowUp')
  await expect(selected).toHaveAccessibleName('15min Binary Wide')
  await search.fill('zzz')
  await expect(gallery(page)).toContainText('No widget found')
  await page.keyboard.press('Enter')
  await search.fill('sessions')
  await expect(gallery(page).getByRole('option')).toHaveCount(1)
  await page.keyboard.press('Shift+Enter')
  await expect.poll(async () => (await places(page)).length).toBe(2)
  await expect(gallery(page)).toBeVisible()
  await expect(search).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(gallery(page)).toHaveCount(0)
  await expect(button(page)).toBeFocused()
})

test('it stays above a panel it lies on, and right-click removes it', async ({ page }) => {
  await open(page, [BUTTON, { i: 'notes-bbb222', x: 6, y: 0, w: 20, h: 30 }])
  await button(page).click()
  await expect(gallery(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await button(page).click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Remove' }).click()
  await expect(button(page)).toHaveCount(0)
  expect((await places(page)).map(({ i }) => i)).toEqual(['notes-bbb222'])
})

test('right-click moves it by key', async ({ page }) => {
  await open(page, [BUTTON])
  await button(page).click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Move', exact: true }).click()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await places(page))[0].x).toBe(BUTTON.x + 1)
})

test('the gallery fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await open(page, [BUTTON])
  await button(page).click()
  await expect(gallery(page)).toBeInViewport({ ratio: 1 })
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${process.env.SHOTS}/phone.png` })
  }
  await gallery(page).getByRole('option', { name: 'Stat Card' }).click()
  await expect(page.locator('[data-grid-panel^="stat-card-"]')).toBeInViewport({ ratio: 1 })
})

test('in a window of medium width the widget opens in the closest gap', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 })
  await open(page, [BUTTON, { i: 'market-times-ccc333', x: 0, y: 12, w: 10, h: 18 }])
  const at = (await button(page).boundingBox())!
  await button(page).click()
  await gallery(page).getByRole('option', { name: 'BTC 15m Odds' }).click()
  const card = page.locator('[data-grid-panel^="polymarket-odds-card-"]')
  await expect(card).toBeInViewport({ ratio: 1 })
  // Market Times fills the rows right below the button, so the closest gap is below it.
  const others = page.locator('[data-grid-panel^="market-times-"]')
  const [box, other] = [(await card.boundingBox())!, (await others.boundingBox())!]
  const overlaps =
    box.x < other.x + other.width && other.x < box.x + box.width &&
    box.y < other.y + other.height && other.y < box.y + box.height
  expect(overlaps).toBe(false)
  expect(box.width).toBeLessThan(400)
  await page.reload()
  await expect.poll(async () => (await card.boundingBox())?.y).toBeCloseTo(box.y, 0)
  expect((await button(page).boundingBox())!.y).toBeCloseTo(at.y, 0)
})
