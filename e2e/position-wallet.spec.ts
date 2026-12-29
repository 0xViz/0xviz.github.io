import { expect, test, type Page, type Route } from '@playwright/test'

/**
 * Browser regression for the Position Markers wallet of one BTC Perp chart: each
 * chart owns its wallet, chosen in its own settings menu.
 *
 * The backend (candles, relay) and Lighter's public REST API are mocked, so the
 * assertions are about the browser's own behaviour: keyboard access, validation,
 * persistence, independence between charts, explicit Lighter account choice and
 * one Lighter session per wallet instead of one request per chart. Marker pixels
 * are covered by `src/market/lighterFills.test.ts`.
 */

const INTERVAL = '15m'
const BAR_SECONDS = 15 * 60
const NOW_SECONDS = 1_795_000_000 - (1_795_000_000 % BAR_SECONDS)
const PANEL_A = 'btc-perpetual-chart-aaa111'
const PANEL_B = 'btc-perpetual-chart-bbb222'
const PANEL_C = 'btc-perpetual-chart-ccc333'
const WALLET_STORAGE_KEY = '0xdeck-widget-position-wallets'
const LIGHTER_ADDRESS = '0xaaaabbbbccccddddeeeeffff0000111122223333'
const HYPERLIQUID_ADDRESS = '0x2fcb6898d5a0623de19c3691904927685014c4d8'

function candles(count: number, beforeSeconds?: number) {
  const lastOpen = beforeSeconds === undefined ? NOW_SECONDS : beforeSeconds - BAR_SECONDS
  return Array.from({ length: count }, (_, index) => {
    const time = lastOpen - (count - 1 - index) * BAR_SECONDS
    const close = 80_000 + (index % 50)
    return {
      symbol: 'BTCUSDT',
      interval: INTERVAL,
      time,
      open: close - 10,
      high: close + 20,
      low: close - 30,
      close,
      volume: 12.5,
      closed: true,
    }
  })
}

function seedWorkspace(twoWorkspaces: boolean, markersEnabled = true) {
  const panels = (ids: string[]) => ({
    activePanels: ids,
    layout: ids.map((id, index) => ({ i: id, x: index * 18, y: 0, w: 18, h: 14 })),
    gridVersion: 3,
  })
  const payload = twoWorkspaces
    ? {
        version: 2,
        activeWorkspaceId: 'ws-1',
        workspaces: [
          { id: 'ws-1', ...panels([PANEL_A, PANEL_B]) },
          { id: 'ws-2', ...panels([PANEL_C]) },
        ],
      }
    : panels([PANEL_A, PANEL_B])
  const markerSettings = Object.fromEntries(
    (twoWorkspaces ? [PANEL_A, PANEL_B, PANEL_C] : [PANEL_A, PANEL_B]).map((id) => [
      id,
      { enabled: markersEnabled, size: 1 },
    ]),
  )
  return `(() => {
    localStorage.setItem('0xdeck-workspace', JSON.stringify(${JSON.stringify(payload)}))
    localStorage.setItem('0xdeck-widget-market-position-markers', JSON.stringify(${JSON.stringify(markerSettings)}))
    localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify(${JSON.stringify(
      Object.fromEntries(
        (twoWorkspaces ? [PANEL_A, PANEL_B, PANEL_C] : [PANEL_A, PANEL_B]).map((id) => [
          id,
          INTERVAL,
        ]),
      ),
    )}))
  })()`
}

async function mockBackend(page: Page, hyperliquidFills: string[] = []) {
  await page.routeWebSocket(/\/api\/ws\//, () => {
    // One silent relay socket per channel: fills/klines are mocked through REST.
  })
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    if (path === '/api/health') return json({ status: 'ok', parquet_folder: '/data' })
    if (path.endsWith('/fills/by-time')) {
      // Record every Hyperliquid wallet history request for the wallet-switch spec.
      hyperliquidFills.push(path)
      const address = path.split('/account/')[1]?.split('/')[0] ?? ''
      return json({
        address,
        fills: [],
        count: 0,
        truncated: false,
        complete: true,
        pages: 1,
      })
    }
    if (path.endsWith('/klines/daily-context')) {
      return json({ exchange: 'binance', symbol: 'BTCUSDT', interval: INTERVAL, candles: candles(240) })
    }
    if (path.endsWith('/klines/history')) {
      const before = Number(url.searchParams.get('before') ?? NOW_SECONDS)
      return json({
        exchange: 'binance',
        symbol: 'BTCUSDT',
        interval: INTERVAL,
        candles: candles(240, before),
      })
    }
    if (path.endsWith('/klines')) {
      return json({
        exchange: 'binance',
        symbol: 'BTCUSDT',
        interval: INTERVAL,
        candles: candles(300),
        available_from: null,
      })
    }
    return route.fulfill({ status: 503, body: 'not mocked' })
  })
}

