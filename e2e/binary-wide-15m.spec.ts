import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'

const WIDE = 'binary-wide-15m-e2e001'
const ZOOM = 'binary-zoom-15m-e2e001'
const ROUND_MS = 15 * 60_000
/** Longer than any of these tests takes. */
const ROUND_LEFT_MS = 20_000

// The prices of these tests belong to one round: a new one would open at the price just sent.
test.beforeEach(async ({ page }, testInfo) => {
  const left = ROUND_MS - (Date.now() % ROUND_MS)
  if (left > ROUND_LEFT_MS) return
  testInfo.setTimeout(testInfo.timeout + left + 500)
  await page.waitForTimeout(left + 500)
})

test('shows the price against the opening price, and reconnects', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const sockets = await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  await expect(panel).toContainText('$50,042.0')
  await expect(panel).toContainText('+$42.0')
  await expect(panel).toContainText(/\d{1,2}:\d\d/)
  await expect(panel.locator('[data-pane="candle"] canvas').first()).toBeVisible()

  sockets.at(-1)!.send(trade('49990'))
  await expect(panel).toContainText('−$10.0')

  await sockets.at(-1)!.close()
  await expect(panel.getByLabel('Reconnecting')).toBeVisible()
  await expect(panel.getByLabel('Live')).toBeVisible()
  expect(errors).toEqual([])
})

test('the widget has the header of the Perp Chart and keeps its time window', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  const header = panel.locator('.panel-drag-handle')
  await expect(panel).toContainText('+$42.0')
  await expect(panel.getByTitle('Opening price of this round', { exact: true })).toContainText('50,000.0')
  await expect(header.getByLabel('Interval')).toHaveText('15m')
  await expect(header.getByLabel('Chart settings')).toBeVisible()
  await expect(panel.getByRole('radio')).toHaveCount(0)
  await header.getByLabel('Interval').click()
  await expect(page.getByRole('menuitemradio')).toHaveText(['1m', '5m', '15m'])
  await page.getByRole('menuitemradio', { name: '1m', exact: true }).click()
  await page.reload()
  await expect(header.getByLabel('Interval')).toHaveText('1m')
  await header.getByLabel('Chart settings').click()
  await expect(page.getByRole('menuitem')).toHaveText(['Clone chart'])
})

test('Binary Zoom has one time window, with the whole round in view', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await mockPolymarket(page)
  await open(page, [ZOOM])
  const panel = page.locator(`[data-grid-panel="${ZOOM}"]`)
  const header = panel.locator('.panel-drag-handle')
  await expect(panel).toContainText('+$42.0')
  await expect(panel).toContainText('RSI 7')
  await expect(header.getByLabel('Interval')).toHaveCount(0)
  await expect(header.getByLabel('Exchange')).toHaveText('BN')
  // The header has the change in this round, but no name, price or countdown.
  await expect(header).not.toContainText('Binary Zoom')
  await expect(header).toContainText('+$42.0')
  await expect(header.getByTitle('Time left in this round')).toHaveCount(0)
  await expect(panel).not.toContainText('$50,042.0')
  // The band at the bottom is as long as the rest of the round.
  const band = panel.getByRole('progressbar', { name: 'Time passed in this round' })
  await expect(band).toBeVisible()
  const passed = Number(await band.getAttribute('aria-valuenow'))
  expect(Math.abs(passed - (Date.now() % ROUND_MS) / 1000)).toBeLessThan(5)
  // Read at one moment: the panel may still slide to its size.
  const wrong = await band.evaluate((element) => {
    const filled = element.firstElementChild!.getBoundingClientRect().width / element.clientWidth
    return Math.abs(filled - (1 - Number(element.ariaValueNow) / 900))
  })
  expect(wrong).toBeLessThan(0.005)
  // The seconds that are left count down.
  const seconds = panel.locator('[data-round-left]')
  await expect(seconds).toHaveText(/^\d{1,3}s$/)
  const before = parseInt((await seconds.textContent())!)
  expect(Math.abs(before - (900 - passed))).toBeLessThan(5)
  await expect(seconds).not.toHaveText(`${before}s`)
  await expect(panel.locator('[data-yes-price]')).toHaveText('Yes62¢')
  const line = panel.locator('[data-pointer-line]')
  await expect(line).toBeVisible()
  const chart = (await panel.locator('[data-pane="candle"]').boundingBox())!
  // It starts at the line at the live price.
  const apart = await panel.evaluate((element) => {
    const leftOf = (selector: string) => element.querySelector(selector)!.getBoundingClientRect().left
    return Math.abs(leftOf('[role="progressbar"]') - leftOf('[data-pointer-line]'))
  })
  expect(apart).toBeLessThan(3)
  // The live price stands at the axis only; the past has its own here.
  const readout = panel.locator('[data-line-readout]')
  await expect(readout).toHaveText(/^\d\d:\d\d$/)
  await page.mouse.move(chart.x + chart.width * 0.45, chart.y + chart.height / 2)
  await expect(readout).toHaveText(/^50,0\d\d(\.\d)?\s+·\s+\d\d:\d\d$/)
  await page.mouse.move(0, 0)
  await expect(readout).toHaveText(/^\d\d:\d\d$/)
  const part = ((await line.boundingBox())!.x - chart.x) / (chart.width - 66)
  // 16 minutes back and 8 ahead, or 12 and 12, after 15 % of the width.
  const expected = chart.width >= 446 ? 0.717 : 0.575
  expect(Math.abs(part - expected)).toBeLessThan(0.04)
  // The profile goes on beside the strips, down to the band.
  const profile = (await panel.locator('[data-volume-profile]').boundingBox())!
  expect(profile.height).toBeGreaterThan(chart.height + 50)
  expect(profile.y + profile.height).toBeLessThanOrEqual((await band.boundingBox())!.y)
  await header.getByLabel('Chart settings').click()
  await expect(page.getByRole('menuitem')).toHaveText(['Clone chart'])
})

