import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'

const A = 'stat-card-e2e001'
const B = 'stat-card-e2e002'
const panel = (page: Page, id: string) => page.locator(`[data-grid-panel="${id}"]`)

const MESSAGES = {
  binance: { e: '24hrTicker', s: 'BTCUSDT', c: '100000', P: '-2.5' },
  lighter: {
    type: 'update/market_stats',
    market_stats: { market_id: 1, last_trade_price: '200000', daily_price_change: 1.25 },
  },
  hyperliquid: {
    channel: 'activeAssetCtx',
    data: { coin: 'BTC', ctx: { markPx: '300000', prevDayPx: '300000' } },
  },
}

/** Every exchange answers from here; the specs never reach the network. */
async function mockExchanges(page: Page) {
  const sockets: Record<keyof typeof MESSAGES, WebSocketRoute[]> = {
    binance: [],
    lighter: [],
    hyperliquid: [],
  }
  const serve = (exchange: keyof typeof MESSAGES, url: RegExp) =>
    page.routeWebSocket(url, (socket) => {
      sockets[exchange].push(socket)
      const send = () => socket.send(JSON.stringify(MESSAGES[exchange]))
      if (exchange === 'binance') send()
      else socket.onMessage(send)
    })
  await serve('binance', /fstream\.binance\.com/)
  await serve('lighter', /zklighter\.elliot\.ai/)
  await serve('hyperliquid', /api\.hyperliquid\.xyz/)
  await page.route(/fapi\.binance\.com|zklighter\.elliot\.ai|api\.hyperliquid\.xyz/, (route) =>
    route.abort(),
  )
  return sockets
}

async function open(page: Page, ids: string[], w = 7, h = 8) {
  await page.addInitScript(({ panels, w, h }) => {
    if (localStorage.getItem('0xdeck-workspace')) return
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          {
            id: 'ws-1',
            activePanels: panels,
            layout: panels.map((i, index) => ({ i, x: index * 8, y: 0, w, h })),
            gridVersion: 3,
          },
        ],
      }),
    )
  }, { panels: ids, w, h })
  await page.goto('/')
}

test('each card keeps its own exchange, also after a reload', async ({ page }) => {
  await mockExchanges(page)
  await open(page, [A, B])
  await expect(panel(page, A)).toContainText('$100,000.0')
  await expect(panel(page, A).getByLabel('Down')).toBeVisible()

  await panel(page, B).getByRole('button', { name: 'Exchange' }).click()
  await page.getByRole('menuitemradio', { name: 'LT' }).click()
  await expect(panel(page, B).getByRole('button', { name: 'Exchange' })).toHaveText('LT')
  await expect(panel(page, B)).toContainText('$200,000.0')
  await expect(panel(page, B)).toContainText('1.25%')
  await expect(panel(page, B).getByLabel('Up')).toBeVisible()

  await page.reload()
  await expect(panel(page, A)).toContainText('$100,000.0')
  await expect(panel(page, B)).toContainText('$200,000.0')

  await panel(page, A).getByRole('button', { name: 'Exchange' }).click()
  await page.getByRole('menuitemradio', { name: 'HL' }).click()
  await expect(panel(page, A)).toContainText('$300,000.0')
})

test('the last hour is drawn, and hovering it shows an earlier price', async ({ page }) => {
  await mockExchanges(page)
  await page.route(/fapi\.binance\.com/, (route) => {
    const minute = Math.floor(Date.now() / 60_000) * 60_000
    const rows = Array.from({ length: 50 }, (_, i) => {
      const open = minute - (50 - i) * 60_000
      return [open, '90000', '90000', '90000', '90000', '1', open + 59_999]
    })
    return route.fulfill({ json: rows })
  })
  await open(page, [A])
  const line = panel(page, A).locator('svg path[stroke="currentColor"]')
  await expect(line).toBeVisible()
  const box = (await line.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(panel(page, A)).toContainText('$90,000.0')
  await expect(panel(page, A)).toContainText(/\d\d:\d\d/)
  await page.mouse.move(5, 500)
  await expect(panel(page, A)).toContainText('$100,000.0')
})

test('two cards share one connection, and a lost one is shown until it is back', async ({ page }) => {
  const sockets = await mockExchanges(page)
  await open(page, [A, B])
  await expect(panel(page, A).getByLabel('Live')).toBeVisible()
  await expect(panel(page, B).getByLabel('Live')).toBeVisible()
  // StrictMode mounts twice in development, so only the connection in use counts.
  const before = sockets.binance.length
  await sockets.binance.at(-1)!.close()
  await expect(panel(page, A).getByLabel('Reconnecting')).toBeVisible()
  await expect(panel(page, B).getByLabel('Reconnecting')).toBeVisible()
  await expect(panel(page, A)).toContainText('$100,000.0')
  await expect(panel(page, A).getByLabel('Live')).toBeVisible()
  await expect(panel(page, B).getByLabel('Live')).toBeVisible()
  expect(sockets.binance.length).toBe(before + 1)
})

test('the smallest card shows the whole price and change', async ({
  page,
}) => {
  await mockExchanges(page)
  await open(page, [A], 4, 4)
  await expect(panel(page, A).getByLabel('Live')).toBeVisible()
  const { height } = (await panel(page, A).boundingBox())!
  expect(height).toBeLessThan(70)
  const body = (await panel(page, A).locator('.panel-body').boundingBox())!
  for (const text of ['$100,000', '2.5%']) {
    const box = (await panel(page, A).getByText(text).boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(body.y - 1)
    expect(box.y + box.height).toBeLessThanOrEqual(body.y + body.height)
    expect(box.x + box.width).toBeLessThanOrEqual(body.x + body.width)
  }
})
