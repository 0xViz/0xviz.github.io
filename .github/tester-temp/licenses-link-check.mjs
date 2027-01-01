// Temporary Tester check: open About -> Licenses in a production preview and read the file.
import { chromium } from '@playwright/test'
const base = process.argv[2]
const markers = process.argv.slice(3)
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
await page.goto(base)
await page.getByRole('button', { name: 'About' }).click()
const link = page.getByRole('menuitem', { name: 'Licenses', exact: true })
console.log('Licenses href:', await link.getAttribute('href'), 'target:', await link.getAttribute('target'))
const [popup] = await Promise.all([context.waitForEvent('page'), link.click()])
const resp = await popup.waitForEvent('load').then(() => null).catch(() => null)
await popup.waitForLoadState()
const url = popup.url()
const r = await context.request.get(url)
console.log('Opened URL path:', new URL(url).pathname, 'status:', r.status(), 'content-type:', r.headers()['content-type'])
const text = (await popup.locator('body').innerText())
console.log('Characters shown in the opened tab:', text.length)
let missing = 0
for (const m of markers) {
  const i = text.indexOf(m)
  console.log((i >= 0 ? 'FOUND   ' : 'MISSING ') + JSON.stringify(m))
  if (i < 0) missing++
}
await browser.close()
if (r.status() !== 200 || missing) { console.log('RESULT: FAIL'); process.exit(1) }
console.log('RESULT: PASS')
