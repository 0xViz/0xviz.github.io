import { expect, test, type Page } from '@playwright/test'

/**
 * Launch audit, temporary (never merge). Real providers, clean profile, no page reload.
 * Prints one "AUDIT-METRIC" JSON line per measurement: timings, provider hosts and
 * HTTP status codes only. Provider reachability from the runner decides whether a
 * slow or empty state is an environment issue or an application issue.
 */

const PROVIDER = /binance|hyperliquid|polymarket|zklighter|outfox|outcome/i

function metric(name: string, data: Record<string, unknown>) {
  console.log('AUDIT-METRIC ' + JSON.stringify({ name, project: test.info().project.name, ...data }))
}

function watchProviders(page: Page) {
  const seen = new Map<string, { status: number | string; count: number }>()
  const key = (url: string) => {
    const u = new URL(url)
    return `${u.host}${u.pathname.split('/').slice(0, 4).join('/')}`
  }
  page.on('response', (r) => {
    if (!PROVIDER.test(r.url())) return
    const k = key(r.url())
    const e = seen.get(k) ?? { status: r.status(), count: 0 }
    e.status = r.status()
    e.count += 1
    seen.set(k, e)
  })
  page.on('requestfailed', (r) => {
    if (!PROVIDER.test(r.url())) return
    const k = key(r.url())
    const e = seen.get(k) ?? { status: 'failed', count: 0 }
    e.status = `failed:${r.failure()?.errorText ?? ''}`
    e.count += 1
    seen.set(k, e)
  })
  page.on('websocket', (ws) => {
    if (!PROVIDER.test(ws.url())) return
    const k = 'ws:' + new URL(ws.url()).host
    const e = seen.get(k) ?? { status: 'open', count: 0 }
    e.count += 1
    let frames = 0
    ws.on('framereceived', () => {
      frames += 1
      e.status = `frames>=${frames}`
    })
    ws.on('socketerror', (err) => (e.status = `error:${err}`))
    seen.set(k, e)
  })
  return () => Object.fromEntries(seen)
}

function countNavigations(page: Page) {
  let n = 0
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) n += 1
  })
  return () => n
}

const chart = (page: Page) => page.getByTestId('btc-perp-chart').first()

async function timeUntil(fn: () => Promise<boolean>, limitMs: number) {
  const start = Date.now()
  while (Date.now() - start < limitMs) {
    if (await fn().catch(() => false)) return Date.now() - start
    await new Promise((r) => setTimeout(r, 200))
  }
  return null
}

async function chartLoaded(page: Page) {
  return (await chart(page).getAttribute('aria-hidden')) === 'false'
}

async function chartState(page: Page) {
  const text = (await page.locator('main').first().innerText().catch(() => '')) ?? ''
  if (/Could not load data/.test(text)) return 'could-not-load'
  return (await chartLoaded(page)) ? 'loaded' : 'empty'
}

for (const run of [1, 2, 3]) {
  test(`first load, clean profile, run ${run}`, async ({ page }) => {
    test.setTimeout(90_000)
    const providers = watchProviders(page)
    const navs = countNavigations(page)
    const t0 = Date.now()
    await page.goto('/')
    const exchange = (await page.getByRole('button', { name: 'Exchange' }).first().innerText()).trim()
    const loadedMs = await timeUntil(() => chartLoaded(page), 30_000)
    const at8 = await (async () => {
      const wait = 8_000 - (Date.now() - t0)
      if (wait > 0) await page.waitForTimeout(wait)
      return chartState(page)
    })()
    const watchRow = async (name: string) => {
      const row = page.getByRole('row').filter({ hasText: name }).first()
      const cells = await row.getByRole('cell').allInnerTexts()
      return cells.length > 1 && /\d/.test(cells[1] ?? '')
    }
    const polyMs = await timeUntil(() => watchRow('Polymarket'), 20_000)
    const lighterMs = await timeUntil(() => watchRow('Lighter'), 5_000)
    metric('first-load', {
      run,
      defaultExchange: exchange,
      chartLoadedMs: loadedMs,
      chartStateAt8s: at8,
      watchlistPolymarketUpMs: polyMs,
      watchlistLighterUpMs: lighterMs,
      mainFrameNavigations: navs(),
      providers: providers(),
    })
    expect(navs(), 'the page must not reload by itself').toBe(1)
  })
}

test('chart exchange switches without reload', async ({ page }) => {
  test.setTimeout(120_000)
  const providers = watchProviders(page)
  const navs = countNavigations(page)
  await page.goto('/')
  await timeUntil(() => chartLoaded(page), 30_000)
  const button = page.getByRole('button', { name: 'Exchange' }).first()
  const start = (await button.innerText()).trim()
  const order = start === 'BN' ? ['HL', 'BN', 'HL'] : ['BN', 'HL', 'BN']
  const switches: Record<string, unknown>[] = []
  for (const target of order) {
    await button.click()
    await page.getByRole('menuitemradio', { name: target, exact: true }).click()
    await expect(button).toHaveText(target)
    const t = Date.now()
    const loadedMs = await timeUntil(async () => (await chartState(page)) === 'loaded', 20_000)
    switches.push({ to: target, loadedMs, stateAfter: await chartState(page), sinceClickMs: Date.now() - t })
  }
  metric('exchange-switch', { start, switches, mainFrameNavigations: navs(), providers: providers() })
  expect(navs(), 'the page must not reload by itself').toBe(1)
})

test('Stat Card added and switched without reload', async ({ page }) => {
  test.setTimeout(120_000)
  const providers = watchProviders(page)
  const navs = countNavigations(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Add widget' }).click()
  await page.getByRole('menuitem', { name: /Stat Card/i }).first().click()
  const card = page.locator('[data-grid-panel^="stat-card"]').last()
  await expect(card).toBeVisible()
  const priceShown = async () => /\d{1,3}(,\d{3})+/.test(await card.innerText())
  const results: Record<string, unknown>[] = []
  const exchangeButton = card.getByRole('button', { name: 'Exchange' })
  const first = (await exchangeButton.innerText().catch(() => '?')).trim()
  results.push({ exchange: first, priceMs: await timeUntil(priceShown, 20_000) })
  for (const target of ['LT', 'HL', 'BN'].filter((x) => x !== first)) {
    await exchangeButton.click()
    await page.getByRole('menuitemradio', { name: target, exact: true }).click()
    await expect(exchangeButton).toHaveText(target)
    results.push({ exchange: target, priceMs: await timeUntil(priceShown, 20_000) })
  }
  metric('stat-card', { results, mainFrameNavigations: navs(), providers: providers() })
  expect(navs(), 'the page must not reload by itself').toBe(1)
})
