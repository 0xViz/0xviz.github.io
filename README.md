# 0xViz

**[Open 0xViz](https://0xviz.github.io/)** — live BTC charts in your browser. No install, no account.

**[How to use it](docs/USAGE.md)** — panels, chart, backup and shortcuts on one page.

A market research workspace canvas for building **reusable** custom trading and research widgets.

The first visit opens with a live BTC chart and a note. Move, resize or close them, and add more panels from the **Add widget** menu. Create your own widgets — register once, add many instances, port from other projects.

![A 0xViz workspace: three BTC charts, three price cards, a note and exchange opening times](docs/0xviz-preview.png)

## Why this exists

Most market tools force a fixed workflow. 0xViz gives you a surface you can reshape around your own research process.

## What you can build

- Strategy monitoring panels
- Bot control surfaces
- Trade review workspaces
- Custom market workflows

## What you get

| Area | Details |
|------|---------|
| **Canvas** | Draggable, resizable panels that can overlap and stay where you put them. The first workspace opens with a chart and a note; each one you add with `+` starts empty. Double-click a panel's header to fill the current screen, again to put it back. Right-click it (or press `Enter` on its move button, reached with `Tab`) to move or resize the panel with the arrow keys or buttons instead of dragging |
| **Backend** | Optional FastAPI service; every built-in widget runs without it |
| **Backup** | Everything lives in your browser; **Backup** → **Download backup** saves it to a file, **Restore from backup…** brings it back |
| **Widgets** | Notes, Market Times, Stat Card, BTC 15m Odds, BTC 15m Watchlist, BTC 15m Cheapest Pair, BTC 15m Up vs Down, BTC 15m Orderbook, 15min Countdown, 15min Binary Wide, 15min Binary Zoom, 15min Binary Heat, **Perp Chart** (Binance USD-M + Hyperliquid) |
| **Reusable widgets** | Register a template once in `src/widgets/registry/definitions.tsx`; add many instances; each keeps its own config |
| **Custom widgets** | Add your own panels through `WIDGET_REGISTRY` (`src/widgets/registry/`) |
| **Themes** | 17 built-in palettes — Neutral, Stone, Mauve, Taupe, Olive, Black (`#000000` background; Neutral-derived), Cream (warm light), and ten in the style of publication charts: Salmon, Terminal, Crimson, Slate, Ledger, Atlas, Forecast, Vivid, Indigo and Print, each with its own candle colors and most with their own title font, plus your own (**New theme** in the theme menu). Each theme remembers its own candle, indicator and drawing colors, line widths and line styles per chart |
| **Persistence** | Workspace layout + widget config in `localStorage` (`0xdeck-*` keys) |

**Stack:** Vite · React 19 · TypeScript · Tailwind v4 · shadcn/ui · [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) v2 · FastAPI · DuckDB

The draggable canvas grid is built on **react-grid-layout** — drag, resize, overlap, and layout persistence all flow through it.

## Reusable widget model

Widgets are **templates + instances**:

- Register once in `src/widgets/registry/definitions.tsx` → appears in the **Add widget** menu (`panels.ts` handles instances and layout)
- Each add creates a unique instance (`chart-a1b2c3`) with its own layout slot and settings
- Shell (title, header dropdowns, close, drag) is shared — you only build the **body**
- Port widget logic from another project: libs under `src/lib/`, body in `*Panel.tsx`, one registry entry

See [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) for the full path.

## Create your own widget

Widget creation is intentionally small:

1. Add a `WidgetDefinition` in `src/widgets/registry/definitions.tsx`
2. Create a panel component, e.g. `src/MyWidgetPanel.tsx` (implements `WidgetInstanceProps`)
3. Widget picker and grid shell pick up the registry entry automatically

Use [docs/WIDGET-STANDARD.md](docs/WIDGET-STANDARD.md) for rules, [templates/widget/README.md](templates/widget/README.md) to start from a copy-paste body, and [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) for wiring details.

## Quick start

### 1. Frontend

```bash
git clone https://github.com/0xViz/0xviz.github.io.git 0xViz
cd 0xViz
npm install
npm run dev
```

Open [http://localhost:57341](http://localhost:57341).

### 2. Backend (optional)

The app works without this step. Run the backend only to develop against its API or to route market data through it (`VITE_MARKET_DATA_SOURCE=relay`); Vite proxies `/api` from port **57341** to **57342**.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 57342
```

## Perp Chart widget

Live **BTC perpetual** chart (TradingView Lightweight Charts) with a header **Exchange** picker (`BN` = Binance, `HL` = Hyperliquid). The panel header shows only its **Exchange** and **Interval** dropdowns and the **Indicators**, **Tools**, **Chart settings** and **Chart note** icons — no static `Perp Chart` title. Each chart has its own **read-only wallet**, chosen in its Chart settings menu, which supplies Entry/Close **Position Markers** on its candle series:

- **Binance USD-M `BTCUSDT`** (default) — the browser reads candles directly from Binance's public REST and WebSocket endpoints; no backend is needed. A dropped connection retries until it is back and first loads the candles it missed.
- **Hyperliquid `BTC`** — `POST /info` `candleSnapshot` REST klines + WebSocket candle subscription, also read directly by the browser with the same reconnect behaviour. Fills come from a read-only Hyperliquid account address (`userFills` / `userFillsByTime`); a chart without its own wallet shows an **Example wallet**, a large public BTC trader (`DEFAULT_HYPERLIQUID_ACCOUNT_ADDRESS`).
- **Wallet: Lighter** — public Lighter mainnet REST (`/api/v1/account`, `/api/v1/trades`, market id `1` = BTC perp) from the browser. No wallet connection, signature, API key or trading permission. Lighter adds **markers only**; it is not a candle exchange.

Klines, VWAP context and live candles of both exchanges are fetched directly (`src/market/binanceKlinesDirect.ts`, `src/market/hyperliquidKlinesDirect.ts`, `src/market/directKlineStream.ts`). The fixed-range volume profile (`src/market/volumeProfileKlinesDirect.ts`) and Hyperliquid account fills (`src/market/hyperliquidFillsDirect.ts`) are read directly too. New Binance liquidations come straight from Binance's `forceOrder` stream (`src/market/liquidationsDirect.ts`). Binance has no public liquidation history, so past ones are read from the 0xDeck host, which records them and publishes only `liquidations/history` and `liquidations/buckets` as password-free, read-only routes (`src/market/liquidationsSource.ts`); without that host the chart still shows new liquidations. `VITE_MARKET_DATA_SOURCE=relay` routes all of these reads through the backend again; the Playwright and perf suites use it because they mock `/api` (see [backend/README.md](backend/README.md)). Exchange selection is per widget instance and persisted under `0xdeck-widget-market-exchanges` (default `binance` when unset/invalid).

![A Perp Chart on 1H with a Rolling VWAP, Liquidation Levels, RSI and Aggregated Liquidations](docs/0xviz-perp-chart-preview.png)

| Topic | Behavior |
|-------|----------|
| **Exchange** | `Binance` (default) / `Hyperliquid` — first header dropdown, per widget instance |
| **Candle colors** | The chart's **Chart settings** gear → **Candle colors** opens a settings dialog with one row each for **Body**, **Borders** and **Wick**. Every part has its own rising/falling colors from the shared palette / custom HEX picker, an on/off checkbox and one 0–100 opacity slider shared by its two directions. Borders default to off and use the native 1px candle border; the dialog has no width or custom renderer. The record belongs to one chart (`0xdeck-widget-candle-colors`), applies on both candle exchanges, defaults to `#DBDBDB` / `#808080` (`#957B60` / `#4A3A2E` in Cream) with Body and Wick on, Borders off, every opacity 100, survives reload, and a theme switch never resets it. A chart without its own colors starts from the former global preference (`0xdeck-candle-colors`), including a legacy `{ rising, falling }` pair. Edits show on the chart at once; `Save` keeps them without recreating the chart, resetting the viewport or refetching history, `Cancel`/`X`/`Esc`/outside click put the saved look back, and `Reset` edits the draft only (Save still required). |
| **Interval** | `1m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W` for both exchanges (stored in lowercase, e.g. `1h`) |
| **Default** | `Binance`, `1m`, no indicators selected |
| **3 EMA** | EMA 13, 21, 35 — all intervals |
| **2 EMA** | EMA 100 and EMA 200 together — all intervals (independent of 3 EMA) |
| **Daily VWAP** | `1m`–`1D` (not `1W`) |
| **Weekly VWAP** | `1m`–`1D` (not `1W`) |
| **Monthly VWAP** | `4H`, `1D` only |
| **Quarterly VWAP** | `4H`, `1D` only |
| **Yearly VWAP** | `1D`, `1W` only |
| **Aggregated Liquidations** | Binance USD-M `BTCUSDT` live `forceOrder` liquidations, default **OFF**. The indicator is available on **both** candle charts and its menu row always states the source: **`Aggregated Liquidations · Binance data`** (`MARKET_INDICATOR_DATA_SOURCE`); enabling it on a Hyperliquid chart still reads only the Binance USD-M bucket store, and its pane shows a status dot (green dot live, grey ring syncing, red cross stale). Renders a dedicated pane: long liquidations red `#EF4444`, short liquidations green `#22C55E`, both as positive USD notional. `Position` **Bottom** grows bars upward and **Top** grows bars downward; a candle containing both sides shows both. `Highlight threshold` fades the smaller bars to gray: **Off** (default) colors every bar, **Auto** keeps the largest 10 % of the bars in view colored at any interval, **Manual** keeps bars at or above a USD value; long and short bars count separately. Rebuckets on interval change and never draws outside the loaded candle range. **Every interval** reads stored per-interval buckets (`liquidations/buckets`, from the 0xDeck host by default) once for the loaded candle range and never pages `/liquidations/history`, so a 1m/5m/15m window is no longer truncated to the newest events: at the 20 000-slot cap the pane covers ≈13.9 days at 1m and ≈69.4 days at 5m, narrowed client-side to the newest slots with an explicit coverage notice beyond that. By default the stored buckets are read once per window and live Binance events are added on top (`src/market/liquidationBucketsFeed.ts`); in `relay` mode the window is re-read. Either way the pane refreshes every **5 s** so the newest (still filling) bucket stays current, and only the buckets inside the time scale's visible range are projected on each paint. History is the SQLite store (live collection plus the optional parquet import); Binance `forceOrder` snapshots are **not** a complete market-wide liquidation total. Source `Hyperliquid`/`Both` are visibly disabled in V1. Settings persist per widget as `0xdeck-widget-liquidations-settings`. |
| **Indicators menu** | Rows are grouped under headings. A row that does not work on the chart's interval is off and names the intervals it works on. The menu is as tall as the window allows; an arrow at its bottom edge shows that more rows are below |
| **Indicator interaction** | Clicking an overlay indicator or indicator pane (3 EMA / 2 EMA / daily–yearly VWAP / rolling VWAP / RSI / Aggregated Liquidations) selects it with on-chart feedback (a halo stroke in the indicator's own color, or a pane rim for Aggregated Liquidations); double-click still opens its settings; `Esc` or a press elsewhere on the chart clears the selection. Selection is transient UI state and never changes the saved styling. |
| **Liquidation Levels** | Live **open-position liquidation prices** from MarketLens' public Hyperliquid L4 `liquidations` stream, default **OFF**, enabled from the existing **Indicators** menu as **`Liquidation Levels · Hyperliquid data`** — available on both candle charts, with the data still coming only from the L4 feed. Bars are anchored to the candle pane's right edge and extend **left** at their liquidation price: gray by default, and in their side color (long green `#22C55E`, short red `#EF4444`) from the **Filter (USD)** setting up (default 1,000,000), both sides on one shared magnitude scale (default max bar width 10 % of the pane). The cumulative line stays gray. All these colors can be changed in the settings. It is a **current** profile, not executed liquidation history; an on-chart dot shows its feed state (green dot live, grey ring syncing, red cross stale or offline). Bars follow the candle price scale through pan, zoom, fractional offsets, resize, pane reorder and manual price-range drags, never add a price scale, autoscale or candle data. |
| **Stop Loss Levels** | Live **resting stop-loss orders** at their trigger price, default **OFF**, on both candle charts as **`Stop Loss Levels · Hyperliquid data`**, from the same MarketLens L4 family (`tpsl/BTC`, channel `stop_losses`). Shares the TPSL socket with Take Profit Levels, so enabling both opens **one** connection. Bar length is the **position-covered** size: a whole-position order (`size 0`) uses the position it would close, a fixed order uses `min(order size, position)`, and an order with no covered position paints nothing. Sides read **closes long (sell)** green / **closes short (buy)** red — the source signs the closing order, not the position. Hover separates the two order kinds instead of printing one misleading total: fixed-size orders show their requested size, whole-position orders show the position they would close, uncovered orders are counted separately, and the price band, covered bar size, source and freshness stay visible. |
| **Take Profit Levels** | The same profile for the `take_profits` channel, available on both candle charts as **`Take Profit Levels · Hyperliquid data`**, independently toggleable, styled and persisted (`0xdeck-widget-take-profit-levels-settings`). Trigger orders are waiting orders, not fills: the bars are not guaranteed executable liquidity and no cross-type scale is claimed (each profile normalises its own largest row). |
| **Initial history** | At least **500** candles when available; **last 120** visible on open. Active indicators preload their own warmup history automatically (EMA 100/200 target 1,000 bars, anchored VWAP back to its anchor) without requiring a viewport scroll. |
| **1W history** | If the selected exchange has fewer than 500 weekly candles, all available history is used |
| **Scroll left** | Older candles load on demand from the selected exchange (`/klines/history`) |
| **Mouse navigation** | Left-drag pans, wheel zooms, touch pinch/drag works, dragging the time or price axis scales that axis, and double-clicking an axis resets it. On the **candle pane**, right-button press-and-hold then drag scales **time and price together around the pressed chart point**: horizontal movement changes only the time scale (drag **right** → wider candles / fewer bars, drag **left** → narrower candles / more bars), vertical movement changes only the candle price range (drag **up** → taller candles / smaller price span, drag **down** → shorter candles / larger price span), and a diagonal drag applies both continuously. Scaling starts after the shared click/pan movement tolerance (`pointerMovementWithinClickTolerance`, 4 px), so a right click without moving changes nothing. The time and price under the original press stay at the same screen position (within rendering tolerance) instead of jumping to the chart center or the latest bar. Horizontal-only dragging never disables candle-price autoscale; vertical dragging enters the existing manual candle price-range mode through the public API, and the result is captured by the existing per-widget/per-interval viewport (`0xdeck-widget-market-chart-viewports`) and survives reload. The gesture is bound to the candle pane by series identity, so it follows pane reorder and never applies to the RSI or Aggregated Liquidations panes, and it never selects, moves, creates, deletes or edits a chart object. Because Chromium on macOS/Linux requests the native context menu on right-button press (before movement can be measured) and Chromium on Windows requests it on release, that menu is suppressed on the candle pane while a right-button gesture is pending or active and for the short `RIGHT_DRAG_CONTEXT_MENU_TAIL_MS` window (750 ms) after a drag ends; every other pane and widget keeps the native menu, and releases/cancels/lost capture always end the gesture cleanly. Implementation: `src/market/rightDragChartScaling.ts` (pure range/anchor math) + `src/market/rightDragChartScalingPointer.ts` (pointer lifecycle). |
| **Hyperliquid history limit** | Hyperliquid serves only the **most recent 5000 candles per interval**. Pagination is clamped to that horizon and an explicit "older data is unavailable" notice appears instead of substituting Binance data. Older anchored drawings/indicators may therefore remain partially unmet. |
| **Price tick / FRVP** | FRVP uses the selected exchange's price increment: Binance `0.1`, Hyperliquid 5 significant figures (≈`1` at BTC ~80k). Hyperliquid source intervals are provider-aware (including native `3m`); a profile range older than the provider's history window shows an explicit "history unavailable / available from" notice instead of an empty profile. |
| **Rolling VWAP** | Overlay instances (not a single on/off toggle). Add, enable/disable, open settings, or delete from the indicators menu. Settings cover fixed/auto period, min bars, standard-deviation multipliers and bands, per-band color, opacity, width (1–4 px) and `Line`/`Dot`, center-line color, opacity, `Line`/`Dot` and its own independent width (an instance saved before per-band widths inherits its stored line width), plus the existing shared band background fill color/opacity. Persisted per panel as `{ id, enabled, settings }[]` under `0xdeck-widget-rolling-vwap-instances`. `0xdeck-widget-rolling-vwap-settings` is legacy (read when migrating a pre-instance overlay; not written on save). The native centre line keeps its last-value label and price line, while the six band outlines and three fills render from one series primitive per instance — click/double-click, per-band halo, settings, hide/show/delete and persistence behave exactly as before. Renders only when its effective window fits the chart interval: 1D→1m, 1W→5m, 2W→15m, 1M→30m, 3M→1H, 6M→2H, 1Y→4H; longer windows are unsupported. |
| **Tools** | Header **Tools** menu when `headerSettings.tools` is true: **Fixed Range Volume Profile**, **Rectangle / Box**, **Line**, **Anchored VWAP**. FRVP instances persist (`0xdeck-widget-fixed-range-vp-instances`) and can be deleted from the menu. Their settings dialog groups row count, max bar width (% of the selected range), centered bar height (% of each price row), and per-direction up/down color + opacity under **Profile bars**; width/height are display-only, while row count (1–500) recomputes the profile bins. The legacy missing-field appearance is exactly 1/6-of-range maximum width at 100% row height. Rectangles persist (`0xdeck-widget-rectangle-instances`); create from the menu, select/move/resize on chart, lock/unlock, delete, and set fill (default `#A3A3A3` at `25%` opacity). Lines persist (`0xdeck-widget-line-instances`); create, select/move/resize, lock/unlock, delete, and style color, opacity, width and line type. Anchored VWAP drawings persist (`0xdeck-widget-anchored-vwap-instances`); place the anchor from the menu, drag it, lock/unlock, delete, and style the VWAP line plus three standard-deviation band pairs (upper/lower color and opacity, per-pair width and line type, optional band fill). A deleted drawing comes back with `⌘Z` / `Ctrl+Z`, **Undo** on the chart or **Undo delete** in the Tools menu. |
| **Chart note** | The note icon next to the **Chart settings** gear opens a small note pad for that chart; hovering it shows the note without a click. Text saves as you type; drag the bottom-right corner to resize it. A dot on the icon marks a chart that has a note. A clone starts without one. |
| **Clone chart** | The chart's **Chart settings** gear → **Clone chart** opens a copy in the same workspace: same size, settings, drawings and viewport (not its note), directly below the original or in the first free spot further down. The two charts are independent afterwards. A failed storage write opens no clone. |
| **Wallet control** | The chart's **Chart settings** gear → **Wallet**. It picks the wallet **exchange** (`Hyperliquid` default / `Lighter`) and the wallet **address**, validates it with a readable error, and belongs to that chart only (`0xdeck-widget-position-wallets`). A chart without its own wallet starts from the former global one (`0xdeck-position-wallet`), and the wallet is independent of the panel's candle exchange. A Lighter wallet that owns several accounts must name the account there (no arbitrary pick, no mixing); a wallet with no Lighter account or no BTC position is a legitimate empty state. |
| **Account markers** | Wallet-scoped, default **OFF**. Toggle **Position Markers** in the existing **Indicators** menu (per widget, persisted as `0xdeck-widget-market-position-markers`) to render side-only markers on the existing candlestick series via `createSeriesMarkers`: buy fills → one green/up-token upward arrow, sell fills → one red/down-token downward arrow, at most one per side per candle bucket (max 2 markers). Arrow size is user-adjustable: the gear on the **Position Markers** row opens **Position Markers settings**, whose **Marker Size** slider runs **0.5×–3×** in **0.25** steps with default **1×** (`×` = the chart library's marker size); `Save` persists it, `Cancel`/`X`/`Esc` discards it. The same key stores `{ enabled, size }` per widget, and a legacy boolean record is migrated (toggle kept, size ⇒ `1×`). Size is presentation-only: color, shape, position and the one-marker-per-side-per-bucket rule never change. Hovering a candle lists every individual fill (time, side, price, size, position). No wallet connection, signature, API key or trading permission. Markers re-bucket on interval change, stay hidden outside loaded history, and never touch candle, indicator, VWAP, FRVP or drawing data. Account fills load only while the toggle is ON. |
| **Wallet sources** | **Hyperliquid**: fills page through `userFillsByTime`; a wallet with more fills than one read allows (5 pages of 2000, oldest first) names the time after which markers can be missing. A wallet without BTC fills in the loaded range says so on the chart, for both exchanges. Each panel keeps its own range-scoped Hyperliquid history request (unchanged, pre-existing behavior); only the live fills relay is shared per account. A wallet or exchange switch re-requests that panel's range for the new wallet even when the candle window did not move. **Lighter**: trades are read from the public `/api/v1/trades?account_index=…&market_id=1` (100 per page, cursor) and merged/deduped by trade id; the public API exposes at most the ~3000 most recent trades per account, and the panel says so instead of presenting that window as complete history. Every mounted panel shares one Lighter session (one discovery, one history walk, one 12 s newest-page poll) — a wallet/exchange switch clears the old fills, aborts in-flight requests and releases the session. A transient start failure (network/429/5xx) retries with capped backoff (1 s → 30 s) while the error stays visible. The account's BTC position is not part of the marker feed: the wallet menu checks it on open/save (and after choosing another Lighter account) and shows “No open BTC position” as a legitimate empty state. |
| **Persistence** | Per-chart Position Markers wallet and candle colors, exchange, interval, indicators, liquidation settings, rolling VWAP, drawings and workspace layout survive refresh (see [AGENTS.md](AGENTS.md) persistence keys) |

## Workspace navigation

The outer workspace (`main.workspace-scroller` in `App.tsx`) scrolls vertically when panels extend below the viewport. Scrollbars are hidden for `.workspace-scroller` and `.panel-body` in `App.css` (content still scrolls).

**Screen shortcuts:** use the buttons in the right-side bar for Screens 1–5 (double-click one to name it; the name shows in its tooltip and belongs to that workspace; the **About** menu at the bottom of the bar lists every mouse and keyboard shortcut under **Shortcuts**), or press `m`, then `1`–`9` within ~500ms to jump to workspace screen positions 1–9 (scroll offsets 0…8 viewport heights). Both paths reuse the same smooth/locked alignment and persistence behavior; the active button exposes the current screen. Keyboard shortcuts are ignored while focus is in an editable field. Implementation: `src/screenNavigationShortcuts.ts`. The active screen index is remembered per tab (`sessionStorage` key `0xdeck-workspace-screen`), so a refresh reopens the screen the tab was on; a new tab still starts on Screen 1.

**Screens 1–9 always exist:** a wrapper inside `main.workspace-scroller` reserves a virtual 9-viewport scroll extent (`resolveWorkspaceScreenExtentHeight`), so empty screens below the last panel are still reachable. Widget positions and sizes are unchanged by screen navigation; the persisted `0xdeck-workspace` payload now holds one lg layout per workspace ([AGENTS.md](AGENTS.md) persistence keys).

**Screen Lock:** the icon-only toggle sits under Screens 1–5 in the right-side bar and pins the workspace to the active screen (in-memory, not persisted). Hover or focus any of these buttons for its tooltip; every icon-only trigger also has an accessible name.

- **OFF** — free vertical workspace scrolling, exactly as before.
- **ON** — wheel, trackpad, keyboard and focus scrolling cannot leave the active screen; any offset is returned to that screen's exact top, so the workspace never rests between two screens. `m` then `1`–`9` still jumps to the requested screen's top (instant, no animation). Turning the lock ON from an arbitrary offset aligns to the nearest screen, or to the destination of an `m` + digit jump that is still animating; resizing the viewport re-aligns to the active screen at the new height.
- Widget interactions are unaffected: panel drag/resize, `.panel-body` internal scrolling and Perp Chart zoom/pan/drawings keep working because the lock only watches the workspace scroller.

## Documentation

| Guide | Description |
|-------|-------------|
| [docs/USAGE.md](docs/USAGE.md) | Use the app: panels, chart, backup, shortcuts |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Set up, check and send a change |
| [SECURITY.md](SECURITY.md) | Report a security problem privately |
| [docs/README.md](docs/README.md) | Documentation index + typical workflows |
| [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) | Add widgets, wire live data, formatters |
| [docs/THEME-GUIDE.md](docs/THEME-GUIDE.md) | Themes, tokens, shell rules |
| [backend/README.md](backend/README.md) | API reference — preview, series, KPI, time range |
| [docs/NEXT-STEPS.md](docs/NEXT-STEPS.md) | Roadmap |
| [AGENTS.md](AGENTS.md) | Architecture + AI agent conventions |
| [docs/PRODUCT-POSITIONING.md](docs/PRODUCT-POSITIONING.md) | Product positioning + UX direction |

## Project layout

```
src/
  App.tsx                  Shell, grid, header
  panels.ts                Widget catalog + instance ids
  api/client.ts            Market data reads (exchange or backend)
  *Panel.tsx               Widget bodies
backend/
  app/                     FastAPI + DuckDB
docs/                      Guides (see docs/README.md)
```

## Key files

| File | Role |
|------|------|
| `src/layoutStorage.ts` | Workspace layout persistence (app adapter over `src/lib/workspaceStorage.ts`) |
| `src/lib/workspaceStorage.ts` | Pure workspace persistence core (grid migration, restore/patch, load/save) |
| `src/lib/workspaceScope.ts` | Fallback active-workspace accessor for workspace-scoped storage keys (mounted widgets pass their workspace id explicitly) |
| `backend/.canvas-state.json` | Parquet folder path (gitignored) |

## Credits

| Project | Role | License |
|---------|------|---------|
| [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) | Draggable, resizable widget grid | MIT |
| [shadcn/ui](https://ui.shadcn.com) | UI components | MIT |
| [Koalafied VWAP D/W/M/Q/Y](https://www.tradingview.com/script/Cnk6E8IO-Koalafied-VWAP-D-W-M-Q-Y/) by TJ_667 | Origin of the session VWAP calculation (`src/market/dailyVwap.ts`, `src/market/weeklyVwap.ts`) | [MPL 2.0](https://www.mozilla.org/MPL/2.0/) |

See `package.json` for the full dependency list. Third-party packages keep their original licenses.

## Contributing

Bug reports, ideas and code are welcome: [CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the checks and how to open a pull request. Report security problems privately, see [SECURITY.md](SECURITY.md).

Repository: [github.com/0xViz/0xviz.github.io](https://github.com/0xViz/0xviz.github.io)

## License

**MIT** — see [LICENSE](LICENSE). Free to use, change and share, also commercially.

Files that carry their own license notice keep that license; see [Credits](#credits).
