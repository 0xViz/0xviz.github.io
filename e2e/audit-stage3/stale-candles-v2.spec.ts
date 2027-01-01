import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../../perf/workload.mjs'
import { capturePaneCanvasText } from '../paneCanvasText'

// Audit A06-001/binance and /hyperliquid, recheck (temporary branch, never merged).
// Direct mode = the published site (browser talks to the exchange); relay mode = e2e default.
// One live candle, then the stream stays open and silent for 75 s. Every second the
// chart's notice strip and summary are read, so short "reconnecting" flashes are seen.
const MODE = process.env.AUDIT_MODE === 'direct' ? 'direct' : 'relay'
if (MODE === 'direct') test.use({ baseURL: process.env.AUDIT_DIRECT_BASE ?? 'http://localhost:57351' })
const PANEL = 'btc-perpetual-chart-stale2'
const MIN = 60_000

function price(i: number) { return 30_000 + Math.sin(i / 17) * 400 }

async function seed(page: Page, exchange: string) {
  await page.addInitScript(({ panel, ex }) => {
    if (sessionStorage.getItem('seeded')) return
    localStorage.clear()
    localStorage.setItem('0xdeck-workspace', JSON.stringify({ activePanels: [panel], layout: [{ i: panel, x: 0, y: 0, w: 36, h: 46, minW: 9, minH: 10 }], gridVersion: 3 }))
    localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [panel]: '1m' }))
    localStorage.setItem('0xdeck-widget-market-exchanges', JSON.stringify({ [panel]: ex }))
    localStorage.setItem('0xdeck-widget-market-indicators', JSON.stringify({ [panel]: [] }))
    sessionStorage.setItem('seeded', '1')
  }, { panel: PANEL, ex: exchange })
}

async function mockDirect(page: Page, exchange: string, sockets: WebSocketRoute[]) {
  const nowMin = Math.floor(Date.now() / MIN) * MIN
  await page.route(/fapi\.binance\.com\/fapi\/v1\/klines/, (route) => {
    const u = new URL(route.request().url())
    const start = Number(u.searchParams.get('startTime') ?? nowMin - 750 * MIN)
    const end = Math.min(Number(u.searchParams.get('endTime') ?? nowMin), nowMin)
    const rows = []
    for (let t = Math.ceil(start / MIN) * MIN; t <= end && rows.length < 1500; t += MIN) {
      const p = price(t / MIN); rows.push([t, String(p - 12), String(p + 34), String(p - 34), String(p), '10', t + MIN - 1, '0', 1, '0', '0', '0'])
    }
    return route.fulfill({ json: rows })
  })
  await page.route(/api\.hyperliquid\.xyz\/info/, async (route) => {
    const body = route.request().postDataJSON() as { type?: string; req?: { startTime: number; endTime: number } }
    if (body?.type !== 'candleSnapshot') return route.fulfill({ json: [] })
    const { startTime, endTime } = body.req!
    const out = []
    for (let t = Math.ceil(startTime / MIN) * MIN; t <= Math.min(endTime, nowMin) && out.length < 5000; t += MIN) {
      const p = price(t / MIN); out.push({ t, T: t + MIN - 1, s: 'BTC', i: '1m', o: String(p - 12), c: String(p), h: String(p + 34), l: String(p - 34), v: '10', n: 5 })
    }
    return route.fulfill({ json: out })
  })
  await page.routeWebSocket(/fstream\.binance\.com|api\.hyperliquid\.xyz\/ws/, (socket) => { sockets.push(socket); socket.onMessage(() => undefined) })
  void exchange
}

function sendLive(exchange: string, mode: string, sockets: WebSocketRoute[]) {
  const t = Math.floor(Date.now() / MIN) * MIN
  const s = sockets.at(-1)
  if (!s) return 'no socket'
  if (mode === 'relay') {
    s.send(JSON.stringify({ type: 'event', channel: decodeURIComponent(s.url().split('/api/ws/')[1]), timestamp: new Date().toISOString(), payload: { symbol: exchange === 'hyperliquid' ? 'BTC' : 'BTCUSDT', interval: '1m', time: t / 1000, open: 30_100, high: 30_150, low: 30_050, close: 30_123, volume: 3, closed: false } }))
  } else if (exchange === 'binance') {
    s.send(JSON.stringify({ e: 'kline', E: Date.now(), s: 'BTCUSDT', k: { t, T: t + MIN - 1, s: 'BTCUSDT', i: '1m', o: '30100', c: '30123', h: '30150', l: '30050', v: '3', x: false } }))
  } else {
    s.send(JSON.stringify({ channel: 'candle', data: { t, T: t + MIN - 1, s: 'BTC', i: '1m', o: '30100', c: '30123', h: '30150', l: '30050', v: '3', n: 2 } }))
  }
  return 'sent'
}

for (const exchange of ['binance', 'hyperliquid']) {
  test(`A06-001 ${exchange} (${MODE} mode): silent stream after the first live price`, async ({ page }) => {
    test.setTimeout(200_000)
    await seed(page, exchange)
    const canvas = await capturePaneCanvasText(page)
    const sockets: WebSocketRoute[] = []
    if (MODE === 'relay') {
      await mockApi(page, new Map())
      await page.routeWebSocket(/\/api\/ws\//, (socket) => { sockets.push(socket) })
      await page.route((url) => url.pathname.includes('/klines/'), (route) => {
        const sym = exchange === 'hyperliquid' ? 'BTC' : 'BTCUSDT'
        const nowMin = Math.floor(Date.now() / MIN) * MIN
        const candles = Array.from({ length: 750 }, (_, i) => { const t = nowMin - (750 - i) * MIN; const p = price(t / MIN); return { symbol: sym, interval: '1m', time: t / 1000, open: p - 12, high: p + 34, low: p - 34, close: p, volume: 10, closed: true } })
        return route.fulfill({ json: { exchange, symbol: sym, interval: '1m', candles, available_from: nowMin - 21_000 * MIN } })
      })
    } else {
      await mockDirect(page, exchange, sockets)
    }
    await page.goto('/')
    const chart = page.getByTestId('btc-perp-chart')
    await expect(chart).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
    await page.waitForTimeout(2_000)
    const sent = sendLive(exchange, MODE, sockets.filter((s) => /kline|fstream|hyperliquid/.test(decodeURIComponent(s.url()))))
    const samples: string[] = []
    let lastNotice = ''
    for (let second = 0; second <= 75; second++) {
      const notice = ((await page.getByTestId('chart-notices').textContent({ timeout: 100 }).catch(() => null)) ?? '').trim()
      if (notice !== lastNotice) { samples.push(`t=${second}s notice="${notice}"`); lastNotice = notice }
      if (second === 5) await page.screenshot({ path: test.info().outputPath(`${exchange}-${MODE}-5s.png`) })
      await page.waitForTimeout(1_000)
    }
    const summary = await page.getByTestId('chart-text-summary').textContent()
    const painted = (await canvas.texts()).filter((t) => /LIVE|STALE|ago|cross/.test(t))
    const shot = await page.getByTestId('btc-perp-chart').screenshot({ type: 'jpeg', quality: 60 })
    console.log(`OBS A06-001v2 ${exchange} ${MODE}: live candle ${sent}; sockets opened ${sockets.length}; notice changes ${JSON.stringify(samples)}; summary "${summary}"; painted status ${JSON.stringify(painted)}`)
    const b64 = shot.toString('base64')
    for (let i = 0; i < b64.length; i += 4000) console.log(`IMG ${exchange}-${MODE} ${String(i / 4000).padStart(3, '0')} ${b64.slice(i, i + 4000)}`)
  })
}
