import { expect, test, type WebSocketRoute } from '@playwright/test'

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
  await page.addInitScript((id) => {
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', activePanels: [id], layout: [{ i: id, x: 0, y: 0, w: 4, h: 6 }], gridVersion: 3 }],
      }),
    )
  }, ID)
  await page.goto('/')

  const card = page.locator(`[data-grid-panel="${ID}"]`)
  await expect(card).toContainText(`Up63¢Down37¢Round ${start}`)
  await expect(card.getByTitle('Time left in this round')).toHaveText(/^[45]:\d\d$/)

  quotes.get(String(start))!.send(best(String(start), 0.3))
  await expect(card).toContainText('Up31¢Down69¢')

  await page.clock.fastForward(301_000)
  await expect(card).toContainText(`Up51¢Down49¢Round ${start + ROUND}`)
  expect([...quotes.keys()]).toEqual([String(start), String(start + ROUND)])
  expect(errors).toEqual([])
})

const best = (token: string, bid: number) =>
  JSON.stringify({
    event_type: 'best_bid_ask',
    asset_id: token,
    best_bid: String(bid),
    best_ask: String(bid + 0.02),
  })