test('Binary Zoom waits for the opening price and says when its levels are not up to date', async ({ page }) => {
  const sockets = await mockBinance(page)
  await mockLiquidations(page)
  await mockPolymarket(page)
  let answer = () => {}
  const isAllowed = new Promise<void>((resolve) => (answer = resolve))
  await page.route(/fapi\.binance\.com/, async (route) => {
    await isAllowed
    await route.fallback()
  })
  await open(page, [ZOOM])
  const panel = page.locator(`[data-grid-panel="${ZOOM}"]`)
  // The chart needs a second price, at least a second after the first.
  await expect(async () => {
    sockets[0].send(trade('50043'))
    await expect(panel).toContainText('Liq levels · connecting', { timeout: 1500 })
  }).toPass()
  await expect(panel.locator('[data-band][data-stale="true"]')).toHaveCount(3)
  // Neither an opening price nor a profile from the first trades alone.
  await expect(panel.getByTitle('Distance from the opening price')).toHaveCount(0)
  await expect(panel.locator('[data-poc]')).toHaveCount(0)
  answer()
  await expect(panel.getByTitle('Distance from the opening price')).toBeVisible()
  const opening = panel.getByTitle('Opening price of this round', { exact: true })
  await expect(opening).toContainText('50,000.0')
  await expect(opening).toBeVisible()
  await expect(panel.locator('[data-poc]')).toBeVisible()
})

test('Binary Zoom has a lane for profits, liquidations and stops, and can hide them', async ({ page }) => {
  const sockets = await mockBinance(page)
  await mockLiquidations(page)
  await mockPolymarket(page)
  await open(page, [ZOOM])
  const panel = page.locator(`[data-grid-panel="${ZOOM}"]`)
  const lanes = panel.locator('[data-band]')
  // The chart needs a second price, at least a second after the first.
  await expect(async () => {
    sockets[0].send(trade('50043'))
    await expect(lanes).toHaveText(['TP', 'LIQ', 'SL'], { timeout: 1500 })
  }).toPass()
  // Nothing has been received for them.
  await expect(panel.locator('[data-band][data-stale="true"]')).toHaveCount(3)
  await expect(panel.locator('canvas[data-level-lanes]')).toBeVisible()
  await panel.getByRole('button', { name: 'Indicators' }).click()
  await page.getByRole('menu').getByLabel(/^Hide Liquidation Levels/).click()
  await expect(lanes).toHaveCount(0)
})

