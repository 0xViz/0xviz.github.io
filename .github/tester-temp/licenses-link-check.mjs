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
const raw = await r.text()
const line = text.split('\n').find(l => l.includes('2025 TradingView')) ?? '(no line with "2025 TradingView")'
console.log('Line shown in the tab:', JSON.stringify(line))
const rawLine = raw.split('\n').find(l => l.includes('2025 TradingView')) ?? '(none)'
console.log('Same line in the served bytes (UTF-8):', JSON.stringify(rawLine))
console.log('Document characterSet in the tab:', await popup.evaluate(() => document.characterSet))
let missing = 0
for (const m of markers) {
  const i = text.indexOf(m)
  const j = raw.indexOf(m)
  console.log((i >= 0 ? 'FOUND   ' : 'MISSING ') + JSON.stringify(m) + (j >= 0 ? '  (present in served bytes)' : '  (absent in served bytes)'))
  if (i < 0) missing++
}
await browser.close()
if (r.status() !== 200 || missing) { console.log('RESULT: FAIL'); process.exit(1) }
console.log('RESULT: PASS')