type LighterState = {
  accounts: Array<{ index: number; account_type?: number }>
  tradesByAccount: Record<string, string[]>
  /** Accounts with `false` report no open BTC position (a legitimate empty state). */
  positionsByAccount?: Record<string, boolean>
  requests: string[]
}

async function mockLighter(page: Page, state: LighterState) {
  await page.route('https://mainnet.zklighter.elliot.ai/**', async (route: Route) => {
    const url = new URL(route.request().url())
    state.requests.push(url.pathname + url.search)
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

    if (url.pathname === '/api/v1/account' && url.searchParams.get('by') === 'l1_address') {
      return json({
        code: 200,
        total: state.accounts.length,
        accounts: state.accounts.map((account) => ({
          code: 0,
          index: account.index,
          account_type: account.account_type ?? 0,
          l1_address: LIGHTER_ADDRESS,
          positions: [],
        })),
      })
    }
    if (url.pathname === '/api/v1/account' && url.searchParams.get('by') === 'index') {
      const accountIndex = url.searchParams.get('value') ?? ''
      const hasPosition = state.positionsByAccount?.[accountIndex] !== false
      return json({
        code: 200,
        accounts: [
          {
            code: 0,
            index: Number(accountIndex),
            l1_address: LIGHTER_ADDRESS,
            positions: hasPosition
              ? [{ symbol: 'BTC', sign: 1, position: '0.5', avg_entry_price: '56000' }]
              : [],
          },
        ],
      })
    }
    if (url.pathname === '/api/v1/trades') {
      const accountIndex = url.searchParams.get('account_index') ?? ''
      const tradeIds = state.tradesByAccount[accountIndex] ?? []
      return json({
        code: 200,
        next_cursor: null,
        trades: tradeIds.map((tradeId, index) => ({
          trade_id_str: tradeId,
          type: 'trade',
          market_id: 1,
          size: '0.01',
          price: '56000',
          ask_account_id: Number(accountIndex),
          bid_account_id: 990000 + index,
          is_maker_ask: true,
          maker_position_size_before: '-0.01',
          taker_position_size_before: '0',
          timestamp: NOW_SECONDS * 1000 - 60_000 + index,
        })),
      })
    }
    return route.fulfill({ status: 404, body: 'not mocked' })
  })
}

function settingsTrigger(page: Page, panelId = PANEL_A) {
  return page.locator(`#${panelId}-chart-settings`)
}

/** The wallet a chart's settings menu names. */
async function expectWallet(page: Page, panelId: string, label: RegExp) {
  await settingsTrigger(page, panelId).click()
  await expect(page.getByRole('menuitem', { name: 'Wallet' })).toHaveText(label)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
}

function walletDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Wallet' })
}

async function readStoredWallet(page: Page, panelId = PANEL_A) {
  return page.evaluate(
    ([key, id]) =>
      (JSON.parse(window.localStorage.getItem(key) ?? '{}') as Record<string, unknown>)[id] ?? null,
    [WALLET_STORAGE_KEY, panelId],
  )
}

async function openWallet(page: Page, panelId = PANEL_A) {
  await settingsTrigger(page, panelId).click()
  await page.getByRole('menuitem', { name: 'Wallet' }).click()
  const popover = walletDialog(page)
  await expect(popover).toBeVisible()
  return popover
}

async function chooseExchange(page: Page, label: 'Hyperliquid' | 'Lighter') {
  const popover = walletDialog(page)
  await popover.getByRole('combobox', { name: 'Wallet exchange' }).click()
  await page.getByRole('option', { name: label, exact: true }).click()
}