test('a wide Binary Zoom also has the order book, moved to the price of the chart', async ({ page }) => {
  const sockets = await mockBinance(page)
  await mockLiquidations(page)
  await mockPolymarket(page)
  // The spot price is $20 above the one of the chart, and so are its walls.
  await page.route(/data-api\.binance\.vision/, (route) =>
    route.fulfill({
      json: {
        lastUpdateId: 10,
        bids: [['50062', '0.1'], ['50055', '10'], ['49000', '0.1']],
        asks: [['50064', '0.1'], ['50075', '20'], ['51000', '0.1']],
      },
    }),
  )
  const books: WebSocketRoute[] = []
  await page.routeWebSocket(/data-stream\.binance\.vision/, (socket) => {
    books.push(socket)
    // One every second, like the exchange.
    const send = () => socket.send(JSON.stringify({ e: 'depthUpdate', s: 'BTCUSDT', U: 9, u: 11, b: [], a: [] }))
    send()
    const timer = setInterval(send, 1000)
    socket.onClose(() => clearInterval(timer))
  })
  await open(page, [ZOOM], 24)
  const panel = page.locator(`[data-grid-panel="${ZOOM}"]`)
  const book = panel.locator('[data-band="BOOK"]')
  await expect(async () => {
    sockets[0].send(trade('50043'))
    await expect(panel.locator('[data-band]')).toHaveCount(4, { timeout: 1500 })
  }).toPass()
  await expect(book).toHaveAttribute('data-stale', 'false')
  await expect(book).toHaveText(/^BOOK50,05\d\+0\.0\d%\$1\.0M50,03\d−0\.0\d%\$50\dK$/)
  await books[0].close()
  await expect(book).toHaveAttribute('data-stale', 'true')
  await expect(book).toHaveAttribute('data-stale', 'false')
  expect(books).toHaveLength(2)
})

test('the volume profile of Binary Zoom keeps its number of candles, and can be hidden', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await mockPolymarket(page)
  await open(page, [ZOOM])
  const panel = page.locator(`[data-grid-panel="${ZOOM}"]`)
  const menu = page.getByRole('menu')
  // As many candles stand on the chart.
  const candles = panel.locator('[data-candles]')
  await expect(candles).toHaveAttribute('data-candles', '16')
  await expect(panel.getByLabel('Volume profile of the last 16 15-minute candles')).toBeVisible()
  await expect(panel.locator('[data-poc]')).toContainText('$50,000')
  await panel.getByLabel('Indicators', { exact: true }).click()
  await menu.getByLabel('Volume Profile settings').click()
  await page.getByLabel('Number of 15m candles').fill('4')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(panel.getByLabel('Volume profile of the last 4 15-minute candles')).toBeVisible()
  await expect(candles).toHaveAttribute('data-candles', '4')
  await page.reload()
  await expect(panel.getByLabel('Volume profile of the last 4 15-minute candles')).toBeVisible()
  await expect(candles).toHaveAttribute('data-candles', '4')
  await panel.getByLabel('Indicators', { exact: true }).click()
  await menu.getByLabel('Hide Volume Profile').click()
  await page.keyboard.press('Escape')
  await expect(panel.locator('[data-volume-profile]')).toHaveCount(0)
  await page.reload()
  await expect(panel).toContainText('RSI 7')
  await expect(panel.locator('[data-volume-profile]')).toHaveCount(0)
  await expect(candles).toHaveAttribute('data-candles', '4')
})

test('the widget switches every indicator on and off, and keeps that', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  await expect(panel).toContainText('RSI 7')
  await expect(panel).toContainText(/VWAP 60m [+−]0\.\d\d%/)
  await expect(panel).toContainText(/Agg liq ≥ \$10K · Round/)
  await expect(panel.getByTitle('Distance from the opening price')).toBeVisible()
  await expect(panel).toContainText('Liquidation Levels · connecting')
  await expect(panel.locator('[data-yes-price]')).toHaveCount(0)
  await panel.getByLabel('Indicators', { exact: true }).click()
  const menu = page.getByRole('menu')
  // Only the groups it has an indicator for, and no overlay to add.
  await expect(menu.getByRole('group')).toHaveCount(3)
  await expect(menu.getByLabel('Add Rolling VWAP')).toHaveCount(0)
  await expect(menu.getByLabel(/^Hide/)).toHaveCount(5)
  for (let left = 5; left > 0; left -= 1) await menu.getByLabel(/^Hide/).first().click()
  await page.keyboard.press('Escape')
  await expect(panel.locator('[data-pane]')).toHaveCount(1)
  await expect(panel).not.toContainText('Liquidation Levels')
  await page.reload()
  await expect(panel).toContainText('+$42.0')
  await expect(panel.locator('[data-pane]')).toHaveCount(1)
})

