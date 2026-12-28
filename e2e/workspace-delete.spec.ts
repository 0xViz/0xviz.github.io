import { expect, test, type Page } from '@playwright/test'

/** Right click on a workspace icon: delete with a confirmation, and bring it back. */
async function open(page: Page, ids = ['ws-1', 'ws-2', 'ws-3']) {
  await page.addInitScript((workspaceIds) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: workspaceIds[workspaceIds.length - 1],
        workspaces: workspaceIds.map((id) => ({
          id,
          name: `Desk ${id}`,
          activePanels: [`notes-${id}`],
          layout: [{ i: `notes-${id}`, x: 0, y: 0, w: 18, h: 20 }],
          gridVersion: 3,
        })),
      }),
    )
    for (const id of workspaceIds) {
      localStorage.setItem(
        `0xdeck-notes:${id}`,
        JSON.stringify({
          files: [{ id: 'n', name: 'n.md', source: 'local' }],
          contents: { n: `# Note of ${id}` },
          activeId: 'n',
          openIds: ['n'],
        }),
      )
    }
  }, ids)
  await page.goto('/')
}

const icon = (page: Page, id: string) =>
  page.getByRole('button', { name: `Desk ${id}`, exact: true })
const note = (page: Page) => page.locator('.panel-body textarea')
const storedIds = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces.map(
      (entry: { id: string }) => entry.id,
    ),
  )

async function deleteWorkspace(page: Page, id: string) {
  await icon(page, id).click({ button: 'right' })
  await page.getByRole('menuitem', { name: `Delete Desk ${id}` }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete workspace' }).click()
}

test('deletes after a confirmation and restores everything', async ({ page }) => {
  await open(page)
  await icon(page, 'ws-3').click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Delete Desk ws-3' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(icon(page, 'ws-3')).toBeVisible()

  await deleteWorkspace(page, 'ws-3')
  await expect(icon(page, 'ws-3')).toHaveCount(0)
  await expect(icon(page, 'ws-2')).toHaveAttribute('aria-pressed', 'true')
  await expect(note(page)).toHaveValue('# Note of ws-2')

  await page.reload()
  await expect(icon(page, 'ws-3')).toHaveCount(0)
  await icon(page, 'ws-1').click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Restore Desk ws-3' }).click()
  await expect(icon(page, 'ws-3')).toHaveAttribute('aria-pressed', 'true')
  await expect(note(page)).toHaveValue('# Note of ws-3')
  expect(await storedIds(page)).toEqual(['ws-1', 'ws-2', 'ws-3'])
})

test('a deleted workspace also leaves the other tab and stays deleted', async ({
  page,
  context,
}) => {
  await open(page)
  const other = await context.newPage()
  await open(other)
  await expect(note(other)).toHaveValue('# Note of ws-3')

  await deleteWorkspace(page, 'ws-3')
  await expect(icon(other, 'ws-3')).toHaveCount(0)
  // The other tab saves its own workspace list.
  await other.getByRole('button', { name: 'Widget ekle' }).click()
  await other.getByRole('menuitem', { name: 'Market Times' }).click()
  await expect(other.locator('[data-grid-panel^="market-times-"]')).toBeVisible()
  expect(await storedIds(other)).toEqual(['ws-1', 'ws-2'])
})

test('the last workspace cannot be deleted', async ({ page }) => {
  await open(page, ['ws-1'])
  await icon(page, 'ws-1').click({ button: 'right' })
  await expect(page.getByRole('menuitem', { name: 'Delete Desk ws-1' })).toBeDisabled()
})
