import { expect, test, type WebSocketRoute } from '@playwright/test'

const PAIR = 'btc-15m-cheapest-pair-e2e001'
const BARS = 'btc-15m-up-down-e2e001'
const ROUND = 900

test('the cheapest pair and the bars follow the open markets', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const start = Math.floor(Date.now() / 1000 / ROUND) * ROUND
  await page.clock.install({ time: (start + 300) * 1000 })

  await page.route(/gamma-api\.polymarket\.com/, (route) =>
    route.fulfill({
      json: route.request().url().includes('/events')
        ? [{ eventMetadata: { priceToBeat: 48156.19 } }]
        : [{ outcomes: '["Up","Down"]', clobTokenIds: '["1","2"]', question: 'BTC', volumeNum: 10 }],
    }),
  )
  await page.routeWebSocket(/ws-subscriptions-clob\.polymarket\.com/, (socket) => {
    socket.onMessage((message) =>
      socket.send(
        message === 'PING'
          ? 'PONG'
          : JSON.stringify({ event_type: 'best_bid_ask', asset_id: '1', best_bid: '0.84', best_ask: '0.85' }),
      ),
    )
  })
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/events/, (route) =>
    route.fulfill({ json: { events: [{ start_at: start * 1000, order_books: [{ market_id: 5 }] }] } }),
  )
  let hasLighterTarget = false
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/upDownCandles/, (route) =>
    route.fulfill({
      json: { candles: hasLighterTarget ? [{ timestamp: start, close: '48156.19' }] : [] },
    }),
  )
  let lighter: WebSocketRoute | undefined
  const quote = (bid: string, ask: string) =>
    JSON.stringify({ bo_market_stats: { market_id: 5, best_bid_price: bid, best_ask_price: ask } })
  await page.routeWebSocket(/zklighter\.elliot\.ai/, (socket) => {
    lighter = socket
    socket.onMessage((message) => {
      if (String(message).includes('bo_market_stats/5')) socket.send(quote('0.74', '0.76'))
    })
  })
  await page.route(/api\.hyperliquid\.xyz\/info/, (route) => route.fulfill({ json: { outcomes: [] } }))

  await page.addInitScript(
    ([pair, bars]) => {
      const layout = [pair, bars].map((i, n) => ({ i, x: n * 12, y: 0, w: 12, h: 12 }))
      localStorage.setItem(
        '0xdeck-workspace',
        JSON.stringify({
          version: 2,
          activeWorkspaceId: 'ws-1',
          workspaces: [{ id: 'ws-1', activePanels: [pair, bars], layout, gridVersion: 3 }],
        }),
      )
    },
    [PAIR, BARS],
  )
  await page.goto('/')

  const pair = page.locator(`[data-grid-panel="${PAIR}"]`)
  // Lighter has prices, but without its target nobody knows that it is the same bet.
  const bars = page.locator(`[data-grid-panel="${BARS}"]`)
  await expect(bars).toContainText('All 2 markets say Up')
  await expect(pair).toContainText('Pair costs 101.0¢')
  await expect(pair.getByTitle('Open Up · Polymarket')).toContainText('85.0¢')
  hasLighterTarget = true
  await expect
    .poll(async () => {
      await page.clock.runFor(1_000)
      return pair.textContent()
    })
    .toContain('Pair costs 92.0¢')
  await expect(pair).toContainText('may be a late price')
  await expect(pair.getByTitle('Open Up · Lighter')).toContainText('76.0¢')
  await expect(pair.getByTitle('Open Down · Polymarket')).toContainText('16.0¢')
  await expect(pair).toContainText('8.0¢Left before fees')
  await page.clock.runFor(5_000)
  await expect(pair).toContainText(/Below 100¢ for \d+ s/)

  await expect(bars.getByTitle('Up 75¢, Down 25¢')).toBeVisible()
  await expect(bars.getByText('No price')).toHaveCount(3)

  lighter!.send(quote('0.30', '0.95'))
  await expect(pair).toContainText('Pair costs 101.0¢')
  await expect(pair).toContainText('1.0¢More than it pays')
  await expect(pair).toContainText('Costs 101.0¢, pays 100¢')
  await expect(bars).toContainText('The only market says Up')
  expect(errors).toEqual([])
})
