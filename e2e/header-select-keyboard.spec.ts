import { expect, test } from '@playwright/test'

const PANEL = 'btc-perpetual-chart-aaa111'

test('the timeframe menu opened with a key starts at the selected timeframe', async ({ page }) => {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route((url) => url.pathname.startsWith('/api/'), (route) =>
    route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript((panel) => {
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          {
            id: 'ws-1',
            activePanels: [panel],
            layout: [{ i: panel, x: 0, y: 0, w: 24, h: 20 }],
            gridVersion: 3,
          },
        ],
      }),
    )
    if (!localStorage.getItem('0xdeck-widget-market-intervals')) {
      localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [panel]: '15m' }))
    }
  }, PANEL)
  await page.goto('/')

  const trigger = page.getByRole('button', { name: 'Interval' })
  for (const key of ['Enter', 'ArrowDown']) {
    await trigger.focus()
    await page.keyboard.press(key)
    await expect(page.getByRole('menuitemradio', { name: '15m', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
  }

  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitemradio', { name: '15m', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitemradio', { name: '30m' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(trigger).toHaveText('30m')

  // The mouse opens it without a highlighted row, as before.
  await trigger.click()
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(page.getByRole('menuitemradio', { name: '30m' })).not.toBeFocused()
})
