import { expect, test } from '@playwright/test'

const SIZES = [
  { i: 'countdown-15m-open01', x: 0, y: 0, w: 8, h: 23 },
  { i: 'countdown-15m-wide01', x: 9, y: 0, w: 14, h: 12 },
  { i: 'countdown-15m-tall01', x: 23, y: 0, w: 6, h: 24 },
  { i: 'countdown-15m-mini01', x: 29, y: 0, w: 4, h: 6 },
  { i: 'countdown-15m-flat01', x: 9, y: 12, w: 14, h: 6 },
]
const START = Date.UTC(2026, 11, 30, 14, 30)

test('the countdown fills its poster at every size and turns over in the last minute', async ({ page }) => {
  await page.clock.install({ time: START + 1000 })
  await page.addInitScript((layout) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', activePanels: layout.map(({ i }) => i), layout, gridVersion: 3 }],
      }),
    )
  }, SIZES)
  await page.goto('/')
  const timers = page.getByRole('timer')

  for (const [at, text] of [
    [120, '13:00'],
    [452, '7:28'],
    [858, '42'],
    [893, '7'],
  ] as const) {
    await page.clock.pauseAt(START + at * 1000 + 100)
    await expect(timers).toHaveCount(SIZES.length)
    // Measured at rest, not while the digits roll or fall.
    await expect(timers.first()).toHaveAccessibleName(`${text} left`)
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    for (const { i } of SIZES) {
      const panel = page.locator(`[data-grid-panel="${i}"]`)
      await expect(panel.getByRole('timer')).toHaveAccessibleName(`${text} left`)
      const overflow = await panel.locator('.countdown-poster').evaluate((poster) => {
        const box = poster.getBoundingClientRect()
        const rule = poster.querySelector('.countdown-poster-rule')!.getBoundingClientRect()
        const inside = [...poster.querySelectorAll('span, .countdown-poster-label')].every((node) => {
          const range = document.createRange()
          range.selectNodeContents(node)
          const { left, right, width } = range.getBoundingClientRect()
          // The colon is hidden while the minutes stand above the seconds.
          return width === 0 || (left >= box.left && right <= box.right)
        })
        const digits = poster.querySelector('.countdown-poster-digits')!.getBoundingClientRect()
        return { inside, isClear: digits.bottom <= rule.top, footInside: rule.bottom < box.bottom }
      })
      expect(overflow, `${i} at ${text}`).toEqual({ inside: true, isClear: true, footInside: true })
    }
    if (at === 452) {
      await page.clock.runFor(1_000)
      await expect(page.locator('.countdown-poster-in').first()).toHaveCSS('animation-name', 'countdown-poster-in')
    }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/at-${at}.png` })
  }

  // Frames of one change, held still: 5 falls onto the poster.
  await page.clock.runFor(1_000)
  await expect(timers.first()).toHaveAccessibleName('6 left')
  const poster = page.locator('.countdown-poster').first()
  await expect(poster).toHaveClass(/bg-poster /)
  await page.clock.runFor(1_000)
  await expect(poster).toHaveClass(/bg-poster-ink/)
  for (const time of [40, 110, 155, 215, 600]) {
    await page.evaluate((at) => {
      for (const animation of document.getAnimations()) {
        animation.pause()
        animation.currentTime = at
      }
    }, time)
    if (process.env.SHOTS) await poster.screenshot({ path: `${process.env.SHOTS}/roll-${time}.png` })
  }
  await expect(poster.locator('.countdown-poster-in')).toHaveText('5')
  await expect(poster.locator('.countdown-poster-digits')).toHaveCSS('animation-name', 'countdown-poster-slam-odd')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(poster.locator('.countdown-poster-digits')).toHaveCSS('animation-name', 'none')

  await page.clock.runFor(6_000)
  await expect(timers.first()).toHaveAccessibleName(/^(15:00|14:59) left$/)

  // The poster covers the header, which still drags the panel.
  const mini = page.locator(`[data-grid-panel="${SIZES[3].i}"]`)
  const before = (await mini.boundingBox())!
  await page.mouse.move(before.x + 40, before.y + 14)
  await page.mouse.down()
  await page.mouse.move(before.x + 40, before.y + 214, { steps: 8 })
  await page.mouse.up()
  await page.clock.runFor(1_000)
  await expect.poll(async () => (await mini.boundingBox())!.y).toBeGreaterThan(before.y + 100)
})
