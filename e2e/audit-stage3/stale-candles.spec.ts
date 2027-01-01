import { expect, test, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../../perf/workload.mjs'
import { capturePaneCanvasText } from '../paneCanvasText'

// Audit A06-001/binance and /hyperliquid (temporary branch, never merged).
// After one live candle the stream goes quiet. Record what tells the user that the
// price is no longer live, just after the candle and about 75 s later.
const PANEL = 'btc-perpetual-chart-stale'
const EDGE = 1_700_000_000

function candle(index: number, symbol = 'BTCUSDT') {
  const close = 30_000 + Math.sin(index / 17) * 400
  return { symbol, interval: '1m', time: EDGE + index * 60, open: close - 12, high: close + 34, low: close - 34, close, volume: 10, closed: true }
}

for (const exchange of ['binance', 'hyperliquid']) {
  test(`A06-001 ${exchange}: quiet stream after the first live price`, async ({ page }) => {
    test.setTimeout(180_000)
    await page.addInitScript(({ panel, ex }) => {
      if (sessionStorage.getItem('seeded')) return
      localStorage.clear()
      localStorage.setItem('0xdeck-workspace', JSON.stringify({ activePanels: [panel], layout: [{ i: panel, x: 0, y: 0, w: 36, h: 46, minW: 9, minH: 10 }], gridVersion: 3 }))
      localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [panel]: '1m' }))
      localStorage.setItem('0xdeck-widget-market-exchanges', JSON.stringify({ [panel]: ex }))
      localStorage.setItem('0xdeck-widget-market-indicators', JSON.stringify({ [panel]: [] }))
      sessionStorage.setItem('seeded', '1')
    }, { panel: PANEL, ex: exchange })
    const canvas = await capturePaneCanvasText(page)
    await mockApi(page, new Map())
    const symbol = exchange === 'hyperliquid' ? 'BTC' : 'BTCUSDT'
    const sockets: WebSocketRoute[] = []
    await page.routeWebSocket(/\/api\/ws\//, (socket) => { sockets.push(socket) })
    await page.route((url) => url.pathname.includes('/klines/'), (route) => {
      const candles = Array.from({ length: 750 }, (_, i) => candle(i - 750, symbol))
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ exchange, symbol, interval: '1m', candles, available_from: EDGE - 21_000 * 60 }) })
    })
    await page.goto('/')
    const chart = page.getByTestId('btc-perp-chart')
    await expect(chart).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
    await page.waitForTimeout(1_500)
    const kline = sockets.find((s) => decodeURIComponent(s.url()).includes('kline'))
    console.log(`OBS A06-001 ${exchange}: sockets ${sockets.map((s) => decodeURIComponent(s.url()).split('/api/ws/')[1]).join(', ')}`)
    const panel = page.locator(`[data-testid="btc-perp-chart"]`).locator('xpath=ancestor::*[contains(@class,"react-grid-item")][1]')
    const read = async () => page.evaluate(() => {
      const text = document.body.innerText
      const status = [...document.querySelectorAll('p')].map((p) => p.textContent).filter((t) => t?.includes('Perp Chart')).join(' | ')
      const flags = ['STALE', 'Stale', 'Reconnecting', 'Offline', 'delayed', 'not live', 'ago'].filter((w) => text.includes(w))
      return { status, flags }
    })
    if (kline) {
      kline.send(JSON.stringify({ type: 'event', channel: decodeURIComponent(kline.url().split('/api/ws/')[1]), timestamp: new Date().toISOString(), payload: { ...candle(-1, symbol), close: 30_123, closed: false } }))
    }
    await page.waitForTimeout(4_000)
    const fresh = { ...(await read()), canvas: (await canvas.texts()).filter((t) => /LIVE|STALE|ago|cross|rgba/.test(t)) }
    await panel.screenshot({ path: test.info().outputPath('fresh.png') }).catch(() => undefined)
    await page.waitForTimeout(75_000)
    const quiet = { ...(await read()), canvas: (await canvas.texts()).filter((t) => /LIVE|STALE|ago|cross|rgba/.test(t)) }
    await panel.screenshot({ path: test.info().outputPath('quiet.png') }).catch(() => undefined)
    console.log(`OBS A06-001 ${exchange}: fresh ${JSON.stringify(fresh)}`)
    console.log(`OBS A06-001 ${exchange}: after 77 s quiet ${JSON.stringify(quiet)}`)
    console.log(`OBS A06-001 ${exchange}: text or canvas changed after quiet=${JSON.stringify(fresh) !== JSON.stringify(quiet)}`)
  })
}