test('settings of the indicators change the chart and survive a reload', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  await expect(panel).toContainText('RSI 7')

  await panel.locator('[data-pane="rsi"]').dblclick({ position: { x: 100, y: 25 } })
  await page.getByLabel('Period').fill('14')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(panel).toContainText('RSI 14')

  await panel.locator('[data-pane="aggregated-liquidations"]').dblclick({ position: { x: 100, y: 25 } })
  await page.getByLabel('Highlight threshold (USD)').fill('40000')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(panel).toContainText('Agg liq ≥ $40K')

  await panel.locator('[data-pane="rolling-vwap-distance"]').dblclick({ position: { x: 100, y: 25 } })
  await page.getByLabel(/^Upper level/).fill('0.5')
  await page.getByRole('button', { name: 'Cancel' }).click()

  await panel.getByLabel('Indicators', { exact: true }).click()
  await page.getByRole('menu').getByLabel(/^Liquidation Event Marks.* settings$/).click()
  await expect(page.getByLabel('Minimum notional (USD)')).toHaveValue('10000')
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.reload()
  await expect(panel).toContainText('RSI 14')
  await expect(panel).toContainText('Agg liq ≥ $40K')
})

test('the price can come from Hyperliquid, and the widget keeps that', async ({ page }) => {
  await mockBinance(page)
  const hyperliquid = await mockHyperliquid(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  const header = panel.locator('.panel-drag-handle')
  await expect(panel).toContainText('$50,042.0')
  expect(hyperliquid).toHaveLength(0)
  await expect(header.getByLabel('Exchange')).toHaveText('BN')
  await header.getByLabel('Exchange').click()
  await page.getByRole('menuitemradio', { name: 'HL', exact: true }).click()
  await expect(panel).toContainText('$49,020.0')
  await expect(panel).toContainText('+$20.0')
  await expect(panel.getByTitle('Opening price of this round', { exact: true })).toContainText('49,000.0')
  await expect(panel).toContainText('RSI 7')
  // Several trades in one message: the last one is the price.
  hyperliquid.at(-1)!.send(hyperliquidTrades(['49010', '48995']))
  await expect(panel).toContainText('−$5.0')

  // Another setting leaves the exchange as it is.
  await header.getByLabel('Interval').click()
  await page.getByRole('menuitemradio', { name: '5m', exact: true }).click()
  await page.reload()
  await expect(header.getByLabel('Exchange')).toHaveText('HL')
  await expect(header.getByLabel('Interval')).toHaveText('5m')
  await expect(panel).toContainText('$49,020.0')
  await header.getByLabel('Chart settings').click()
  await expect(page.getByRole('menuitem')).toHaveText(['Clone chart'])
})

test('a reload keeps the prices Hyperliquid has sent', async ({ page }) => {
  await mockBinance(page)
  const hyperliquid = await mockHyperliquid(page)
  await mockLiquidations(page)
  await page.addInitScript((id) => {
    localStorage.setItem('0xdeck-widget-binary-wide-settings', JSON.stringify({ [id]: { exchange: 'hyperliquid' } }))
  }, WIDE)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  await expect(panel).toContainText('$49,020.0')
  await page.waitForTimeout(1100)
  hyperliquid.at(-1)!.send(hyperliquidTrades(['49033']))
  await expect(panel).toContainText('$49,033.0')
  await page.reload()
  await expect(panel).toContainText('$49,020.0')
  await page.reload()
  await expect(panel).toContainText('$49,020.0')
  // Still there after the second visit has saved its own prices.
  const saved = await page.evaluate(() => localStorage.getItem('0xdeck-hyperliquid-round-points'))
  const prices = (JSON.parse(saved!) as [number, number][]).map(([, price]) => price)
  expect(prices).toContain(49033)
  // The first price of every visit's opening message.
  expect(prices.filter((price) => price === 49015).length).toBeGreaterThan(1)
})

test('a reload reads only the Binance trades that are missing', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  const pages: number[] = []
  // Ten trades per second, so a whole first visit needs 15 pages.
  const id = (time: number) => Math.floor(time / 100)
  await page.route(/fapi\.binance\.com.*aggTrades/, (route) => {
    const now = Date.now()
    const from = Number(new URL(route.request().url()).searchParams.get('fromId') ?? id(now) - 999)
    pages.push(from)
    const rows = Array.from({ length: 1000 }, (_, index) => ({ a: from + index, p: '50001', T: (from + index) * 100 }))
    return route.fulfill({ json: rows.filter(({ T }) => T <= now) })
  })
  await open(page)
  await expect(page.locator(`[data-grid-panel="${WIDE}"]`)).toContainText('+$42.0')
  await expect.poll(() => pages.length).toBeGreaterThan(12)
  await page.waitForTimeout(1000)
  const first = pages.length
  await page.reload()
  await expect(page.locator(`[data-grid-panel="${WIDE}"]`)).toContainText('+$42.0')
  await expect.poll(() => pages.length).toBeGreaterThan(first)
  await page.waitForTimeout(1500)
  expect(pages.length - first).toBeLessThanOrEqual(2)
})

