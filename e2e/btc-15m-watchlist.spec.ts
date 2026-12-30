import { expect, test } from '@playwright/test'

const ID = 'btc-15m-watchlist-e2e001'
const ROUND = 900

test('lists the open markets of every exchange and moves on to the next round', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const start = Math.floor(Date.now() / 1000 / ROUND) * ROUND
  let now = start + 600
  await page.clock.install({ time: now * 1000 })
  const round = () => (now < start + ROUND ? 0 : 1)

  // Polymarket's servers repeat the first answer for an address, which has no target yet.
  const targetUrls = new Set<string>()
  await page.route(/gamma-api\.polymarket\.com/, (route) => {
    const url = route.request().url()
    if (url.includes('/events')) targetUrls.add(url)
    return route.fulfill({
      json: url.includes('/events')
        ? [{ eventMetadata: targetUrls.size > 1 && url !== [...targetUrls][0] ? { priceToBeat: 48156.19 } : null }]
        : [{ outcomes: '["Up","Down"]', clobTokenIds: '["1","2"]', question: 'BTC', volumeNum: 10278.4 }],
    })
  })
  await page.route(/data-api\.polymarket\.com/, (route) =>
    route.fulfill({ json: { data: [{ timestamp: start + 60, price: 0.5 }, { timestamp: start + 300, price: 0.7 }] } }),
  )
  await page.routeWebSocket(/ws-subscriptions-clob\.polymarket\.com/, (socket) => {
    socket.onMessage((message) => {
      if (message === 'PING') return socket.send('PONG')
      socket.send(
        JSON.stringify({ event_type: 'best_bid_ask', asset_id: '1', best_bid: '0.62', best_ask: '0.64' }),
      )
    })
  })

  // Lighter has no market in the first round.
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/events/, (route) =>
    route.fulfill({
      json: {
        events: round() ? [{ start_at: (start + ROUND) * 1000, order_books: [{ market_id: 5 }] }] : [],
      },
    }),
  )
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/candles/, (route) => route.fulfill({ json: { c: [] } }))
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/upDownCandles/, (route) =>
    route.fulfill({ json: { candles: [{ timestamp: start + ROUND, close: '48156.19' }] } }),
  )
  await page.routeWebSocket(/zklighter\.elliot\.ai/, (socket) => {
    socket.onMessage((message) => {
      if (!String(message).includes('bo_market_stats/5')) return
      socket.send(
        JSON.stringify({ bo_market_stats: { market_id: 5, best_bid_price: '0.40', best_ask_price: '0.42', lifetime_base_token_volume: 5 } }),
      )
    })
  })

  await page.route(/api\.hyperliquid\.xyz\/info/, (route) => {
    const time = new Date((start + ROUND * (round() + 1)) * 1000).toISOString()
    const at = `${time.slice(0, 10).replaceAll('-', '')}-${time.slice(11, 16).replace(':', '')}`
    return route.fulfill({
      json: {
        outcomes: [
          {
            outcome: 70 + round(),
            venue: 'out',
            description: `perp:BTC|priceDescription:BTC-USDC perp mark|seconds:60|threshold:48189|time:${at}`,
          },
        ],
      },
    })
  })
  await page.routeWebSocket(/api\.hyperliquid\.xyz\/ws/, (socket) => {
    socket.onMessage((message) => {
      const { type, coin } = JSON.parse(String(message)).subscription ?? {}
      if (type === 'activeAssetCtx') {
        const data = { coin, ctx: { dayBaseVlm: '504.0' } }
        return socket.send(JSON.stringify({ channel: 'activeSpotAssetCtx', data }))
      }
      // `bbo` stays silent until the best price changes.
      if (type !== 'l2Book') return
      const isYes = String(coin).endsWith('0')
      const levels = [[{ px: isYes ? '0.55' : round() ? '0.47' : '0.43' }], []]
      socket.send(JSON.stringify({ channel: 'l2Book', data: { coin, time: 1, levels } }))
    })
  })

  await page.addInitScript((id) => {
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', activePanels: [id], layout: [{ i: id, x: 0, y: 0, w: 12, h: 12 }], gridVersion: 3 }],
      }),
    )
  }, ID)
  await page.goto('/')

  const panel = page.locator(`[data-grid-panel="${ID}"]`)
  const row = (name: string) => panel.getByRole('row').filter({ hasText: name })
  await expect(row('Polymarket')).toContainText('63¢37¢102.0¢10.3K–')
  // The past prices make a line before there are two live points.
  await expect(row('Polymarket').locator('svg')).toHaveCount(1, { timeout: 5_000 })
  for (let i = 0; i < 4; i += 1) await page.clock.runFor(5_000)
  await expect(row('Polymarket')).toContainText('63¢37¢102.0¢10.3K$48,156')
  await expect(row('Polymarket').getByTitle('$48,156.19')).toBeVisible()
  await expect(row('Polymarket').getByTitle('10,278 contracts')).toBeVisible()
  // The No bid of 43¢ is an offer of Yes at 57¢.
  await expect(row('Outcome')).toContainText('56¢44¢102.0¢504$48,189')
  await expect(row('Outcome').getByText('102.0¢')).toHaveClass(/text-muted-foreground/)
  await expect(row('Lighter')).toContainText('–––––')
  // One point every 10 seconds makes a line; without prices there is none.
  await expect(row('Polymarket').locator('svg')).toHaveClass(/text-win/)
  await expect(row('Lighter').locator('svg')).toHaveCount(0)
  await expect(row('Lighter')).toHaveAttribute('title', 'No open market for this round')
  await expect(panel.getByTitle('Time left in this round')).toHaveText(/^[45]:\d\d$/)
  await expect(row('Polymarket').getByRole('link')).toHaveAttribute(
    'href',
    `https://polymarket.com/event/btc-updown-15m-${start}`,
  )

  now += 301
  await page.clock.fastForward(301_000)
  await expect(row('Lighter')).toContainText('41¢59¢102.0¢5$48,156')
  // The bids of 55¢ and 47¢ make a pair cheaper than the 100¢ it pays.
  await expect(row('Outcome')).toContainText('54¢46¢98.0¢')
  await expect(row('Outcome').getByText('98.0¢')).toHaveClass(/text-win/)
  // The line of the last round is gone.
  await expect(row('Lighter').locator('svg')).toHaveCount(0)
  for (let i = 0; i < 4; i += 1) await page.clock.runFor(5_000)
  await expect(row('Lighter').locator('svg')).toHaveClass(/text-down/)
  expect(errors).toEqual([])
})
