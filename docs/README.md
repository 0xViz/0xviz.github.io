# Documentation

Guides for building and extending the 0xViz market research workspace canvas.

## Start here

| Guide | What it covers |
|-------|----------------|
| [USAGE.md](./USAGE.md) | **Using the app:** panels, chart, backup, shortcuts |
| [../README.md](../README.md) | Product overview, quick start, custom widget path |
| [WIDGET-STANDARD.md](./WIDGET-STANDARD.md) | Normative widget rules (registry, data, states, DoD) |
| [WIDGET-GUIDE.md](./WIDGET-GUIDE.md) | How-to: add widgets, wire data |
| [CHART-OBJECT-STANDARD.md](./CHART-OBJECT-STANDARD.md) | Normative chart tool / indicator rules: capability matrix, color picker, mouse, settings, persistence, primitive redraw lifecycle, performance/cost contracts, feature parity |
| [CHART-PERFORMANCE-AUDIT.md](./CHART-PERFORMANCE-AUDIT.md) | Per-object performance inventory and audit: what each chart object costs today, measured evidence, unmeasured risks and follow-up register |
| [MARKETLENS-LIQUIDATION-LEVELS.md](./MARKETLENS-LIQUIDATION-LEVELS.md) | Live **price-level** profiles: Liquidation Levels plus the stop-loss / take-profit trigger-order profiles, their MarketLens Hyperliquid L4 sources and protocol (incl. verified TPSL semantics), rendering/cost contract, settings/persistence, and the PR #279 shared-module convergence note |
| [../templates/widget/README.md](../templates/widget/README.md) | Copy-paste starter panel + registry snippet |
| [THEME-GUIDE.md](./THEME-GUIDE.md) | Color themes, shadcn tokens, shell rules |
| [../backend/README.md](../backend/README.md) | FastAPI + DuckDB API, streams, KPI, time range |
| [NEXT-STEPS.md](./NEXT-STEPS.md) | Roadmap — done vs remaining |
| [MARKETLENS-LIQUIDATIONS-DEMO.md](./MARKETLENS-LIQUIDATIONS-DEMO.md) | Standalone experiment: live BTC liquidation-price liquidity ladder from the public MarketLens L4 stream |
| [../AGENTS.md](../AGENTS.md) | Architecture + AI agent conventions |
| [../.agents/WORKFLOW.md](../.agents/WORKFLOW.md) | Agent-independent development lifecycle, including mandatory post-merge preview cleanup |
| [DEPLOY.md](./DEPLOY.md) | **Mac = development, VPS = production.** Artifact deploy on merge, one-step rollback, backend restart rules and the no-build-on-the-VPS rule (Issue #333) |
| [../.agents/runtimes/pi.md](../.agents/runtimes/pi.md) | Pi runtime adapter: Mac development machine, why the VPS worktree slots are retired, and the `deck-role` launcher status |
| [../.agents/runtimes/hostinger-pargali.md](../.agents/runtimes/hostinger-pargali.md) | Hostinger production-only adapter: what runs on the VPS, the artifact publish/rollback convention, and the retired per-PR preview mechanism |
| [PRODUCT-POSITIONING.md](./PRODUCT-POSITIONING.md) | Product positioning + UX direction |

## AI-assisted development

The project's development process is **agent and model independent**. See:

- [Development workflow](../.agents/WORKFLOW.md) — Issue → Coder → PR → independent review → user-only merge
- [Role contracts](../.agents/roles/) — Orchestrator, Coder, Reviewer, on-demand Principal Engineer
- [AGENTS.md](../AGENTS.md) — project architecture, conventions, verification and skills

Runtime adapters configure how a particular agent tool loads these rules; the shared workflow is not tied to a specific provider.

## Browser regression tests (e2e)

`npm run test:e2e` runs **locally on the Mac** only (Playwright starts its own
Vite dev server on `57421`). There is no hosted PR preview: the VPS is
production-only and the reserved `/previews/*` prefix is retired, answering
`410` (Issue #333). Pixel/geometry assertions are calibrated against the Linux
baseline recorded on a Linux host — no workflow runs e2e, and Playwright is
never run on the VPS; platform-sensitive rasterisation lives in one shared helper,
[`e2e/platformTolerances.ts`](../e2e/platformTolerances.ts), whose Linux branch
keeps the original values and whose macOS branch names the measured difference
(for example, macOS text antialiasing makes an edge pixel the modal exact RGBA
instead of the glyph core). Any new platform difference belongs there with its
measured values; never widen a Linux tolerance to make another platform pass.

## Typical workflows

**Build a workspace** (for users: [USAGE.md](./USAGE.md))

1. Add a widget: Notes, Market Times, Stat Card, BTC 15m Odds, BTC 15m Watchlist, BTC 15m Cheapest Pair, BTC 15m Up vs Down, BTC 15m Orderbook, 15min Countdown, 15min Binary Wide, 15min Binary Zoom, **Perp Chart**
2. Use the dropdowns in the Perp Chart header for exchange, interval, indicators and tools
3. Drag, resize, stack panels — layout persists in `localStorage`
4. Scroll the workspace when content extends below the viewport; jump to screens 1–9 with `m` then `1`–`9`, or use the **Screen Lock** button in the right-side bar to pin the workspace to the active screen (see [README](../README.md#workspace-navigation))

**Create a reusable widget**

- Register template → `widgets/registry/definitions.tsx` + panel component ([WIDGET-GUIDE](./WIDGET-GUIDE.md)); `panels.ts` derives catalog and instance helpers
- Port from another project → libs in `src/lib/`, body in `*Panel.tsx`, one registry entry
- New theme → `index.css` + `themeStorage.ts` ([THEME-GUIDE](./THEME-GUIDE.md))
- New API endpoint → `backend/app/` ([backend README](../backend/README.md))

## Widgets at a glance

| Widget | Live data | Notes |
|--------|-----------|-------|
| Notes | localStorage | Markdown edit + preview |
| Market Times | — | Exchange sessions, open/close countdown |
| Stat Card | — | BTC price, 24h change and the last hour, read from the exchange |
| BTC 15m Odds | — | Up and Down price, time left and the course of this round of the 15-minute BTC market that is open now, on the market chosen in its header: Polymarket, Lighter, Outfox or Outcome |
| BTC 15m Watchlist | — | The open 15-minute BTC markets of Polymarket, Lighter and Hyperliquid (Outfox, Outcome): Up and Down price, spread, target and time left |
| BTC 15m Cheapest Pair | — | The cheapest Up and the cheapest Down across the markets that always end alike, against the 100¢ one of them pays |
| BTC 15m Up vs Down | — | One bar per open 15-minute BTC market: the price of Up and of Down |
| BTC 15m Orderbook | — | Buyers and sellers of the 15-minute BTC market chosen in its header, for Up or Down, and the average price of an order of the size you enter |
| 15min Countdown | — | Time left in the 15-minute round, as an orange poster |
| 15min Binary Zoom | Same as 15min Binary Wide | The last 2¼ minutes of 15min Binary Wide in one fixed window, with the candle of the round always in view |
| 15min Binary Heat | Same as 15min Binary Wide | 15min Binary Zoom with take profits, liquidations and stop losses at every price, as a heat map |
| 15min Binary Wide | Trades and candles straight from Binance USD-M or Hyperliquid; stored Binance liquidations like the Perp Chart | BTC price against the opening price of the current 15-minute round, the time left and five Perp Chart indicators with their settings |
| Perp Chart | REST klines + WebSocket straight from the exchange (Binance USD-M / Hyperliquid); Position Markers from the chart's own Hyperliquid/Lighter wallet; opt-in live Liquidation Levels from MarketLens Hyperliquid L4 | Candles, indicators, rolling VWAP overlays, FRVP / rectangle / line / anchored VWAP tools, Entry/Close markers, open-position liquidation-price profile |