test('nothing is sent to Binance while it refuses, also after a reload', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  let requests = 0
  const until = Date.now() + 120_000
  await page.route(/fapi\.binance\.com/, (route) => {
    requests += 1
    return route.fulfill({ status: 418, json: { code: -1003, msg: `IP(1.2.3.4) banned until ${until}.` } })
  })
  await open(page)
  await expect.poll(() => requests).toBeGreaterThan(0)
  await page.waitForTimeout(500)
  const first = requests
  // Longer than the widget waits before it asks for a missing opening price again.
  await page.waitForTimeout(6000)
  await page.reload()
  await page.waitForTimeout(2000)
  expect(requests).toBe(first)
})

test('the exchange can be changed while the other one cannot be reached', async ({ page }) => {
  await mockBinance(page)
  await page.routeWebSocket(/fstream\.binance\.com/, (socket) => socket.close())
  await mockHyperliquid(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  await expect(panel).toContainText('Binance cannot be reached')
  await panel.getByLabel('Exchange').click()
  await page.getByRole('menuitemradio', { name: 'HL', exact: true }).click()
  await expect(panel).toContainText('$49,020.0')
})

test('a strip border can be dragged, and keeps its place', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const strip = page.locator(`[data-grid-panel="${WIDE}"] [data-pane="rsi"]`)
  await expect(strip).toContainText('RSI 7')
  const before = (await strip.boundingBox())!
  const border = (await strip.getByRole('separator').boundingBox())!
  await page.mouse.move(border.x + 80, border.y + 3)
  await page.mouse.down()
  await page.mouse.move(border.x + 80, border.y - 37, { steps: 4 })
  await page.mouse.up()
  const after = (await strip.boundingBox())!
  expect(after.height - before.height).toBeGreaterThan(35)
  expect(after.height - before.height).toBeLessThan(45)
  await page.reload()
  await expect(strip).toContainText('RSI 7')
  expect(Math.abs((await strip.boundingBox())!.height - after.height)).toBeLessThan(2)
})

test('the line follows the live price, and the pointer over the past', async ({ page }) => {
  await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  const line = panel.locator('[data-pointer-line]')
  await expect(panel).toContainText('RSI 7')
  const readout = panel.locator('[data-line-readout]')
  await expect(line).toBeVisible()
  await expect(readout).toContainText(/50,042.*\d\d:\d\d/)
  const chart = (await panel.locator('[data-pane="candle"]').boundingBox())!
  const last = (await panel.locator('[data-pane="aggregated-liquidations"]').boundingBox())!
  const live = (await line.boundingBox())!
  expect(live.x).toBeGreaterThan(chart.x + 100)
  for (const y of [chart.y + 60, last.y + 20]) {
    await page.mouse.move(chart.x + 90, y, { steps: 3 })
    await expect.poll(async () => Math.abs((await line.boundingBox())!.x - chart.x - 90)).toBeLessThan(2)
    const box = (await line.boundingBox())!
    expect(box.y).toBeLessThanOrEqual(chart.y + 1)
    expect(box.y + box.height).toBeGreaterThanOrEqual(last.y + last.height - 1)
  }
  await page.mouse.move(chart.x + 90, chart.y - 60)
  await expect.poll(async () => Math.abs((await line.boundingBox())!.x - live.x)).toBeLessThan(3)
})

