import { expect, test } from '@playwright/test'

// Audit A09-002/375 and /600 (temporary branch, never merged): header controls stay reachable with many workspaces.
for (const width of [375, 600, 900]) {
  test(`A09-002 header at ${width}px with 12 workspaces`, async ({ page }) => {
    await page.addInitScript(() => {
      const workspaces = Array.from({ length: 12 }, (_, i) => ({ id: `ws-${i + 1}`, name: `Workspace ${i + 1}`, activePanels: [], layout: [], gridVersion: 3 }))
      localStorage.setItem('0xdeck-workspace', JSON.stringify({ version: 2, activeWorkspaceId: 'ws-1', workspaces }))
    })
    await page.setViewportSize({ width, height: 740 })
    await page.goto('/')
    const results: Record<string, string> = {}
    for (const name of ['Add widget', 'Choose theme', 'Add workspace', 'About', 'Backup']) {
      const button = page.getByRole('button', { name, exact: true }).first()
      await button.scrollIntoViewIfNeeded()
      const inView = await button.isVisible() && (await button.evaluate((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }))
      results[name] = inView ? 'reachable' : 'NOT reachable'
    }
    const wsButtons = page.getByRole('group', { name: 'Workspaces' }).getByRole('button').filter({ hasNotText: /^$/ })
    const all = page.getByRole('group', { name: 'Workspaces' }).getByRole('button')
    const n = await all.count()
    results['workspace buttons'] = String(n)
    const last = all.nth(n - 2)
    await last.scrollIntoViewIfNeeded()
    let switched = 'no'
    if (await last.isVisible()) { await last.click(); switched = (await last.getAttribute('aria-pressed')) === 'true' ? 'yes' : 'no' }
    results['last workspace switch'] = switched
    await page.getByRole('button', { name: 'Add widget', exact: true }).click()
    const menu = page.getByRole('menu', { name: 'Add widget' })
    await expect(menu).toBeVisible()
    const items = menu.getByRole('menuitem')
    const count = await items.count()
    const lastItem = items.nth(count - 1)
    await lastItem.scrollIntoViewIfNeeded()
    results['Add widget last item'] = (await lastItem.isVisible()) ? 'reachable' : 'NOT reachable'
    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    results['page horizontal overflow'] = String(overflowX)
    console.log(`OBS A09-002 ${width}px: ${JSON.stringify(results)}`)
    expect(Object.values(results).filter((v) => v.startsWith('NOT')).length).toBe(0)
  })
}
