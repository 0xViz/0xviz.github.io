import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

/**
 * Notes live only in this browser, so the ways to lose them are pinned here: two tabs on one
 * workspace, a delete by mistake, a full storage, an unreadable payload, and the backup file.
 * The merge rules themselves are covered by `src/lib/notesSession.test.ts`.
 */
const NOTES_KEY = '0xdeck-notes:ws-1'

const workspacePayload = JSON.stringify({
  version: 2,
  activeWorkspaceId: 'ws-1',
  workspaces: [
    {
      id: 'ws-1',
      activePanels: ['notes-e2e'],
      layout: [{ i: 'notes-e2e', x: 0, y: 0, w: 18, h: 24 }],
      gridVersion: 3,
    },
  ],
})

const twoNotes = JSON.stringify({
  files: [
    { id: 'a', name: 'a.md', source: 'local' },
    { id: 'b', name: 'b.md', source: 'local' },
  ],
  contents: { a: '# Alpha', b: '# Beta' },
  activeId: 'a',
  openIds: ['a', 'b'],
})

async function openNotes(page: Page, notes = twoNotes) {
  await page.addInitScript(
    (entries) => {
      for (const [key, value] of entries) {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
      }
    },
    [
      ['0xdeck-workspace', workspacePayload],
      [NOTES_KEY, notes],
    ],
  )
  await page.goto('/')
}

const textarea = (page: Page) => page.locator('.panel-body textarea')
async function chooseInMenu(page: Page, name: string | RegExp) {
  await page.getByRole('button', { name: 'Notes menu' }).click()
  await page.getByRole('menuitem', { name, exact: true }).click()
}
const storedNotes = (page: Page) =>
  page.evaluate((key) => localStorage.getItem(key) ?? '', NOTES_KEY)

test('two tabs on one workspace keep both edits', async ({ page, context }) => {
  await openNotes(page)
  const other = await context.newPage()
  await openNotes(other)
  await other.getByRole('tab', { name: 'Beta' }).click()
  await textarea(other).fill('# Beta\n\nfrom tab two')

  // The switch in the other tab does not move this tab to another note.
  await expect(textarea(page)).toHaveValue('# Alpha')
  await textarea(page).fill('# Alpha\n\nfrom tab one')

  await expect.poll(() => storedNotes(page)).toContain('from tab one')
  expect(await storedNotes(page)).toContain('from tab two')
  await page.getByRole('tab', { name: 'Beta' }).click()
  await expect(textarea(page)).toHaveValue(/from tab two/)
})

test('one click deletes a note and Undo brings it back', async ({ page }) => {
  await openNotes(page)
  const undo = page.getByRole('button', { name: 'Undo' })
  await chooseInMenu(page, 'Delete Alpha')
  await expect(textarea(page)).toHaveValue('# Beta')
  await expect(page.getByText('deleted.')).toContainText('“Alpha” deleted.')
  expect(await storedNotes(page)).not.toContain('# Alpha')

  // The menu stays open. The last note goes too and leaves an empty one.
  await page.getByRole('menuitem', { name: 'Delete Beta' }).click()
  await expect(textarea(page)).toHaveValue(/^# untitled-1/)
  expect(await storedNotes(page)).not.toContain('# Beta')

  await page.keyboard.press('Escape')
  await undo.click()
  await expect(textarea(page)).toHaveValue('# Beta')
  await undo.click()
  await expect(textarea(page)).toHaveValue('# Alpha')
  await expect(undo).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Alpha' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Beta' })).toBeVisible()
})

test('a bundled note can be deleted and stays deleted', async ({ page }) => {
  const bundled = JSON.parse(twoNotes)
  bundled.files[0].source = 'bundled'
  await openNotes(page, JSON.stringify(bundled))
  await chooseInMenu(page, 'Delete Alpha')
  await page.keyboard.press('Escape')
  await expect(textarea(page)).toHaveValue('# Beta')
  await page.reload()
  await expect(textarea(page)).toHaveValue('# Beta')
  await expect(page.getByRole('tab', { name: 'Alpha' })).toHaveCount(0)
})