test('the first trade of a new round becomes the reference', async ({ page }) => {
  const sockets = await mockBinance(page)
  await mockLiquidations(page)
  await open(page)
  const panel = page.locator(`[data-grid-panel="${WIDE}"]`)
  await expect(panel).toContainText('+$42.0')
  const nextRound = (Math.floor(Date.now() / ROUND_MS) + 1) * ROUND_MS
  sockets.at(-1)!.send(trade('50040', nextRound - 100))
  await expect(panel).toContainText('+$40.0')
  sockets.at(-1)!.send(trade('50050', nextRound))
  sockets.at(-1)!.send(trade('50055', nextRound + 100))
  await expect(panel.getByTitle('Opening price of this round', { exact: true })).toContainText('50,050.0')
  await expect(panel).toContainText('+$5.0')
})

for (const id of [WIDE, ZOOM]) {
  test(`${id.slice(0, 11)} without a backend shows liquidations from the connection on and says so`, async ({ page }) => {
    const asked: string[] = []
    page.on('request', (request) => asked.push(request.url()))
    await page.route('**/src/api/marketDataSource.ts*', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: "export const MARKET_DATA_SOURCE = 'direct'",
      }),
    )
    await mockBinance(page)
    await mockPolymarket(page)
    const sockets: WebSocketRoute[] = []
    await page.routeWebSocket(/fstream\.binance\.com\/.*forceOrder/, (socket) => {
      sockets.push(socket)
    })
    await open(page, [id])
    const panel = page.locator(`[data-grid-panel="${id}"]`)
    await expect(panel.getByTestId('liquidation-coverage')).toHaveText(
      /^Binance liquidations shown from \d\d:\d\d:\d\d$/,
    )
    const time = Date.now()
    sockets[0].send(
      JSON.stringify({
        e: 'forceOrder', E: time, o: { s: 'BTCUSDT', S: 'SELL', ap: '50000', z: '4', T: time },
      }),
    )
    await expect(panel.locator('[data-pane="aggregated-liquidations"]')).toContainText('Long $200')
    if (process.env.OXDECK_E2E_SCREENSHOT_DIR) {
      await panel.screenshot({ path: `${process.env.OXDECK_E2E_SCREENSHOT_DIR}/${id}.png` })
    }
    expect(sockets).toHaveLength(1)
    expect(asked.filter((url) => /liquidations\/(history|buckets)|sslip/.test(url))).toEqual([])
  })

  test(`${id.slice(0, 11)} tells an unreachable Binance from no liquidations, also when narrow`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.route('**/src/api/marketDataSource.ts*', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: "export const MARKET_DATA_SOURCE = 'direct'",
      }),
    )
    await mockBinance(page)
    await mockPolymarket(page)
    await page.routeWebSocket(/fstream\.binance\.com\/.*forceOrder/, (socket) => void socket.close())
    await open(page, [id])
    const panel = page.locator(`[data-grid-panel="${id}"]`)
    const note = panel.getByTestId('liquidation-coverage')
    await expect(note).toHaveText('Binance liquidations: not connected yet, none received')
    await expect(panel.locator('[data-pane="aggregated-liquidations"]')).toContainText('Long – · Short –')
    // The levels stay connecting here, which is their longest text.
    const levels = panel.getByTitle('Liquidation Levels · Hyperliquid data', { exact: true })
    if (id === WIDE) await expect(levels).toBeVisible()
    if (process.env.OXDECK_E2E_SCREENSHOT_DIR) {
      await page.waitForTimeout(2_000)
      await panel.screenshot({ path: `${process.env.OXDECK_E2E_SCREENSHOT_DIR}/${id}-narrow.png` })
    }
    if ((await levels.count()) === 0) return
    const [above, below] = [(await note.boundingBox())!, (await levels.first().boundingBox())!]
    expect(above.y + above.height).toBeLessThanOrEqual(below.y + 0.5)
  })
}

