# Current State Assessment · 0xViz at `7ec3886`

**0xViz · Product Evolution · 2/4 · Record CS-20270101-01** · [Method](templates/02-CURRENT-STATE.md) · [Vision](PRODUCT-VISION.md) · [Gap analysis](GAP-ANALYSIS.md)

> What does this version do, how does it work and what evidence supports each claim?

> **Snapshot of `7ec3886`, not of the current `main`.** For what changed since then and for the current status, see [Where work stands](../NEXT-STEPS.md#where-work-stands).

**Status: interim, scope of this pass complete · revision 4.** Revisions 2 to 4 (2027-01-01) correct timestamps, evidence states, M10, the Playwright viewport description and the remaining verification claims after two independent reviews; see [Revision history](#revision-history). This record describes the source, local build and published site at one revision. It sets no priority, grants no authority for further work and makes no launch decision. Only the [launch audit](../audit/README.md) determines readiness. Browser-level behavior that this pass could not exercise is marked `UNVERIFIED` with the next step.

## 01 Assessment Scope

| Field | Record |
|---|---|
| Assessment | CS-20270101-01 · revision 1 written 2027-01-01 02:20–02:34 UTC (committed 02:34:25 UTC) · revision 2 on 2027-01-01 02:46–02:49 UTC · revision 3 on 03:04–03:06 UTC (committed 03:05:44) · revision 4 on 08:10–08:11 UTC (review follow-up) · prepared by an AI agent for the project owner |
| Authority | Owner instruction of 2027-01-01: document the current state and gap analysis for candidate `7ec3886`. Install, build, tests, Playwright and local preview allowed in an isolated environment. Live site observation only. No application changes. Public documents only on GitHub; sensitive findings stay in the private audit record. |
| Source | [0xViz/0xviz.github.io](https://github.com/0xViz/0xviz.github.io) · `7ec38867e17da381c7ab9537912b4ba7e3280a99` · `main` (merge of PR #312, 2027-01-01T02:06:26Z) · no local changes |
| Vision | [PRODUCT-VISION.md](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/docs/product/PRODUCT-VISION.md) at the same revision · all sections |
| Scope | First visitor, returning user and developer paths from [PROJECT-CONTEXT](../audit/foundation/PROJECT-CONTEXT.md#1-three-perspectives). All 13 registered widgets, workspace system, data paths, extension path, documentation and agent guidance. |
| Limits | Playwright could not run because the assessment environment blocks browser downloads. A local preview was served but could not be opened in a browser. The live site was opened in one cloud browser with an unknown network region. Git history was not scanned (shallow clone). The optional relay was not started. |

| Target | Identity | Conditions | Evidence and boundary |
|---|---|---|---|
| Source | `7ec3886` | Repository files listed in sections 04–13 | E-001 |
| Local build | `npm ci` and `npm run build` at `7ec3886` | Linux container running as root, Node.js 22.24.0 and 24.24.0, Python 3.13.18 and 3.12.3 | E-004 to E-009, E-014, E-015 |
| Browser | [0xviz.github.io](https://0xviz.github.io/) | Chromium-based cloud browser shared by this project's sessions, UTC time zone, 1440 × 813 window, 2027-01-01 02:22–02:26 UTC. The browser's earlier site storage for 0xviz.github.io was not inspected, so an empty first-visit profile is not confirmed. | E-010 to E-013. One network location only. |
| Published revision | Pages run [53073512100](https://github.com/0xViz/0xviz.github.io/actions/runs/53073512100) | Live verification step passed at 02:07:22 UTC | E-003, E-013 |
| Providers | Binance USD-M, Hyperliquid, Lighter, Polymarket, Outfox, Outcome | Direct browser reads, default `direct` mode | E-010 to E-012. Availability can depend on the visitor's network. |
| GitHub records | Repository settings visible to the assessor, workflow runs, PRs #308–#312 | Read 2027-01-01 02:21–02:24 UTC | E-002, E-003, E-017 |

### Evidence

| Evidence | Claim | Target, conditions and UTC | Source or reproduction | Observed result and limit |
|---|---|---|---|---|
| E-001 | Source structure and documented behavior | `7ec3886`, 02:20–02:34, rechecked 02:46–02:49 | Files linked in each section | Establishes structure and intent, not runtime behavior. |
| E-002 | CI passed on the candidate | PR checks, push of `7ec3886`, 02:06 | [Actions history](https://github.com/0xViz/0xviz.github.io/actions/workflows/pr-checks.yml) | Success. The workflow runs build, lint, unit, deploy-script and backend tests. It runs no Playwright. |
| E-003 | The candidate is published | Pages run 53073512100, 02:07:22 | [Run](https://github.com/0xViz/0xviz.github.io/actions/runs/53073512100) | "Live production deployment verified … 2 generated asset(s) match this build." Valid at that time. |
| E-004 | Clean install, build and lint | Local, Node 22.24.0, 02:21:10–02:22:14; repeated on Node 24.24.0 in a clean worktree, 02:46:08–02:46:31 | `npm ci`, `npm run build`, `npm run lint` | All exit 0 on both versions, with identical `dist/index.html` (SHA-256 `780e8e09…`). `npm ci` reports 0 vulnerabilities. Build warns that one JavaScript chunk is 1.55 MB (468 kB gzip). |
| E-005 | Unit tests pass | Local, Node 22.24.0, 02:22:14–02:22:30 | `test:market`, `test:ui`, `test:navigation`, `test:liquidations` | 1,989 + 295 + 56 + 77 = 2,417 tests, 0 failures. Every unit test file in the repository belongs to one of these scripts. |
| E-006 | Same on the CI Node version | Local, Node 24.24.0, 02:25:11–02:25:27 | `test:market`, `test:ui`, `test:navigation` | 1,989 + 295 + 56, 0 failures. |
| E-007 | Backend tests pass | Local, Python 3.13.18 at 02:23:45–02:23:49; Python 3.12.3 (the CI version) at 02:47:23–02:47:27 | `python -m unittest discover -s tests` in `backend/` | 299 tests OK on both. Requirements are lower-bound only, so installed versions can differ from CI (this run resolved fastapi 0.170.9, duckdb 2.0.1). |
| E-008 | Deployment script fixture passes | Local, Node 24, non-root user, 02:24:52–02:25:08 (root run 02:24:00–02:24:27) | `npm run test:deploy` | 198 passed, 0 failed. As root, 2 checks fail because a read-only directory cannot block root. This is an environment effect. CI runs as a normal user and passed. |
| E-009 | Browser test suite | Local, 02:24:28–02:24:31 | `npx playwright install chromium` | `NOT RUN`. The environment blocks the browser download. No e2e result exists for this candidate locally or in CI. |
| E-010 | First load of the published site | Live, 02:22:33–02:22:47 | Open the site in the project's cloud browser | Workspace 1 opens with Perp Chart and Notes with sample text, which matches the defaults in source; earlier storage in that browser was not ruled out. The chart shows "Could not load data · Binance could not be reached" and retries. After switching the chart to `HL`, Hyperliquid candles load and the screen-reader summary reports the last price. The Binance cause was not identified. |
| E-011 | Add widget lists the registry | Live, 02:22:56 | Open **Add widget** | 13 entries matching the registry in the same order. |
| E-012 | BTC 15m Watchlist | Live, 02:23:05–02:23:19 | Add the panel and wait about 14 seconds | Outfox (two series) and Outcome rows show prices, volume, target and trend. Polymarket and Lighter rows stay at "–" (Lighter shows a target only). Cause not identified. |
| E-013 | The live site serves the local build's stylesheet name | Live, 02:25:52 | Request the content-hashed stylesheet name produced by the local build | The site serves `index-DUQFBvNx.css`. Vite derives the name from the content, which supports E-003, but the bytes and the JavaScript asset were not compared in this pass. |
| E-014 | Local preview serves the build | Local, 02:25:46 | `vite preview` on a local port, HTTP requests only | Index and both assets return 200. No browser interaction was possible. |
| E-015 | The widget starter compiles | Local scratch copy, discarded, 02:26:47 | Follow [templates/widget](../../templates/widget/README.md) steps 1–4, then build, lint and `test:ui` | Build, lint and 295 UI tests pass. One new file and 14 added lines in the registry. Runtime behavior `UNVERIFIED`. |
| E-016 | Runtime dependency licenses | `package-lock.json`, re-run with timestamp 02:46:37 | Count licenses of non-dev packages | MIT 414, ISC 18, MPL-2.0 24 (build tooling), Apache-2.0 9, OFL-1.1 9 (fonts), BSD 10, other 6. Legal review belongs to audit area A10. |
| E-017 | Repository presentation | GitHub API, 02:21–02:22 | Repository metadata and community profile | Public, MIT, homepage set, 0 open issues, Discussions off, private vulnerability reporting on. Community profile lists README, license, contributing guide and PR template; no code of conduct. Description: "Browser-first, open-source workspace for live BTC charts and crypto market data." |
| E-018 | Search for vision features | `src/` and `backend/app/` at `7ec3886`, re-run with timestamp 02:46:37; positions and PnL search 02:47:01 | Case-insensitive search for MCP, dynamic `import(`, widget file loading, panel links, broadcast channels and permission declarations; separately for position and PnL field names | No matches, except file inputs for backup restore and Notes, and one comment stating that no trading permission is involved. Position and PnL fields are parsed in the Lighter and Hyperliquid account modules but no component displays them. A third search at 03:04:10 found no wallet signing, key handling, order placement or CSV export code in `src/` or `backend/app/`, and showed that the countdown and Market Times modules import no market or network code. Supports the absence claims in sections 03 and 07 within that boundary. |

## 02 Product Overview

- **One sentence** — A public web app, opened without an account, in which people arrange BTC-focused market panels, notes and timers on several local workspaces and read public market and account data directly from crypto venues (as documented; CAP-001, CAP-003, CAP-006). This pass observed opening the app and Hyperliquid market data only.
- **First visit** — By source, Workspace 1 opens with Perp Chart (Binance, 1m) and Notes with sample text; the cloud-browser observation matched this (E-010). From the assessment network the default Binance chart did not load, while Hyperliquid did (E-010).
- **Return visit** — Layouts, panels, settings, drawings and notes persist in `localStorage` under `0xdeck-*` keys and restore on reload. A full backup file can move everything to another browser and replaces the destination's data (CAP-010). Browser-level reload was not re-observed in this pass.
- **Developer** — Source-based extension: write a panel component, add one `WidgetDefinition` entry, rebuild (CAP-022). There is no runtime import, MCP server or widget library.
- **Boundaries** — No account, sign-in, wallet connection, signing or order routing. Public Hyperliquid or Lighter addresses can be entered for read-only markers. Historical Binance liquidations come from a separately hosted recording service inherited from 0xDeck (CAP-020).

## 03 Feature Inventory

Verification states follow the [method](templates/02-CURRENT-STATE.md#evidence). "Unit" means automated tests in the repository passed at this revision (E-005, E-006). No browser-level automation ran for this candidate (E-009).

| ID | Task and outcome | Entry point | Record | State |
|---|---|---|---|---|
| CAP-001 | Open the app without install, account or wallet | [0xviz.github.io](https://0xviz.github.io/) | E-003, E-010 | `VERIFIED` (one network) |
| CAP-002 | First workspace opens with Perp Chart and Notes | [`DEFAULT_ACTIVE_PANELS`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/panels.ts#L41) | E-001, E-010 | Source `VERIFIED`; browser observation consistent, empty-profile first visit `UNVERIFIED` |
| CAP-003 | Add any of 13 built-in widgets from **Add widget** | [Registry](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/widgets/registry/definitions.tsx#L21-L268) | E-001, E-011 | Menu listing `VERIFIED` (E-011). Adding through the menu observed for one widget only (BTC 15m Watchlist, E-012); the other 12 `UNVERIFIED`. Perp Chart was the default panel, not added from the menu. |
| CAP-004 | Add several instances with separate IDs, settings and positions | [`panels.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/panels.ts), [`clonePanel.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/clonePanel.ts) | E-001, E-005 | Unit tests pass; browser `UNVERIFIED` |
| CAP-005 | Drag, resize, overlap, keyboard arrange, fill a screen, reopen a closed panel | [`App.tsx`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/App.tsx), `src/lib/{arrangePanel,fillScreen,placePanel,closedPanels,panelStack}.ts` | E-001, E-005 | Unit tests pass; browser `UNVERIFIED` |
| CAP-006 | Create, name, switch, delete and restore workspaces; per-tab active workspace; two-tab merge | [`workspaceModel.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/workspaceModel.ts), [`workspaceStorage.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/workspaceStorage.ts) | E-001, E-005 | Unit tests pass; browser and two-tab `UNVERIFIED` |
| CAP-007 | Jump between nine screens (`m` + digit, I–V buttons) and lock a screen | [`screenNavigationShortcuts.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/screenNavigationShortcuts.ts) | E-005 (56 tests), E-010 (controls present) | Unit tests pass; interaction `UNVERIFIED` |
| CAP-008 | Choose one of 17 themes or create a custom theme | `src/index.css`, [`customThemes.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/customThemes.ts) | E-001, E-005 | Unit tests pass; browser `UNVERIFIED` |
| CAP-009 | Write Markdown notes shared by the Notes panels of one workspace | [`NotesPanel.tsx`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/NotesPanel.tsx), [`notesSession.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/notesSession.ts) | E-005, E-010 (sample notes render) | Unit tests pass; save and reload `UNVERIFIED` |
| CAP-010 | Download a full backup and restore it, replacing the destination's data | [`BackupMenu.tsx`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/BackupMenu.tsx), [`appBackup.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/appBackup.ts) | E-001, E-005 | Unit tests pass; browser transfer `UNVERIFIED` |
| CAP-011/a | Perp Chart with Binance USD-M `BTCUSDT` candles (default) | [`binanceKlinesDirect.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/binanceKlinesDirect.ts), [`directKlineStream.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/directKlineStream.ts) | E-005, E-010 | `UNVERIFIED`. The live chart failed to load from the assessment network and showed a retry state. |
| CAP-011/b | Perp Chart with Hyperliquid `BTC` candles | [`hyperliquidKlinesDirect.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/hyperliquidKlinesDirect.ts) | E-010 | Partly `VERIFIED`: on one network, the 1m interval loaded about seven hours of history and the screen-reader summary's last price changed three times in about 45 seconds (E-010). Price values were not compared with Hyperliquid. Other intervals, scroll-back, the 5,000-candle limit and reconnect `UNVERIFIED`. |
| CAP-012 | Indicators: 3 EMA, 2 EMA, RSI, session VWAPs, Rolling VWAP instances, Rolling VWAP distance, Aggregated Liquidations, Liquidation, Stop Loss and Take Profit Levels | [`indicators.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/indicators.ts), [Chart object standard](../CHART-OBJECT-STANDARD.md) | E-005 (1,989 market tests) | Unit tests pass; rendering and provider data `UNVERIFIED` |
| CAP-013 | Drawing tools: Fixed Range Volume Profile, Rectangle, Line, Anchored VWAP; undo; persistence | `src/market/*{ChartTool,Instances,Interaction}*.ts` | E-005 | Unit tests pass; browser `UNVERIFIED` |
| CAP-014 | Read-only Entry and Close markers for a public Hyperliquid or Lighter address, per panel | [`positionWallet.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/positionWallet.ts), [`hyperliquidFills.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/hyperliquidFills.ts), [`lighterFills.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/lighterFills.ts) | E-005 | Unit tests pass; live fills `UNVERIFIED` |
| CAP-015 | Stat Card: BTC perpetual price, 24h change and 1h line from Binance, Lighter or Hyperliquid | [`perpTicker.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/perpTicker.ts) | E-005 | Unit tests pass; live `UNVERIFIED` |
| CAP-016 | BTC 15m Watchlist, Odds, Cheapest Pair, Up vs Down and Orderbook across five markets | [`btc15mWatchlistFeed.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/btc15mWatchlistFeed.ts), [`btc15mMarkets.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/btc15mMarkets.ts) | E-005, E-012 | Partly `VERIFIED`: the Watchlist filled its rows for three Hyperliquid-based series (E-012); values were not compared with the providers. Polymarket and Lighter `UNVERIFIED` (no data from the assessment network); the other four panels `UNVERIFIED` |
| CAP-017 | 15min Countdown and Market Times from the local clock | [`countdownPoster.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/countdownPoster.ts), [`marketSessions.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/lib/marketSessions.ts) | E-005 | Unit tests pass for the countdown (`countdownPoster.test.ts`); Market Times has no unit tests; browser `UNVERIFIED` |
| CAP-018 | 15min Binary Wide and Zoom: trade line against the round's opening price with strips, volume profile and level lanes | [`BinaryWidePanel.tsx`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/BinaryWidePanel.tsx), `src/lib/binary*.ts` | E-005 | Unit tests pass; browser `UNVERIFIED` |
| CAP-019 | Widget Button opens a searchable gallery and places the chosen widget nearby | [`WidgetGallery.tsx`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/WidgetGallery.tsx) | E-005, E-011 | Unit tests pass for the placement helper (`placePanel.test.ts`); the gallery itself has no unit test; browser `UNVERIFIED` |
| CAP-020 | Stored Binance liquidation history from a separate recording host; new events from Binance directly | [`liquidationsSource.ts`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/market/liquidationsSource.ts) | E-001 | `UNVERIFIED` (host availability and coverage not checked) |
| CAP-021 | Optional FastAPI relay and API (`VITE_MARKET_DATA_SOURCE=relay`) | [`backend/README.md`](../../backend/README.md) | E-007 | Backend unit tests pass on Python 3.12 and 3.13; relay end to end `NOT_INSPECTED` |
| CAP-022 | Add a widget in source from the starter template | [templates/widget](../../templates/widget/README.md) | E-015 | Build-level `VERIFIED`; browser `UNVERIFIED` |
| CAP-023 | Run the commands of the PR checks locally: install, build, lint, unit, deploy-fixture and backend tests | [CONTRIBUTING](../../CONTRIBUTING.md#automated-checks) | E-004 to E-008 | `VERIFIED` on Node 24 and Python 3.12. Browser tests are a separate targeted check and were `NOT RUN` (E-009). |
| CAP-024 | CI checks and Pages deployment with live verification | [`pr-checks.yml`](../../.github/workflows/pr-checks.yml), [`pages.yml`](../../.github/workflows/pages.yml) | E-002, E-003 | `VERIFIED` |
| CAP-025 | Contributor and agent guidance: AGENTS.md, documentation index, templates, audit package | [AGENTS.md](../../AGENTS.md), [docs/README.md](../README.md) | E-001 | Present. The independent handoff rehearsal (A14-008) is `NOT_INSPECTED`. |
| CAP-026 | Hidden chart summary for screen readers | [`ChartTextSummary.tsx`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/src/ChartTextSummary.tsx) | E-010 | `VERIFIED` that the summary text is present in the accessibility tree and updates ("No price yet" → "Last price … USD", E-010); screen-reader output and wider accessibility `NOT_INSPECTED` |

### Map both directions

| Vision reference and behavior | Decision type | Related CAPs | Evidence or question |
|---|---|---|---|
| Approved priorities · launch readiness | approved | CAP-023, CAP-024 | This record is its first input. |
| Approved priorities · roadmap on GitHub before announcement | approved | — | [NEXT-STEPS at `7ec3886`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/docs/NEXT-STEPS.md) still names `efedbdb` as baseline and lists no `Ready` task. |
| Agent-First Repository · six principles | approved | CAP-025 | Rehearsal pending (A14-008). |
| First visit · empty canvas with three paths | approved | CAP-002, CAP-003 | Current default is a populated workspace with one path (built-in widgets). E-010, E-011 |
| Build with AI · MCP connection and import | approved | none | Search record E-018: no match |
| Open Data · four principles | approved | CAP-011, CAP-012, CAP-014, CAP-016, CAP-020 | Sources are labeled in menus and docs. No raw-data access or export found (E-018). |
| Browser use without sign-in | approved | CAP-001, CAP-014 | Opening `VERIFIED` on one network; arranging and address markers `UNVERIFIED` |
| Official support boundaries | approved | CAP-014 | No order routing, wallet connection or key handling found in source. |
| Local-first storage and ownership | approved | CAP-006, CAP-009, CAP-010 | Storage and backup present. Self-hosting depends on an external liquidation host for history. |
| Markets and sources · connectors declare instruments | approved (design proposal for labels) | CAP-011, CAP-015, CAP-016 | Providers are wired per module. BTC instruments only. |
| From an idea to a working widget · file import | approved | CAP-022 (source only) | No runtime loading found (E-018). |
| Personal widget library | approved | CAP-004 (instances only) | No library found. |
| Widget communication | approved | none | No panel links found (E-018). |
| Permissions and isolation | approved | none | No permission model found (E-018). |
| Workspace portability and sharing | approved | CAP-010 (full backup only) | No single-workspace export. |
| AI-native workspace creation | approved | none | No match (E-018) |
| Customization hierarchy · chart as extensible widget | approved | CAP-012, CAP-013 | Extensions exist in source only. |
| Current features outside the vision | — | CAP-016, CAP-018 | BTC 15-minute prediction panels fit "crypto prediction markets" in Markets and sources. No conflict found. |

## 04 Widget Inventory

Registry, menu and [documentation table](../README.md#widgets-at-a-glance) agree on 13 widget types (E-001, E-011). `stateScope` and `data` come from the registry.

| Type and label | Purpose and CAP | How to add and configure | Data and dependencies | Source and evidence |
|---|---|---|---|---|
| `notes` · Notes | Markdown notes · CAP-009 | Add widget; tabs and preview in the panel | Local only · scope `workspace` | `NotesPanel.tsx` · E-010 |
| `market-times` · Market Times | Exchange sessions and countdowns · CAP-017 | Add widget | Local clock · `data: none` | `MarketTimesPanel.tsx` |
| `btc-perpetual-chart` · Perp Chart | Candles, indicators, tools, markers · CAP-011 to CAP-014 | Default panel; header exchange, interval, indicators, tools, gear, note | Binance USD-M or Hyperliquid candles; Lighter or Hyperliquid fills; Binance and recording-host liquidations; MarketLens L4 levels · `query-and-stream` | `BtcPerpetualChartPanel.tsx` · E-010 |
| `stat-card` · Stat Card | One live price · CAP-015 | Header exchange | Binance, Lighter or Hyperliquid, direct | `StatCardPanel.tsx` |
| `polymarket-odds-card` · BTC 15m Odds | Up and Down of one round · CAP-016 | Header market | Polymarket and watchlist feed · `data: none` (dynamic source) | `Btc15mOddsCardPanel.tsx` |
| `btc-15m-watchlist` · BTC 15m Watchlist | All open rounds · CAP-016 | No settings | Polymarket, Lighter, Hyperliquid series · `data: none` | E-012 |
| `btc-15m-cheapest-pair` · BTC 15m Cheapest Pair | Cheapest Up + Down across Chainlink-settled rounds · CAP-016 | No settings | Watchlist feed · `data: none` | `Btc15mCheapestPairPanel.tsx` |
| `btc-15m-up-down` · BTC 15m Up vs Down | Split per market · CAP-016 | No settings | Watchlist feed · `data: none` | `Btc15mUpDownPanel.tsx` |
| `btc-15m-orderbook` · BTC 15m Orderbook | Book and fill estimate · CAP-016 | Header market and side | One feed per market · `data: none` | `Btc15mOrderbookPanel.tsx` |
| `countdown-15m` · 15min Countdown | Quarter-hour poster · CAP-017 | Add widget | Local clock | `CountdownPosterPanel.tsx` |
| `binary-wide-15m` · 15min Binary Wide | Round line chart · CAP-018 | Header exchange and window | Binance or Hyperliquid trades, Binance liquidations, Polymarket price | `BinaryWidePanel.tsx` |
| `binary-zoom-15m` · 15min Binary Zoom | Fixed round window · CAP-018 | Header exchange | As Binary Wide, plus Binance spot book | `BinaryWidePanel.tsx` |
| `widget-button` · Widget Button | Gallery shortcut · CAP-019 | Bare 30 px button | None | `WidgetButtonPanel.tsx` · E-011 |

Five live panels declare `data: { kind: 'none' }`. The [widget standard](../WIDGET-STANDARD.md#data-modes) allows this for dynamic sources, so the registry's `data` field does not list every network destination.

| Type and CAP | Instances A and B | Shared state | Persistence and reopening | Evidence or limits |
|---|---|---|---|---|
| Perp Chart · CAP-004 | Own exchange, interval, indicators, drawings, wallet, viewport | One relay connection or direct feed per channel; request cache | `0xdeck-widget-*` keyed by panel ID; clone copies every key; closed panels reopen with the same ID | Source and unit tests; browser `UNVERIFIED` |
| Notes · CAP-009 | Own open tabs and active note | File contents per workspace | `0xdeck-notes:<workspaceId>` | Source and unit tests |
| BTC 15m panels · CAP-016 | Own market or side selection | One shared feed per market | Per-instance keys | Source |

## 05 Workspace System

| Scenario | Before and after | State owner | CAP and evidence |
|---|---|---|---|
| First and return visits | Empty storage → Workspace 1 with Perp Chart and Notes (source); saved state restores on load | Browser profile | CAP-002 (source; E-010 consistent); empty-profile and return visits `UNVERIFIED` in browser |
| Panel layout | Add in the first free place, drag, resize, overlap, keyboard arrange with **Done**/**Cancel**, fill screen, reopen | Workspace (lg layout always; md/sm once arranged) | CAP-005, unit tests |
| Screen and appearance | Nine screens per tab; theme global | Tab (`sessionStorage`) and browser | CAP-007, CAP-008 |
| Workspace management | Unlimited workspaces; delete keeps data for restore; last workspace cannot be deleted | Browser envelope `0xdeck-workspace` | CAP-006, unit tests |
| Two tabs | Each tab keeps its own active workspace; envelope merge keeps other tabs' workspaces; same-workspace edits are last-write-wins | Per tab; widget writes use an explicit workspace ID | CAP-006; policy in [AGENTS.md](../../AGENTS.md#architecture-read-this-first); browser `UNVERIFIED` |

## 06 Architecture Map

| Module and source | Responsibility | Input → output | Dependencies and consumers | CAP and evidence |
|---|---|---|---|---|
| `src/App.tsx` (1,059 lines) | Shell, header, grid, screens, backup and about | Registry + stored workspace → rendered panels | All widgets | CAP-002 to CAP-010 |
| `src/widgets/registry/` | Widget catalog | `WidgetDefinition[]` → menu, gallery, defaults | `panels.ts`, gallery | CAP-003, CAP-022 |
| `src/layoutStorage.ts`, `src/lib/workspace*.ts` | Workspace persistence and merge | Store ↔ envelope | App | CAP-006 |
| `src/lib/browserStorage.ts`, `appBackup.ts` | Guarded writes, backup | `0xdeck-*` keys ↔ file | All persisted state | CAP-010 |
| `src/api/client.ts`, `src/market/*Direct.ts`, `directKlineStream.ts` | Market reads | Provider REST/WebSocket → candles, fills, liquidations | Perp Chart, Stat Card, binary panels | CAP-011 to CAP-015 |
| `src/market/binanceRequest.ts` | Cross-tab Binance weight budget | Requests → gated rows | Every Binance futures read | CAP-011/a |
| `src/widgets/stream/` | Shared relay subscriptions | Channel → ref-counted socket | Relay mode | CAP-021 |
| `src/BtcPerpetualChartPanel.tsx` (6,218 lines) + `src/market/` | Chart body, indicators, tools | Candles + settings → series and primitives | Lightweight Charts 5.2 | CAP-011 to CAP-014 |
| `backend/app/` | Optional FastAPI relay, DuckDB datasets, liquidation recorder | Provider → API routes | Relay mode, recording host | CAP-020, CAP-021 |

- **Local** — Notes edit → `createNotesSession` applies the change to the stored copy → `writeStorage` → reload reads `0xdeck-notes:<workspaceId>` (source and unit tests).
- **Live** — Binance REST klines via `requestBinanceRows` → merge → chart; Binance kline WebSocket for the live candle; reconnect reloads missed candles (source). Observed: retry state when Binance is unreachable (E-010).
- **Lifecycle** — Identical reads share one request by key; relay channels are ref-counted and close after the last subscriber (`streamSubscriptionRegistry.ts`, unit tests).
- **Failure** — A failed Binance read leaves the panel in a retry state; other panels and Hyperliquid remain usable (E-010, E-012). Storage write failures surface through `StorageNotice` (source).

## 07 Modularity and Extensibility

| ID | Change | Basis | Boundary | Evidence |
|---|---|---|---|---|
| M01 | Add a widget | Actual scratch change (E-015) | Boundary: registry. One new component file and one entry in the shared registry file; no shell or core change; rebuild required | Build, lint, unit `VERIFIED`; menu and instances predicted |
| M02 | Modify a widget | Source inspection | Per-panel keys shaped `{ [panelId]: record }`; a new setting must follow the clone and theme-color conventions | AGENTS.md persistence rules; prediction |
| M03 | Remove a widget type | Source inspection | Stored instance IDs of a removed type remain in storage; behavior on load not traced | `UNVERIFIED` |
| M04 | Connect an exchange | Source inspection | Provider-specific modules for transport, symbols, tick size and history limits (`marketExchange.ts`, `*Direct.ts`); no connector contract | Prediction: core market code changes |
| M05 | Add a data type | Source inspection | New transport, parser and view per type; `data` query type accepts only `candles` | `src/widgets/data/types.ts`; prediction |
| M06 | Add an indicator | Source inspection + standard | Calculation, series plan, settings dialog, persistence key and docs all change together under the [chart object standard](../CHART-OBJECT-STANDARD.md) | Prediction |
| M07 | Add a drawing tool | Source inspection + standard | Shared hit testing, selection, color and stroke controls; tool-specific instances and storage key | Prediction |
| M08 | Reuse a component | Source inspection | Pure helpers in `src/lib/` and `src/market/` are reusable; StatTrendLine is shared by Stat Card and Odds | Example in AGENTS.md |
| M09 | Link widgets | Search (E-018) | No link mechanism; shared feeds are deduplication, not user links | `Missing` within search boundary |
| M10 | Extend without core changes | Actual change (E-015) + source inspection + search (E-018) | Partly possible. A widget extends the app without shell or core changes, through one registry edit (M01). Indicators and drawing tools need changes in the chart panel and shared market modules (M06, M07). Every extension needs a source checkout, rebuild and redeployment; no runtime loading exists. | Widget path `VERIFIED` at build level; runtime path absent within the E-018 search boundary |

## 08 Data Infrastructure

| Panel, series, CAP | Provider, instrument, unit | History and live routes | Transformation and sharing | Evidence and limits |
|---|---|---|---|---|
| Perp Chart candles · CAP-011 | Binance USD-M `BTCUSDT` or Hyperliquid `BTC`, USD | REST history + WebSocket live, direct; relay optional | Merge by time; Hyperliquid history limited to 5,000 candles per interval | E-010: Binance unreachable, Hyperliquid loads |
| Aggregated Liquidations · CAP-012 | Binance USD-M `forceOrder`, USD notional | Live from Binance; history from the recording host | Buckets per interval; labelled "· Binance data" on both exchanges | Host coverage `UNVERIFIED` |
| Liquidation, Stop Loss, Take Profit Levels · CAP-012 | MarketLens Hyperliquid L4 streams | WebSocket only | Current profile, not history | Third-party availability `UNVERIFIED` |
| Position markers · CAP-014 | Hyperliquid `userFills(ByTime)` or Lighter `/api/v1/trades` | REST pages + Hyperliquid live fills | At most one marker per side per candle; Lighter exposes about 3,000 recent trades | Unit tests; live `UNVERIFIED` |
| Stat Card · CAP-015 | Binance, Lighter or Hyperliquid ticker | Direct, also in relay mode | 24h change and 1h line | `UNVERIFIED` |
| BTC 15m panels · CAP-016 | Polymarket, Lighter, Outfox (two series), Outcome | Direct, also in relay mode | Midpoints, pair cost, contract volume | E-012 partial |
| Binary panels · CAP-018 | Binance or Hyperliquid trades, Binance spot book, Polymarket | Direct; stored round points | Round rules in `binaryRound.ts` | `UNVERIFIED` |

## 09 Chart Ecosystem

Perp Chart offers 12 indicator rows, Rolling VWAP instances and four drawing tools (CAP-012, CAP-013). The [chart object standard](../CHART-OBJECT-STANDARD.md) defines capability parity, shared controls, persistence and redraw rules; its known-gap table lists one historical item (P1 at `6544e96`) for re-verification. Account markers use the chart's own wallet, independent of the candle venue. Fills are the only account data type shown. Provider position and PnL fields are parsed in the account modules, but no component displays open positions or PnL (E-018). Marker accuracy against public fills needs audit control A07-010.

## 10 Open Data

| Principle | Answer at this revision | Evidence |
|---|---|---|
| Open Access | Public provider endpoints, no keys. History depth varies by provider (Hyperliquid 5,000 candles; Lighter about 3,000 trades). Stored liquidation history depends on one recording host. | README, E-001 |
| Transparency | Menus and docs name the data source of cross-venue series, for example "Aggregated Liquidations · Binance data". | README, USAGE |
| Verifiability | No in-app raw data view or export. A user can compare with the provider's own UI. | E-018 |
| Permissionless Access | No sign-in, wallet or signature. Some provider endpoints may be unavailable from some networks (E-010, E-012). | E-010 |

## 11 Data Ownership

| Data class and CAP | Storage and scope | Recipient and trigger | Backup, deletion and recovery | Evidence |
|---|---|---|---|---|
| Layouts, workspaces | `localStorage`, browser | None | Full backup; deleted workspaces restorable | CAP-006, CAP-010 |
| Notes | `localStorage`, workspace | None | Full backup; unreadable payloads copied aside | CAP-009 |
| Drawings and chart settings | `localStorage`, panel | None | Full backup; closed panels reopen | CAP-013 |
| Public address | `localStorage`, panel | Hyperliquid or Lighter API on lookup | Included in backup | CAP-014; USAGE warns that the provider receives the address |
| Theme and custom themes | `localStorage`, browser | None | Full backup | CAP-008 |

The backup file contains every `0xdeck-*` key, including notes and addresses. A second-profile transfer was not performed in this pass.

## 12 Developer Experience

| Path | Starting document and prerequisites | Steps and first obstacle | CAP, result and evidence |
|---|---|---|---|
| Clean install and build | CONTRIBUTING · Node.js 24, Git | `npm ci`, `npm run build`: no obstacle on Node 22 or 24; large-chunk warning | CAP-023 · E-004 |
| Unit and backend tests | CONTRIBUTING · Python 3.12 | All pass on Python 3.12 and 3.13; deploy fixture expects a non-root user | CAP-023 · E-005 to E-008 |
| First browser use | CONTRIBUTING · port 57341, network | Not exercised in a browser in this pass | E-014 |
| First widget | templates/widget | Steps 1–4 compile without extra changes | CAP-022 · E-015 |
| Browser tests | CONTRIBUTING · `npx playwright install chromium` | Needs a browser download; CI does not run the suite | E-009 |
| Contributing | CONTRIBUTING, PR and issue templates | One issue template (development task); bugs use a blank issue with a written checklist | E-017 |

## 13 Documentation Inventory

| GitHub record | Audience and question | Match to release | Missing or conflicting material |
|---|---|---|---|
| [README](../../README.md) | Visitor: what is it, how to try | Matches widget count and controls | Lists current features and labels future goals. Detail sections are long. |
| [USAGE](../USAGE.md) | User: workspace, chart, backup | Matches the Add widget menu and the Perp Chart header controls observed (E-010, E-011); other menus not observed | No supported browser and device statement. |
| [PRODUCT-POSITIONING](../PRODUCT-POSITIONING.md) | Describing the product | Matches | The GitHub description and topics emphasise "live BTC charts" and "trading" (E-017). |
| [NEXT-STEPS at `7ec3886`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/docs/NEXT-STEPS.md) | What comes next | Baseline `efedbdb`, live revision "yet to verify" | Stale baseline; no prioritized roadmap yet. |
| [AGENTS.md](../../AGENTS.md), [CONTRIBUTING](../../CONTRIBUTING.md) | Contributor and agent rules | Match workflows observed | Very detailed; agent handoff not yet rehearsed. |
| [DEPLOY](../DEPLOY.md) | Publishing | Matches Pages run E-003 | — |
| [SECURITY](../../SECURITY.md) | Private reports | Private reporting is enabled (E-017) | — |

## 14 Agent Readiness

The independent rehearsal with only the repository URL and "Pick up the next roadmap task" (A14-008) was **not performed** in this pass, as planned by the owner. Reading the records: a new agent would find NEXT-STEPS, learn that no task is `Ready`, and be told to confirm the candidate and run the current-state and gap methods. After this record and the gap analysis, the missing piece is a prioritized roadmap with task cards.

## 15 Dependencies and Limitations

| Dependency | Required for | Limit | User impact and remaining functions | Evidence |
|---|---|---|---|---|
| Binance USD-M public API | CAP-011/a default chart, liquidations, binary panels | Not reachable from the assessment network; cause unknown | Default chart shows a retry state; Hyperliquid works | E-010 |
| Hyperliquid public API | CAP-011/b, markers, 15m series | — | 1m candles and three 15m series loaded on one network; markers not observed | E-010, E-012 |
| Polymarket, Lighter APIs | CAP-016, Stat Card, markers | No data from the assessment network | Rows stay blank; others load | E-012 |
| Liquidation recording host (legacy 0xDeck) | CAP-020 history | Single host outside this repository | New liquidations still appear without it | E-001 |
| MarketLens L4 | Level indicators | Third-party service | Status dot shows stale or offline | E-001 |
| Lightweight Charts 5.2, React 19, Vite 8 | Rendering and build | One 1.55 MB JavaScript chunk | Longer first load on slow networks (not measured) | E-004 |
| Browser storage | All persistence | Quota and private modes not tested | Save warning shown on failure (source) | E-001 |

Supported browsers and devices are not documented. The Playwright configuration has one project, desktop Chromium, with a default viewport of 1440 × 900. 24 of the 64 spec files set other sizes, from 375 × 700 up to 1800 × 700, including 375, 600 and 900 px widths for the header and narrow layouts, and three specs use a device scale factor of 2 (`liquidation-levels-primitive-dpr2`, and DPR 2 runs in `box-unloaded-start-visibility` and `frvp-profile-bar-settings`). No Firefox, WebKit, touch or mobile-device emulation is configured. This assessment used one cloud browser, no local interactive preview and no Playwright.

## 16 Current State Summary

**Summary** — `7ec3886`, published and verified on GitHub Pages at 2027-01-01 02:07 UTC. The source builds cleanly and 2,716 automated unit and backend tests pass. On one network, the app opened without an account, showed Perp Chart and Notes, listed 13 widget types in Add widget, added a BTC 15m Watchlist, and loaded Hyperliquid 1m candles with a changing last price. The default Binance chart and the Polymarket and Lighter rows did not load there; the cause is unknown. Most capabilities rest on unit tests and source only. Extension works through source changes only. No browser-level automated result exists for this candidate.

| Question | Answer and evidence |
|---|---|
| What works today? | Fully verified: CAP-001, CAP-023, CAP-024, CAP-026. Partly: CAP-002 (source), CAP-003 (menu listing, one addition), CAP-011/b (1m on one network), CAP-016 (three series filled), CAP-022 (build). |
| How do the parts interact? | Registry → shell → panel instances → `0xdeck-*` storage; providers read directly by the browser (sections 06 and 08). |
| What can change independently? | A new widget in source (M01); pure helpers (M08). |
| What touches shared services or core? | New exchanges, data types, indicators and tools (M04–M07). A runtime extension path does not exist (M10). |
| Which claims are verified? | 4 rows fully `VERIFIED` and 5 partly; 14 rest on unit tests for part or all of their logic, with browser behavior `UNVERIFIED` (counts below). |
| What remains open? | Browser-level checks of CAP-004 to CAP-015 and CAP-017 to CAP-019; provider availability by region; liquidation host coverage; marker accuracy; handoff rehearsal. |

Counts: 26 capability IDs, 27 rows including CAP-011/a and CAP-011/b.

| State by row | Rows | IDs |
|---|---|---|
| `VERIFIED` | 4 | CAP-001, CAP-023, CAP-024, CAP-026 |
| Partly `VERIFIED`, rest `UNVERIFIED` | 5 | CAP-002, CAP-003, CAP-011/b, CAP-016, CAP-022 |
| Unit tests pass for part or all of the logic, browser `UNVERIFIED` | 14 | CAP-004 to CAP-010, CAP-012 to CAP-015, CAP-017 to CAP-019 |
| `UNVERIFIED` | 2 | CAP-011/a, CAP-020 |
| `NOT_INSPECTED` (end to end) | 2 | CAP-021, CAP-025 |

- [x] Target, date, authority, conditions and release match are documented.
- [x] Catalog, UI and promises reconciled; 13 of 13 match.
- [x] Each capability has a source, state and evidence or a named gap.
- [x] M01–M10 distinguish observation from inference.
- [x] Each approved goal has a CAP or a documented search (E-018).
- [x] Unresolved questions and resume points are listed.
- [x] Shared record sanitized; raw logs and sensitive observations are kept in the private audit record.

### Handoff to gap analysis

| Field | Record |
|---|---|
| Status and version | Interim, scope complete · CS-20270101-01 revision 4 · 2027-01-01 08:11 UTC · `7ec3886` |
| References | Vision at `7ec3886`, sections 03–11, evidence E-001 to E-018 |
| Comparable targets | Source and unit results for all CAPs; live observations for CAP-001, CAP-002, CAP-003, CAP-011 and CAP-016 under one network, with the limits stated in each row |
| Open items | Browser-level behavior (needs a machine with Playwright browsers or a manual preview); provider reachability from other regions; liquidation host coverage; A14-008 rehearsal |
| First step | [GAP-ANALYSIS.md](GAP-ANALYSIS.md), then audit scoping for the `UNVERIFIED` rows |

## Revision history

| Revision | UTC | Change |
|---|---|---|
| 1 | 2027-01-01 02:20–02:34 | First record, committed 02:34:25 |
| 2 | 2027-01-01 02:46–02:49 | After an independent review: (1) evidence and record times corrected to the observed times; the earlier 02:45 and 03:00 end times were later than the commit. (2) CAP-002 lowered to source-verified because the cloud browser's earlier storage was not ruled out; E-013 reworded to what was compared; CAP-023 renamed to the PR-check commands and re-run on Node 24 and Python 3.12. (3) M10 corrected from "Missing" to "partly possible": widgets extend through the registry without core changes, other extensions need chart or market code, all need a rebuild. (4) Playwright viewport description corrected. E-016 and E-018 re-run with timestamps. |
| 3 | 2027-01-01 03:04–03:06 | After a second review: CAP-011/b and CAP-003 lowered to partly verified and limited to what E-010 to E-012 show; CAP-016 wording limited to rows being filled; CAP-017 and CAP-019 state which parts have unit tests (Market Times and the gallery have none); the 14 unit-only rows no longer say "Unit VERIFIED"; product overview, summary, counts and the Hyperliquid dependency row match the evidence. Every remaining `VERIFIED` was re-read against its evidence. |
| 4 | 2027-01-01 08:10–08:11 | After a third review (non-blocking findings): scope, status and handoff rows name revisions 3 and 4; the DPR 2 count corrected to three specs; links to the stale NEXT-STEPS now point to its `7ec3886` revision. States and counts are unchanged. |