async function saveWallet(page: Page) {
  await walletDialog(page).getByRole('button', { name: 'Save' }).click()
}

test.describe('position-markers wallet of one chart', () => {
  test('is keyboard reachable, validates, persists and survives a reload', async ({ page }) => {
    await page.addInitScript(seedWorkspace(false))
    await mockBackend(page)
    await page.goto('/')

    const trigger = settingsTrigger(page)
    await expectWallet(page, PANEL_A, /Example wallet/)

    // Keyboard: the menu and its Wallet row open the dialog, Escape returns focus.
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Candle colors' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Wallet' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(walletDialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(walletDialog(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()

    const popover = await openWallet(page)
    const address = popover.getByLabel('Wallet address')
    await expect(address).toHaveValue(HYPERLIQUID_ADDRESS)

    // Invalid address: a readable error, nothing persisted.
    await address.fill('0xnot-an-address')
    await saveWallet(page)
    await expect(popover.getByText('Wallet address must be 0x followed by 40 hexadecimal characters')).toBeVisible()
    expect(await readStoredWallet(page)).toBeNull()

    // Valid address: saved for this chart only.
    await address.fill('0x1111222233334444555566667777888899990000')
    await saveWallet(page)
    await expect(walletDialog(page)).toHaveCount(0)
    await expectWallet(page, PANEL_A, /0x1111…0000/)
    await expectWallet(page, PANEL_B, /Example wallet/)
    expect(await readStoredWallet(page, PANEL_B)).toBeNull()
    expect(await readStoredWallet(page)).toEqual({
      exchange: 'hyperliquid',
      address: '0x1111222233334444555566667777888899990000',
      lighterAccountIndex: null,
    })

    // Reload: each chart keeps its own wallet.
    await page.reload()
    await expectWallet(page, PANEL_A, /0x1111…0000/)
    await expectWallet(page, PANEL_B, /Example wallet/)
  })

  test('requires an explicit Lighter account and runs one session per wallet', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await page.addInitScript(seedWorkspace(true))
    await mockBackend(page)
    const lighter: LighterState = {
      accounts: [
        { index: 7 },
        { index: 42, account_type: 1 },
      ],
      tradesByAccount: { '7': ['7001', '7002'], '42': ['4201'] },
      requests: [],
    }
    await mockLighter(page, lighter)
    await page.goto('/')

    const popover = await openWallet(page)
    await chooseExchange(page, 'Lighter')
    await popover.getByLabel('Wallet address').fill(LIGHTER_ADDRESS)
    await saveWallet(page)

    // Multiple accounts: no silent pick, the popover stays open for a choice.
    await expect(popover.getByText(/This wallet owns 2 Lighter accounts/)).toBeVisible()
    expect(await readStoredWallet(page)).toBeNull()
    await expect(popover.getByRole('combobox', { name: 'Lighter account' })).toBeVisible()

    await popover.getByRole('combobox', { name: 'Lighter account' }).click()
    await page.getByRole('option', { name: 'Sub-account · #42' }).click()
    await saveWallet(page)
    await expect(walletDialog(page)).toHaveCount(0)
    expect(await readStoredWallet(page)).toEqual({
      exchange: 'lighter',
      address: LIGHTER_ADDRESS,
      lighterAccountIndex: 42,
    })

    const tradeRequests = (accountIndex: number) =>
      lighter.requests.filter((url) => url.includes(`/trades?`) && url.includes(`account_index=${accountIndex}`))
        .length
    await expect.poll(() => tradeRequests(42)).toBe(1)

    const chooseAccount = async (panelId: string, name: string) => {
      const dialog = await openWallet(page, panelId)
      const accounts = dialog.getByRole('combobox', { name: 'Lighter account' })
      // A chart that is not on this wallet yet has to find its accounts first.
      if ((await dialog.getByLabel('Wallet address').inputValue()) !== LIGHTER_ADDRESS) {
        await chooseExchange(page, 'Lighter')
        await dialog.getByLabel('Wallet address').fill(LIGHTER_ADDRESS)
        await saveWallet(page)
      }
      await accounts.click()
      await page.getByRole('option', { name }).click()
      await saveWallet(page)
      await expect(walletDialog(page)).toHaveCount(0)
    }

    // The other chart on the same wallet joins that session: no second request.
    await chooseAccount(PANEL_B, 'Sub-account · #42')
    await expectWallet(page, PANEL_B, /#42/)
    expect(tradeRequests(42)).toBe(1)

    // Another account on one chart loads that account and leaves the other alone.
    await chooseAccount(PANEL_B, 'Master account · #7')
    await expect.poll(() => tradeRequests(7)).toBe(1)
    expect(tradeRequests(42)).toBe(1)
    await expectWallet(page, PANEL_A, /#42/)

    // A chart in another workspace still has its own (default) wallet.
    await page.getByRole('button', { name: 'Workspace 2' }).click()
    await expect(page.getByTestId('btc-perp-chart')).toHaveCount(1)
    await expectWallet(page, PANEL_C, /Example wallet/)

    // Both selections survive a reload and load once each.
    await page.reload()
    await page.getByRole('button', { name: 'Workspace 1' }).click()
    await expectWallet(page, PANEL_A, /Lighter · 0xaaaa…3333 · #42/)
    await expectWallet(page, PANEL_B, /Lighter · 0xaaaa…3333 · #7/)
    await expect.poll(() => [tradeRequests(42), tradeRequests(7)]).toEqual([2, 2])
  })

  test('requests the new wallet history immediately on address and exchange switches', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const hyperliquidFills: string[] = []
    await page.addInitScript(seedWorkspace(false))
    await mockBackend(page, hyperliquidFills)
    const lighter: LighterState = {
      accounts: [{ index: 7 }],
      tradesByAccount: { '7': ['7001'] },
      requests: [],
    }
    await mockLighter(page, lighter)
    await page.goto('/')

    await expect(page.getByTestId('btc-perp-chart').first()).toHaveAttribute(
      'aria-hidden',
      'false',
      { timeout: 60_000 },
    )
    // The default built-in wallet loads its history for the mounted panels.
    await expect
      .poll(() => hyperliquidFills.filter((path) => path.includes(HYPERLIQUID_ADDRESS)).length)
      .toBeGreaterThan(0)

    // Address change alone (same candle window, same interval) must refetch.
    const nextAddress = '0x222233334444555566667777888899990000aaaa'
    let popover = await openWallet(page)
    await popover.getByLabel('Wallet address').fill(nextAddress)
    await saveWallet(page)
    await expect(walletDialog(page)).toHaveCount(0)
    await expect
      .poll(() => hyperliquidFills.filter((path) => path.includes(nextAddress)).length)
      .toBeGreaterThan(0)

    // Lighter → Hyperliquid with the same range must refetch too.
    popover = await openWallet(page)
    await chooseExchange(page, 'Lighter')
    await popover.getByLabel('Wallet address').fill(LIGHTER_ADDRESS)
    await saveWallet(page)
    await expect(walletDialog(page)).toHaveCount(0)
    await expect
      .poll(() => lighter.requests.filter((url) => url.includes('/trades?')).length)
      .toBeGreaterThan(0)

    const beforeSwitchBack = hyperliquidFills.filter((path) => path.includes(nextAddress)).length
    popover = await openWallet(page)
    await chooseExchange(page, 'Hyperliquid')
    await popover.getByLabel('Wallet address').fill(nextAddress)
    await saveWallet(page)
    await expect
      .poll(() => hyperliquidFills.filter((path) => path.includes(nextAddress)).length)
      .toBeGreaterThan(beforeSwitchBack)
  })

  test('shows the Lighter empty states in the wallet dialog while markers are off', async ({
    page,
  }) => {
    await page.addInitScript(seedWorkspace(false, false))
    await mockBackend(page)
    const noAccountAddress = '0xbbbbccccddddeeeeffff00001111222233334444'
    const noPositionAddress = '0xccccddddeeeeffff000011112222333344445555'
    const lighter: LighterState = {
      accounts: [{ index: 7 }],
      tradesByAccount: { '7': [] },
      positionsByAccount: { '7': false },
      requests: [],
    }
    await page.route('https://mainnet.zklighter.elliot.ai/**', async (route) => {
      const url = new URL(route.request().url())
      const json = (body: unknown) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
      if (url.pathname === '/api/v1/account' && url.searchParams.get('by') === 'l1_address') {
        const address = url.searchParams.get('value')
        const accounts = address === noAccountAddress ? [] : lighter.accounts
        return json({
          code: 200,
          total: accounts.length,
          accounts: accounts.map((account) => ({
            code: 0,
            index: account.index,
            account_type: 0,
            l1_address: address,
            positions: [],
          })),
        })
      }
      if (url.pathname === '/api/v1/account' && url.searchParams.get('by') === 'index') {
        return json({ code: 200, accounts: [{ index: 7, l1_address: noPositionAddress, positions: [] }] })
      }
      if (url.pathname === '/api/v1/trades') {
        return json({ code: 200, next_cursor: null, trades: [] })
      }
      return route.fulfill({ status: 404, body: 'not mocked' })
    })
    await page.goto('/')

    // A wallet without a Lighter account: the menu stays open and explains it.
    let popover = await openWallet(page)
    await chooseExchange(page, 'Lighter')
    await popover.getByLabel('Wallet address').fill(noAccountAddress)
    await saveWallet(page)
    await expect(walletDialog(page)).toBeVisible()
    await expect(popover.getByText(/No Lighter account is associated with this address/)).toBeVisible()
    await popover.getByRole('button', { name: 'Use wallet anyway' }).click()
    await expect(walletDialog(page)).toHaveCount(0)
    await expectWallet(page, PANEL_A, /Lighter · 0xbbbb…4444/)

    // An account with no open BTC position reports it while the menu is open.
    popover = await openWallet(page)
    await popover.getByLabel('Wallet address').fill(noPositionAddress)
    await saveWallet(page)
    await expect(walletDialog(page)).toHaveCount(0)
    popover = await openWallet(page)
    await expect(popover.getByText(/No open BTC position on this account/)).toBeVisible()
  })

  test('asks for the fills again when loading candles stopped the first request', async ({
    page,
  }) => {
    await page.addInitScript(seedWorkspace(false))
    await mockBackend(page)
    // No older candles: a longer range would start a request of its own.
    await page.route(/\/klines\/history/, (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ exchange: 'binance', symbol: 'BTCUSDT', interval: INTERVAL, candles: [] }),
      }),
    )
    // Slow enough that the chart applies its history while the fills are still on their way.
    await page.route(/\/fills\/by-time/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600))
      await route.fallback().catch(() => {})
    })
    await page.goto('/')
    const notices = page.getByTestId('chart-notices')
    await expect(notices).toHaveCount(2)
    await expect(notices.first()).toContainText('no BTC fills in this range')
  })

  test('says on the chart why markers are missing', async ({ page }) => {
    await page.addInitScript(seedWorkspace(false))
    await mockBackend(page)
    const lighter: LighterState = {
      accounts: [{ index: 7 }],
      tradesByAccount: { '7': [] },
      requests: [],
    }
    await mockLighter(page, lighter)
    const panel = (id: string) => page.locator('.react-grid-item', { has: page.locator(`[data-panel-id="${id}"]`) })
    const notices = (id: string) => panel(id).getByTestId('chart-notices')
    const empty = 'Position Markers: no BTC fills in this range'

    // A Hyperliquid wallet with no BTC fill at all, on both charts.
    await page.goto('/')
    await expect(notices(PANEL_A)).toContainText(empty)
    await expect(notices(PANEL_B)).toContainText(empty)

    // A wallet with too many fills: what is missing, not "the most recent 2000".
    const fill = {
      coin: 'BTC',
      price: 80_000,
      size: 1,
      side: 'B',
      time: (NOW_SECONDS - 3600) * 1000,
      tid: 1,
    }
    let fills: object[] = [fill]
    await page.route(/\/fills\/by-time/, (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          address: HYPERLIQUID_ADDRESS,
          fills,
          count: fills.length,
          truncated: true,
          complete: false,
          loaded_until: fill.time,
        }),
      }),
    )
    await page.reload()
    await expect(notices(PANEL_A)).toContainText(/some can be missing after .*too many fills/)
    fills = []
    await page.reload()
    await expect(notices(PANEL_A)).toContainText(/no BTC fills found, but this wallet has too many/)

    // The same for Lighter, until the wallet trades BTC.
    await page.evaluate(
      ([key, id, address]) =>
        localStorage.setItem(
          key,
          JSON.stringify({ [id]: { exchange: 'lighter', address, lighterAccountIndex: null } }),
        ),
      [WALLET_STORAGE_KEY, PANEL_A, LIGHTER_ADDRESS],
    )
    await page.reload()
    await expect(notices(PANEL_A)).toContainText(empty)
    lighter.tradesByAccount['7'] = ['7001']
    await page.reload()
    await expect.poll(() => lighter.requests.filter((url) => url.includes('/trades?')).length).toBeGreaterThan(1)
    await expect(page.locator(`[data-panel-id="${PANEL_A}"]`)).toHaveAttribute('aria-hidden', 'false')
    await expect(panel(PANEL_A).getByText(/Position Markers:/)).toHaveCount(0)
  })

  test('ignores a delayed BTC-position result for a previously selected account', async ({
    page,
  }) => {
    await page.addInitScript(seedWorkspace(false, false))
    await mockBackend(page)
    const address = '0xddddccccbbbbaaaa999988887777666655554444'
    const positionRequests: number[] = []
    await page.route('https://mainnet.zklighter.elliot.ai/**', async (route) => {
      const url = new URL(route.request().url())
      const json = (body: unknown) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
      if (url.pathname === '/api/v1/account' && url.searchParams.get('by') === 'l1_address') {
        return json({
          code: 200,
          total: 2,
          accounts: [
            { code: 0, index: 11, account_type: 0, l1_address: address, positions: [] },
            { code: 0, index: 22, account_type: 1, l1_address: address, positions: [] },
          ],
        })
      }
      if (url.pathname === '/api/v1/account' && url.searchParams.get('by') === 'index') {
        const accountIndex = Number(url.searchParams.get('value'))
        positionRequests.push(accountIndex)
        // A slow answer for account #11 (no position) vs an immediate answer for #22.
        if (accountIndex === 11) await new Promise((resolve) => setTimeout(resolve, 900))
        return json({
          code: 200,
          accounts: [
            {
              code: 0,
              index: accountIndex,
              l1_address: address,
              positions:
                accountIndex === 22
                  ? [{ symbol: 'BTC', sign: 1, position: '0.5', avg_entry_price: '56000' }]
                  : [],
            },
          ],
        })
      }
      if (url.pathname === '/api/v1/trades') {
        return json({ code: 200, next_cursor: null, trades: [] })
      }
      return route.fulfill({ status: 404, body: 'not mocked' })
    })
    await page.goto('/')
    const popover = await openWallet(page)
    await chooseExchange(page, 'Lighter')
    await popover.getByLabel('Wallet address').fill(address)
    await saveWallet(page)
    const accountSelect = popover.getByRole('combobox', { name: 'Lighter account' })
    await expect(accountSelect).toBeVisible()

    // Select the slow, position-less account, then the fast account with a position.
    await accountSelect.click()
    await page.getByRole('option', { name: 'Master account · #11' }).click()
    await accountSelect.click()
    await page.getByRole('option', { name: 'Sub-account · #22' }).click()

    // The late #11 answer must not label account #22 as position-less or failed.
    await page.waitForTimeout(1_400)
    expect(positionRequests.slice(0, 2)).toEqual([11, 22])
    await expect(popover.getByText(/No open BTC position on this account/)).toHaveCount(0)
    await expect(popover.getByText(/Could not read the Bitcoin position/)).toHaveCount(0)

    // The check still reports the truth for the account that is actually selected.
    await accountSelect.click()
    await page.getByRole('option', { name: 'Master account · #11' }).click()
    await expect(popover.getByText(/No open BTC position on this account/)).toBeVisible()
  })

  test('keeps the wallet control reachable at a narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.addInitScript(seedWorkspace(false))
    await mockBackend(page)
    await page.goto('/')

    const trigger = settingsTrigger(page)
    await expect(trigger).toBeVisible()
    const box = await trigger.boundingBox()
    expect(box).not.toBeNull()
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(375)
    const popoverBox = await (await openWallet(page)).boundingBox()
    expect(popoverBox).not.toBeNull()
    expect((popoverBox?.x ?? 0) >= 0).toBe(true)
    expect((popoverBox?.y ?? 0) >= 0).toBe(true)
  })
})