const trade = (p: string, T = Date.now()) => JSON.stringify({ e: 'aggTrade', s: 'BTCUSDT', p, T })

/** One long liquidation of $50K, a minute ago. */
/** One market of Polymarket, with Up between 61 and 63¢. */
async function mockPolymarket(page: Page) {
  await page.route(/gamma-api\.polymarket\.com/, (route) =>
    route.fulfill({
      json: [{ outcomes: '["Up","Down"]', clobTokenIds: '["7","8"]', question: 'BTC Up or Down' }],
    }),
  )
  await page.routeWebSocket(/ws-subscriptions-clob\.polymarket\.com/, (socket) => {
    socket.onMessage((message) => {
      if (message === 'PING') return socket.send('PONG')
      const [token] = JSON.parse(String(message)).assets_ids
      socket.send(
        JSON.stringify({ event_type: 'best_bid_ask', asset_id: token, best_bid: '0.61', best_ask: '0.63' }),
      )
    })
  })
}

async function mockLiquidations(page: Page) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(/liquidations\/history/, (route) => {
    const time = Date.now() - 60_000
    return route.fulfill({
      json: {
        exchange: 'binance', symbol: 'BTCUSDT', has_more: false, next_before: null, next_before_id: null,
        events: [{ exchange: 'binance', symbol: 'BTCUSDT', side: 'long', price: 50010, quantity: 1, notional: 50010, time, trade_time: time, id: 'a' }],
      },
    })
  })
}

/** The spec never reaches the network. */
async function mockBinance(page: Page) {
  const sockets: WebSocketRoute[] = []
  await page.routeWebSocket(/fstream\.binance\.com/, (socket) => {
    sockets.push(socket)
    socket.send(trade('50042'))
  })
  await page.routeWebSocket(/marketlens\.app/, () => {})
  await page.routeWebSocket(/data-stream\.binance\.vision/, () => {})
  await page.route(/fapi\.binance\.com/, (route) => {
    const now = Date.now()
    if (route.request().url().includes('aggTrades')) {
      return route.fulfill({ json: [{ a: 0, p: '50001', T: now - 60_000 }] })
    }
    const start = Math.floor(now / ROUND_MS) * ROUND_MS
    const rows = []
    for (let at = start - 240 * 60_000; at <= now; at += 60_000) {
      rows.push([at, '50000', '50000', '50000', '50000', '1', at + 59_999])
    }
    return route.fulfill({ json: rows })
  })
  return sockets
}

const hyperliquidTrades = (prices: string[]) =>
  JSON.stringify({
    channel: 'trades',
    data: prices.map((px, index) => ({ coin: 'BTC', px, sz: '1', time: Date.now() + index })),
  })

async function mockHyperliquid(page: Page) {
  const sockets: WebSocketRoute[] = []
  await page.routeWebSocket(/api\.hyperliquid\.xyz/, (socket) => {
    socket.onMessage((message) => {
      if (!String(message).includes('"trades"')) return
      sockets.push(socket)
      socket.send(hyperliquidTrades(['49015', '49020']))
    })
  })
  await page.route(/api\.hyperliquid\.xyz\/info/, (route) => {
    const now = Date.now()
    const start = Math.floor(now / ROUND_MS) * ROUND_MS
    const rows = []
    for (let t = start - 80 * 60_000; t <= now; t += 60_000) {
      rows.push({ s: 'BTC', i: '1m', t, T: t + 59_999, o: '49000', h: '49000', l: '49000', c: '49000', v: '1' })
    }
    return route.fulfill({ json: rows })
  })
  return sockets
}

async function open(page: Page, ids = [WIDE], w = 12) {
  await page.addInitScript(({ ids, w }) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          { id: 'ws-1', activePanels: ids, layout: ids.map((i, index) => ({ i, x: index * 12, y: 0, w, h: 34 })), gridVersion: 3 },
        ],
      }),
    )
  }, { ids, w })
  await page.goto('/')
}
