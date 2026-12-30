import { expect, test, type Page } from '@playwright/test'

const ID = 'btc-15m-orderbook-e2e001'
const ROUND = 900

async function openPanel(page: Page) {
  await page.addInitScript((id) => {
    localStorage.setItem(
      '0xdeck-workspace',
      JSON.stringify({
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', activePanels: [id], layout: [{ i: id, x: 0, y: 0, w: 8, h: 24 }], gridVersion: 3 }],
      }),
    )
  }, ID)
  await page.goto('/')
}

test('shows the book of the chosen market and what an order costs in it', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const start = Math.floor(Date.now() / 1000 / ROUND) * ROUND
  await page.clock.install({ time: (start + 600) * 1000 })

  // The token of a round is its start, which makes the followed market visible.
  const followed: string[] = []
  await page.route(/gamma-api\.polymarket\.com/, (route) => {
    const token = route.request().url().split('-').at(-1)!
    return route.fulfill({ json: [{ outcomes: '["Up","Down"]', clobTokenIds: JSON.stringify([token, '1']) }] })
  })
  await page.routeWebSocket(/ws-subscriptions-clob\.polymarket\.com/, (socket) => {
    socket.onMessage((message) => {
      if (message === 'PING') return socket.send('PONG')
      const [token] = JSON.parse(String(message)).assets_ids
      followed.push(token)
      const level = (price: string, size: string) => ({ price, size })
      socket.send(
        JSON.stringify([{
          event_type: 'book',
          asset_id: token,
          bids: [level('0.33', '70'), level('0.35', '50')],
          asks: [level('0.40', '100'), level('0.37', '100')],
        }]),
      )
    })
  })
  await page.route(/zklighter\.elliot\.ai\/api\/v1\/events/, (route) =>
    route.fulfill({ json: { events: [{ start_at: start * 1000, order_books: [{ market_id: 5 }] }] } }),
  )
  let lighterBooks = 0
  let sendLighter: (begin: number, nonce: number) => void = () => undefined
  await page.routeWebSocket(/zklighter\.elliot\.ai/, (socket) => {
    const send = (type: string, begin_nonce: number, nonce: number, size: string) =>
      socket.send(JSON.stringify({ type, order_book: { begin_nonce, nonce, bids: [], asks: [{ price: '0.60', size }] } }))
    sendLighter = (begin, nonce) => send('update/order_book', begin, nonce, '99')
    socket.onMessage((message) => {
      if (!String(message).includes('order_book/5')) return
      lighterBooks += 1
      send('subscribed/order_book', 0, 1, String(lighterBooks * 10))
    })
  })
  await openPanel(page)

  const panel = page.locator(`[data-grid-panel="${ID}"]`)
  const sellers = panel.getByRole('list', { name: 'Sellers' }).getByRole('listitem')
  const buyers = panel.getByRole('list', { name: 'Buyers' }).getByRole('listitem')
  await expect(sellers).toHaveText(['40¢100200', '37¢100100'])
  await expect(buyers).toHaveText(['35¢5050', '33¢70120'])
  await expect(panel).toContainText('36.0¢Spread 2.0¢')
  await expect(panel).toContainText('37.0¢$37.00 · 0.0¢ above best')

  const contracts = panel.getByLabel('Contracts of Up to buy')
  await contracts.fill('200')
  await expect(panel).toContainText('38.5¢$77.00 · 1.5¢ above best')
  await contracts.fill('500')
  await expect(panel).toContainText('Only 200 on offer')
  await contracts.fill('0')
  await expect(contracts).toHaveAttribute('aria-invalid', 'true')
  await contracts.blur()
  await expect(contracts).toHaveValue('500')

  await panel.getByRole('radio', { name: 'Down' }).click()
  await expect(sellers).toHaveText(['67¢70120', '65¢5050'])
  await expect(buyers).toHaveText(['63¢100100', '60¢100200'])

  await page.clock.fastForward(301_000)
  await expect.poll(() => followed).toEqual([String(start), String(start + ROUND)])
  await expect(sellers).toHaveCount(2)

  await page.clock.setSystemTime((start + 600) * 1000)
  await panel.getByRole('button', { name: 'Market', exact: true }).click()
  await page.getByRole('menuitemradio', { name: 'Lighter' }).click()
  await panel.getByRole('radio', { name: 'Up' }).click()
  await expect(sellers).toHaveText(['60¢1010'])
  await expect(buyers).toHaveText(['No buyers'])

  // A missing change makes the book wrong, so it is read again as a whole.
  sendLighter(7, 8)
  await expect(sellers).toHaveText(['60¢2020'])

  await page.reload()
  await expect(panel.getByRole('button', { name: 'Market', exact: true })).toHaveText('LT')
  await expect(panel.getByLabel('Contracts of Up to buy')).toHaveValue('500')
  expect(errors).toEqual([])
})
