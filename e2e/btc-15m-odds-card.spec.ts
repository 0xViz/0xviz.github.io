import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'

const ID = 'polymarket-odds-card-e2e001'
const ROUND = 900

test('follows the open market and moves on to the next one', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const start = Math.floor(Date.now() / 1000 / ROUND) * ROUND
  await page.clock.install({ time: (start + 600) * 1000 })

  const quotes = new Map<string, WebSocketRoute>()
  await page.routeWebSocket(/ws-subscriptions-clob\.polymarket\.com/, (socket) => {
    socket.onMessage((message) => {
      if (message === 'PING') return socket.send('PONG')
      const [token] = JSON.parse(String(message)).assets_ids
      quotes.set(token, socket)
      socket.send(best(token, token === String(start) ? 0.62 : 0.5))
    })
  })
  await page.route(/data-api\.polymarket\.com/, (route) =>
    route.fulfill({ json: { data: [{ timestamp: start + 60, price: 0.5 }, { timestamp: start + 300, price: 0.7 }] } }),
  )
  // The token of a round is its start, which makes the followed market visible.
  await page.route(/gamma-api\.polymarket\.com/, (route) => {
    const token = route.request().url().split('-').at(-1)!
    return route.fulfill({
      json: [
        {
          outcomes: '["Up","Down"]',
          clobTokenIds: JSON.stringify([token, '1']),
          question: `Round ${token}`,
        },
      ],
    })
  })
  await openCard(page)

  const card = page.locator(`[data-grid-panel="${ID}"]`)
  await expect(card).toContainText(`Up63¢Down37¢Round ${start}`)
  await expect(card.getByTitle('Time left in this round')).toHaveText(/^[45]:\d\d$/)

  // The line starts with the past prices, and pointing at one shows it.
  const line = card.locator('svg path[fill=none]')
  await expect(line).toHaveCount(1)
  const box = (await line.boundingBox())!
  await page.mouse.move(box.x + 1, box.y + 1)
  await expect(card).toContainText('Up50¢Down50¢')
  await page.mouse.move(0, 0)

  quotes.get(String(start))!.send(best(String(start), 0.3))
  await expect(card).toContainText('Up31¢Down69¢')

  await page.clock.fastForward(301_000)
  await expect(card).toContainText(`Up51¢Down49¢Round ${start + ROUND}`)
  expect([...quotes.keys()]).toEqual([String(start), String(start + ROUND)])
  expect(errors).toEqual([])
})

async function openCard(page: Page) {
  await page.addInitScript((id) => {
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', activePanels: [id], layout: [{ i: id, x: 0, y: 0, w: 6, h: 12 }], gridVersion: 3 }],
      }),
    )
  }, ID)
  await page.goto('/')
}

const best = (token: string, bid: number) =>
  JSON.stringify({
    event_type: 'best_bid_ask',
    asset_id: token,
    best_bid: String(bid),
    best_ask: String(bid + 0.02),
  })

test('shows the market chosen in the header, also after a reload', async ({ page }) => {
  const start = Math.floor(Date.now() / 1000 / ROUND) * ROUND
  await page.clock.install({ time: (start + 600) * 1000 })
  const asked = new Set<string>()
  page.on('request', (request) => asked.add(new URL(request.url()).host))
  await page.route(/gamma-api\.polymarket\.com/, (route) => route.fulfill({ json: [] }))
  await page.route(/api\.hyperliquid\.xyz/, (route) => route.fulfill({ json: {} }))
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/events/, (route) =>
    route.fulfill({
      json: { events: [{ start_at: start * 1000, order_books: [{ market_id: 5 }] }] },
    }),
  )
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/upDownCandles/, (route) =>
    route.fulfill({ json: { candles: [{ timestamp: start, close: '48300.5' }] } }),
  )
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/candles/, (route) =>
    route.fulfill({ json: { c: [{ t: start * 1000, o: 0.5, c: 0.45 }] } }),
  )
  let send: (bid: string, ask: string) => void = () => undefined
  await page.routeWebSocket(/zklighter\.elliot\.ai/, (socket) => {
    send = (bid, ask) =>
      socket.send(
        JSON.stringify({ bo_market_stats: { market_id: 5, best_bid_price: bid, best_ask_price: ask } }),
      )
    socket.onMessage((message) => {
      if (String(message).includes('bo_market_stats/5')) send('0.40', '0.42')
    })
  })
  await openCard(page)

  const card = page.locator(`[data-grid-panel="${ID}"]`)
  const select = card.getByRole('button', { name: 'Market', exact: true })
  await expect(select).toHaveText('Poly')
  await select.click()
  await expect(page.getByRole('menuitemradio')).toHaveCount(5)
  await page.getByRole('menuitemradio', { name: 'Lighter · Chainlink' }).click()
  await expect(card).toContainText('Up41¢Down59¢Lighter · Chainlink')
  await expect(card.locator('svg path[fill=none]')).toHaveCount(1)
  await expect(card.getByTitle('Time left in this round')).toHaveText(/^[45]:\d\d$/)

  asked.clear()
  await page.reload()
  await expect(select).toHaveText('Lighter')
  await expect(card).toContainText('Up41¢Down59¢')
  // Only the chosen market is read.
  expect([...asked].filter((host) => /polymarket|hyperliquid/.test(host))).toEqual([])

  send('0.20', '0.60')
  await expect(card).toContainText('Up–Down–')
})
