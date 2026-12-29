import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

/**
 * Everything the user makes lives only in this browser. Pinned here: the full backup and its
 * restore, bringing back a closed chart, and a storage that is full or unreadable.
 * The rules themselves are covered by `src/lib/dataSafety.test.ts`.
 */
const CHART = 'btc-perpetual-chart-aaa111'
const RECTANGLES = '0xdeck-widget-rectangle-instances'
const RECTANGLE = {
  id: 'rect-1',
  startTime: 1_795_000_000,
  endTime: 1_795_090_000,
  priceHigh: 81_000,
  priceLow: 80_000,
}

async function open(page: Page, workspace?: string) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route((url) => url.pathname.startsWith('/api/'), (route) =>
    route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript(
    ({ chart, rectangle, key, workspace }) => {
      if (localStorage.getItem('0xdeck-workspace')) return
      const layout = [{ i: chart, x: 2, y: 3, w: 20, h: 40 }]
      localStorage.setItem(
        '0xdeck-workspace',
        workspace ??
          JSON.stringify({
            version: 2,
            activeWorkspaceId: 'ws-1',
            workspaces: [{ id: 'ws-1', activePanels: [chart], layout, gridVersion: 3 }],
          }),
      )
      localStorage.setItem('0xdeck-theme', 'cream')
      localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [chart]: '4h' }))
      localStorage.setItem(key, JSON.stringify({ [chart]: [rectangle] }))
    },
    { chart: CHART, rectangle: RECTANGLE, key: RECTANGLES, workspace },
  )
  await page.goto('/')
}

const chart = (page: Page) => page.locator(`[data-grid-panel="${CHART}"]`)
const closeChart = (page: Page) => chart(page).locator('.panel-close').dispatchEvent('click')
const stored = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(name) ?? '', key)

async function downloadBackup(page: Page) {
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Backup', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Download backup' }).click()
  return readFile(await (await download).path())
}

const chooseFile = (page: Page, buffer: Buffer) =>
  page
    .getByLabel('Backup file', { exact: true })
    .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer })

test('a backup restores an empty browser, and other tabs follow', async ({ page, browser }) => {
  await open(page)
  await expect(chart(page)).toBeVisible()
  const backup = await downloadBackup(page)

  const context = await browser.newContext({ baseURL: new URL(page.url()).origin })
  const fresh = await context.newPage()
  await fresh.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await expect(chart(fresh)).toHaveCount(0)
  await chooseFile(fresh, backup)
  await fresh.getByRole('dialog').getByRole('button', { name: 'Replace' }).click()

  for (const tab of [fresh, other]) {
    await expect(chart(tab).getByRole('button', { name: 'Interval' })).toContainText('4H')
    await expect(tab.locator('html')).toHaveAttribute('data-theme', 'cream')
  }
  expect(await stored(fresh, RECTANGLES)).toContain('rect-1')
  await context.close()
})

test('a wrong file changes nothing', async ({ page }) => {
  await open(page)
  await chooseFile(page, Buffer.from('{"type":"something else"}'))
  await expect(page.getByRole('dialog')).toContainText('not a 0xViz backup')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  await expect(chart(page)).toBeVisible()
})

test('a closed chart comes back with its place, settings and drawings', async ({ page }) => {
  await open(page)
  const before = await chart(page).boundingBox()
  await closeChart(page)
  await expect(chart(page)).toHaveCount(0)
  await page.reload()
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: /Reopen closed/ }).click()
  await expect(chart(page).getByRole('button', { name: 'Interval' })).toContainText('4H')
  await expect.poll(() => chart(page).boundingBox()).toEqual(before)
  expect(await stored(page, RECTANGLES)).toContain('rect-1')
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await expect(page.getByRole('menuitem', { name: /Reopen closed/ })).toHaveCount(0)
})

test('a full storage never breaks the page and the backup has the unsaved change', async ({
  page,
}) => {
  await open(page)
  await expect(chart(page)).toBeVisible()
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await page.getByRole('banner').getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: 'Market Times' }).click()
  await expect(page.locator('[data-grid-panel^="market-times-"]')).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('Not saved')
  expect((await downloadBackup(page)).toString()).toContain('market-times-')
})

test('unreadable workspaces are copied and reported', async ({ page }) => {
  await open(page, '{"workspaces":[')
  await expect(page.getByRole('alert')).toContainText('could not be read')
  expect(await stored(page, '0xdeck-damaged:0xdeck-workspace')).toBe('{"workspaces":[')
})
