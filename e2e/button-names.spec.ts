import { expect, test } from '@playwright/test'

/** A button says what it acts on, and nothing around the panels is smaller than 24px. */
const CHART = 'btc-perpetual-chart-aaa111'
const NOTES = 'notes-aaa111'

test('names say what a button acts on and targets are at least 24px', async ({ page }) => {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route((url) => url.pathname.startsWith('/api/'), (route) =>
    route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript(
    ([chart, notes]) => {
      const layout = [
        { i: chart, x: 0, y: 0, w: 18, h: 24 },
        { i: notes, x: 18, y: 0, w: 18, h: 24 },
      ]
      localStorage.setItem(
        '0xdeck-workspace',
        JSON.stringify({
          version: 2,
          activeWorkspaceId: 'ws-1',
          workspaces: [{ id: 'ws-1', activePanels: [chart, notes], layout, gridVersion: 3 }],
        }),
      )
    },
    [CHART, NOTES],
  )
  await page.goto('/')

  await expect(page.getByTestId('chart-text-summary')).toHaveText(
    'BTC perpetual chart, Binance, 1m. No price yet.',
  )
  await expect(page.getByRole('textbox', { name: 'Note text: Daily log' })).toBeVisible()

  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, [role="button"]')]
      .map((button) => {
        const { width, height } = button.getBoundingClientRect()
        const after = getComputedStyle(button, '::after')
        const grow = after.position === 'absolute' ? -2 * (parseFloat(after.left) || 0) : 0
        return { name: button.getAttribute('aria-label') ?? button.textContent, width: width + grow, height: height + grow }
      })
      .filter(({ width, height }) => width > 0 && (width < 24 || height < 24)),
  )
  expect(small).toEqual([])

  // The whole 24px of a note tab's close mark takes the click, next to its neighbour too.
  const close = page.getByRole('button', { name: 'Close Daily log' })
  const box = (await close.boundingBox())!
  for (const x of [box.x - 3, box.x + box.width + 3]) {
    const name = await page.evaluate(
      ([left, top]) =>
        document.elementFromPoint(left, top)?.closest('[aria-label]')?.getAttribute('aria-label'),
      [x, box.y + box.height / 2],
    )
    expect(name).toBe('Close Daily log')
  }

  await page.locator(`#${CHART}-indicators`).click()
  const names = await page
    .getByRole('menuitem', { name: /^(Show|Hide) / })
    .evaluateAll((items) => items.map((item) => item.getAttribute('aria-label')))
  expect(names.length).toBeGreaterThan(10)
  expect(new Set(names).size).toBe(names.length)
  expect(names).toContain('Show 3 EMA')
})