test('a full storage is reported and the text is saved once there is room', async ({ page }) => {
  await openNotes(page)
  await expect(textarea(page)).toHaveValue('# Alpha')
  // Fill the real quota down to the last character.
  await page.evaluate(() => {
    let filler = ''
    for (let size = 4 * 1024 * 1024; size >= 1; size = Math.floor(size / 2)) {
      try {
        localStorage.setItem('filler', filler + 'x'.repeat(size))
        filler += 'x'.repeat(size)
      } catch {
        // Try a smaller step.
      }
    }
  })
  await textarea(page).fill(`# Alpha\n\n${'long text '.repeat(50)}`)
  await expect(page.getByRole('alert')).toContainText('Not saved')
  expect(await storedNotes(page)).not.toContain('long text')

  await page.evaluate(() => localStorage.removeItem('filler'))
  await textarea(page).press('End')
  await textarea(page).pressSequentially('!')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(await storedNotes(page)).toContain('long text')
})

test('unreadable notes are kept as a copy', async ({ page }) => {
  await openNotes(page, '{"files":[{"id":"a"')
  await expect(page.getByText('Earlier notes could not be read')).toBeVisible()
  await page.reload()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download copy' }).click()
  expect(await readFile(await (await download).path(), 'utf8')).toBe('{"files":[{"id":"a"')
  await page.getByRole('button', { name: 'Delete copy' }).click()
  await expect(page.getByText('Earlier notes could not be read')).toHaveCount(0)
})

test('a backup brings deleted notes back', async ({ page }) => {
  await openNotes(page)
  const download = page.waitForEvent('download')
  await chooseInMenu(page, /Download/)
  const backup = await (await download).path()

  await chooseInMenu(page, 'Delete Alpha')
  await page.keyboard.press('Escape')
  await page.getByLabel('Notes backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: await readFile(backup),
  })
  await expect(page.getByText('1 note added.')).toBeVisible()
  await expect(textarea(page)).toHaveValue('# Alpha')
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Alpha' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Beta' })).toBeVisible()
})

test('the note controls share the panel header', async ({ page }) => {
  await openNotes(page)
  const header = page.locator('.panel-drag-handle')
  await header.getByRole('button', { name: 'New note' }).click()
  await expect(header.getByRole('tab')).toHaveCount(3)
  await expect(textarea(page)).toHaveValue(/^# untitled-1/)

  await header.getByRole('button', { name: 'Preview' }).click()
  await expect(page.locator('.panel-body h1')).toHaveText('untitled-1')
  await header.getByRole('button', { name: 'Edit' }).click()

  await header.getByRole('button', { name: 'Close untitled-1' }).click()
  await expect(header.getByRole('tab')).toHaveCount(2)
  await chooseInMenu(page, 'untitled-1')
  await expect(textarea(page)).toHaveValue(/^# untitled-1/)

  // However many tabs are open, the free strip beside them still drags the panel.
  for (let index = 0; index < 12; index += 1) {
    await header.getByRole('button', { name: 'New note' }).click()
  }
  // The new note's tab is scrolled into the strip, also once its title grows.
  await textarea(page).fill('# A longer title')
  await expect(header.getByRole('tab', { selected: true })).toContainText('A longer title')
  const strip = (await header.getByRole('tablist').boundingBox())!
  const active = (await header.getByRole('tab', { selected: true }).boundingBox())!
  expect(active.x).toBeGreaterThanOrEqual(strip.x - 1)
  expect(active.x + active.width).toBeLessThanOrEqual(strip.x + strip.width + 1)
  const panel = page.locator('[data-grid-panel]')
  const before = (await panel.boundingBox())!
  const headerBox = (await header.boundingBox())!
  const plus = (await header.getByRole('button', { name: 'New note' }).boundingBox())!
  const start = { x: plus.x + plus.width + 12, y: headerBox.y + headerBox.height - 8 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 100, start.y + 60, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => (await panel.boundingBox())!.x).toBeGreaterThan(before.x + 40)
})

test('a panel narrowed as far as it goes keeps its controls and its width', async ({ page }) => {
  await openNotes(page)
  const panel = page.locator('[data-grid-panel]')
  const storedWidth = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem('0xdeck-workspace')!).workspaces[0].layout[0].w,
    )
  const box = (await panel.boundingBox())!
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 10 })
  await page.mouse.up()
  await expect.poll(storedWidth).toBe(5)

  await page.reload()
  await expect(textarea(page)).toHaveValue('# Alpha')
  expect(await storedWidth()).toBe(5)
  const narrow = (await panel.boundingBox())!
  expect(narrow.width).toBeLessThan(200)
  const header = page.locator('.panel-drag-handle')
  for (const name of ['New note', 'Preview', 'Notes menu']) {
    const control = (await header.getByRole('button', { name }).boundingBox())!
    expect(control.x + control.width).toBeLessThanOrEqual(narrow.x + narrow.width)
  }
  await chooseInMenu(page, 'Beta')
  await expect(textarea(page)).toHaveValue('# Beta')
})
