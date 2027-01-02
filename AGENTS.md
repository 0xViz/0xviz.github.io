# 0xViz — Agent Guide

0xViz is a browser-first workspace for market research. A single widget definition can support many independent panels. Preserve the boundaries between widget instances, workspaces and data providers. Users should be able to understand where a value came from and retain control of their work. The [product vision](docs/product/PRODUCT-VISION.md) explains these goals. Check the selected revision for what is available today.

## Read order (bootstrap)

1. **Confirm the assignment.** Identify the requested outcome, what you may change, the target revision and where to stop. For documentation alone, limit work to the assigned text and its consistency checks.
2. **Find the relevant guide.** Open the [documentation index](docs/README.md) and [contribution guide](CONTRIBUTING.md). Use the same standards and checks as someone contributing independently. Follow only the paths that apply to this task.
3. **Establish the starting point.** Check the current branch, local changes, linked issue, latest handoff and PR head where applicable. Identify the last verified result, exclusions, dependencies and observable acceptance criteria. Resolve conflicting records before acting on the disputed point.

| Assignment | Next reading |
| --- | --- |
| Pick up the next roadmap task | [Active roadmap](docs/NEXT-STEPS.md) and [task selection](#select-or-resume-work) |
| Add or change a widget | [Widget standard](docs/WIDGET-STANDARD.md), [guide](docs/WIDGET-GUIDE.md) and [starter](templates/widget/README.md) |
| Change a chart tool or indicator | [Chart object standard](docs/CHART-OBJECT-STANDARD.md) and [chart performance audit](docs/CHART-PERFORMANCE-AUDIT.md) |
| Work on themes or shared UI | [Theme guide](docs/THEME-GUIDE.md) and the applicable [local skill](.agents/skills/) |
| Work on the optional backend | [Backend guide](backend/README.md) |
| Explain present behavior | [Project overview](README.md), [usage](docs/USAGE.md) and the implementation at the selected revision |
| Document capabilities, gaps or priorities | [Product planning methods](docs/README.md#product-planning) and the relevant approved records |
| Prepare or perform a launch review | [Audit entry point](docs/audit/README.md#start-here) and [authority rules](docs/audit/foundation/AGENT-RULES.md) for the assigned stage |
| Investigate publishing records | [Pages and deployment boundaries](docs/DEPLOY.md) |

## Select or resume work

The [roadmap](docs/NEXT-STEPS.md) owns priority and dependencies. Once an issue exists, its latest handoff owns the scope and resume point. The PR and its checks show what changed and what was verified for a particular revision.

- **A specific assignment** — Compare the latest handoff with the current branch and PR. Continue from the last verified point without duplicating active work. If this task is blocked, stay with it and report the decision or evidence needed.
- **“Pick up the next roadmap task”** — Apply the [selection rule](docs/product/templates/04-EVOLUTION-ROADMAP.md#09-execution-order) to the active phase. Review `Ready` items in approved order. Recheck dependencies. When a higher priority item is blocked, explain why before selecting the first independent eligible item. If none qualifies, identify the blocker, owner, resolution condition and work it would unlock.
- **Insufficient information** — State which decision or record is missing and how that affects the choice. A priority number, example or blank template cannot establish task readiness. Keep future feature work in its approved phase.

**Write the handoff first.** For a roadmap task, give the user a written handoff before you create a branch, install anything or edit a file. Name the `main` commit and the time you read the records, and link the record behind each point. For a named task, skip the comparison with other tasks. For a resumed task, report only what changed since the last handoff.

- **Open the README first.** Read the [README](README.md), the [documentation index](docs/README.md) and the [contribution guide](CONTRIBUTING.md) themselves before you choose a task, also if you started from the issue list or this guide.
- **Resolve conflicts.** If two records seem to disagree, for example a task marked Done whose issue is open, open both and say which one is right and why. If a record cannot be opened, try again on its own. If that fails too, name it as unread.

1. **Status** — the roadmap's order, the task's live status in its issue and the open decisions.
2. **Path** — the records you followed from the [README](README.md) through the [documentation index](docs/README.md): present behavior, goal and the files concerned. Add the architectural rationale, meaning why the affected part is built the way it is, from [Architecture](#architecture-read-this-first), the applicable standard or the source. If no record gives the reason, say so instead of guessing. Trace the linked gap to its evidence and the relevant vision section.
3. **Rules** — the standard, the checks ([contribution guide](CONTRIBUTING.md#verification)) and the limits that apply to this task.
4. **Task** — why this one and why not the ones before it, scope, exclusions, first action, acceptance criteria, verification and where the result goes.
5. **State** — what is done, the PR if there is one, the last verified commit and result, what remains, any blocker with its owner, and the next step.
6. **Freshness** — whether the guide, the roadmap and the issue reflect the latest relevant change on `main`.

If the user did not name a task, stop after the handoff and let them confirm the choice, unless they already told you to continue without asking. Proceed only within the user’s authority.

**Handoff rehearsal** — For [A14-008](docs/audit/areas/A14-OPEN-SOURCE-READINESS.md), use only the repository URL and the task prompt. Start at the [README](README.md), follow the [documentation index](docs/README.md) and the [contribution guide](CONTRIBUTING.md), and answer each of the six A14-008 rows with links from GitHub records, then stop. Do not open issues, write code, run tests or submit a PR during the rehearsal.

## Working boundaries

- Use the checkout the user authorized. Preserve unrelated edits. Invoke additional agents or specialists only when explicitly authorized. Work from repository-relative paths so the instructions travel with the project.
- **Do not start a server without an explicit user request.** This includes Playwright and benchmarks that launch their own servers. When blocked, report exactly which evidence is missing and continue permitted work.
- Use local previews only. Never build, run tests, serve previews, install dependencies or develop on production infrastructure. GitHub Actions handles the checks and the Pages deployment defined in this repository.
- Use isolated examples and mask personal data. Never include secrets, private notes, wallet addresses, backups or personal paths in public evidence. Follow [SECURITY.md](SECURITY.md) for security concerns. Sending a report requires separate permission.
- Treat GitHub records as project context. A label, template, issue assignment, comment, check or review does not expand the user’s authorization. Stay within the permitted actions for commits, pushes and publication. **Only the project owner merges to `main`.** Never merge or enable auto-merge.
- Stop affected work on unexpected destructive effects, ambiguous authority or a conflicting dependency. Report the blocker and preserve the user's work. Cancellation stops new activity and grants no cleanup permission.

## What this project is

0xViz is a browser-first workspace for market research. Users arrange reusable widgets on a canvas, keep several layouts and save preferences in browser storage. The app includes draggable and resizable panels, 17 built-in themes, Notes, Market Times and a collection of live market widgets. The [widget inventory](#widgets) describes each type and its data path.

**Perp Chart** reads Binance USD-M `BTCUSDT` or Hyperliquid `BTC` candles directly in the browser by default. It uses TradingView Lightweight Charts and the indicators and tools in `src/market/`. Each chart can display read-only buy and sell markers using the built-in Hyperliquid sample or a selected Hyperliquid or Lighter public address.

The current extension path is source-based. A developer writes a component and registers a definition. Keep proposed features separate from shipped behavior. The current project excludes user authentication, generic multi-exchange connectors, trade execution APIs and local file data widgets. The optional relay uses `src/widgets/stream/`, `/api/ws/{channel}` and `backend/app/market/`.

The frontend uses Vite, React 19, TypeScript, Tailwind v4, shadcn/ui (Radix Mira) and `react-grid-layout` v2. The optional backend uses FastAPI and DuckDB.

## Architecture (read this first)

```
App.tsx                    → header (workspaces, wallet, appearance, theme/widget menus), grid shell; renders registry component
widgets/registry/          → WidgetDefinition catalog (id, layout, headerSettings, data metadata)
widgets/stream/            → WebSocket message contract, client, and `subscribeWidgetStream` (one shared relay connection per channel, ref-counted across panels)
BtcPerpetualChartPanel.tsx → Perp Chart widget body (lightweight-charts, account markers); `ChartTextSummary.tsx` is its hidden sentence for screen readers (exchange, interval, last price every 5 s, late live data); `market/liveCandleDelay.ts` warns on the chart and there after 45 s without new candle data, whatever the connection says
market/                    → Candles, EMA/VWAP indicators, rolling VWAP overlays (native centre + one band primitive per instance) and the Rolling VWAP distance pane (signed distance, two percentage levels, RSI-style fills, own Rolling VWAP window), Aggregated Liquidations pane (events received since the page connected, in `relay` mode one per-interval backend bucket path at every interval, Binance data on either chart, labelled `· Binance data` in the menu), FRVP, rectangle/line tools, exchange routing/tick/history limits, account-fill grouping/markers (`positionWallet.ts` per-chart wallet, `lighterAccount.ts`/`lighterFills.ts` Lighter trades)
liveFavicon.ts             → browser tab icon: the last 24 one-hour Binance closes as a line (`lib/faviconLine.ts`), on the shared `1h` candle channel, so the page always has that connection; redrawn at most every 2 s; `public/favicon.svg` without current data and in `relay` mode
screenNavigationShortcuts.ts → Workspace screen jumps (`m` then `1`–`9`) + Screen Lock alignment helpers
api/client.ts              → Market klines reads share one response per request key (candles go straight to the exchange via `market/binanceKlinesDirect.ts`, `market/hyperliquidKlinesDirect.ts` and `market/directKlineStream.ts`, volume profiles via `market/volumeProfileKlinesDirect.ts`, Hyperliquid fills via `market/hyperliquidFillsDirect.ts`, liquidations via `market/liquidationsDirect.ts`, kept since the page connected in `market/liveLiquidations.ts`, which also says from when on they are shown: there is no stored history in `direct` mode; `VITE_MARKET_DATA_SOURCE=relay` restores the backend path, which e2e/perf mock; `market/relayKlineStream.ts` fills the candles missed there with the reconnect rules of the direct feeds)
api/fixedRangeVolumeProfileClient.ts → Volume-profile klines client
panels.ts                  → instance ids (notes-abc123), layout helpers; catalog derived from registry
backend/app/               → FastAPI backend; its Parquet dataset routes have no frontend consumer
backend/app/market/        → exchange-aware BTC perp providers (Binance USD-M + Hyperliquid), shared VWAP context, volume-profile source
layoutStorage.ts           → localStorage workspaces: per-workspace activePanels + lg layout (plus arranged md/sm ones), legacy payload migration, two-tab envelope merge
lib/workspaceModel.ts      → pure multi-workspace model (list ops, persisted envelope, legacy migration)
lib/workspaceStorage.ts    → pure persistence core (gridVersion migration, restore/patch, load/save, envelope merge policy)
lib/workspaceScope.ts      → fallback active-workspace accessor for workspace-scoped storage keys (unmounted/test callers only)
context/WorkspaceScopeContext.tsx → hands the active workspace id of *this tab* to the panel tree
WorkspaceSwitcher.tsx      → header workspace icon switcher (+ new empty workspace)
WidgetSettingsContext.tsx  → per-widget settings registry
PanelHeaderControls.tsx    → header dropdowns (market exchange/interval/indicators/tools)
```

**Why the browser reads the exchanges directly:** the public site is static and GitHub Pages serves no `/api`, so `direct` is the only mode it can use ([`marketDataSource.ts`](src/api/marketDataSource.ts), [PR 204](https://github.com/0xViz/0xviz.github.io/pull/204)). The cost: requests come from each visitor's own network, so exchange limits and regional blocks apply per visitor. `relay` stays for the Playwright and performance suites, which mock `/api`, and for the optional backend.

Grid: 36/24/12 columns (lg/md/sm), `rowHeight` 11px, overlap allowed, the panel moved, resized or added last on top (stored per workspace in `0xdeck-panel-stack`). The **lg** layout is always persisted; md and sm are stacked from it until the user arranges panels at that width, and then stored separately (`narrowLayouts`).

**Workspaces:** several independent workspaces share the app shell, one rendered at a time and switched with the icon buttons in the header (`WorkspaceSwitcher.tsx`, at the left edge of the header; the `+` menu appends and activates an empty one or a new copy of an example, `lib/addExample.ts`; the icon strip scrolls horizontally once the header runs out of room). The active workspace is **per tab**: two tabs can render different workspaces at the same time, so a switch in one tab never switches the other. Each workspace owns its panel instances, layout, chart configuration/indicators/drawing tools, widget settings and Notes content; stacking order is per workspace. There is no workspace limit. The existing single-workspace payload migrates to **Workspace 1** on first load. Widget state is workspace-private because every `0xdeck-widget-*` key is keyed by the unique panel instance id; the former singleton `0xdeck-notes` is stored per workspace under `<key>:<workspaceId>`.

**First visit:** `lib/firstVisit.ts` runs in `main.tsx` before anything is stored. If no `0xdeck-` key exists, it writes an empty Workspace 1 and three example workspaces (**BTC Perp VWAP**, **BTC 15m Binary**, **BTC Time Based VWAPs**) with their settings and, in the first two, a guide note, as ordinary stored data, and marks the tour as `open`. Every earlier visit left at least `0xdeck-theme`, so nobody who was here before gets them; the `+` menu adds a copy at any time. After changing a widget they use, check the examples and their notes. `playwright.config.ts` starts all other specs as a returning visitor.

**Scoped-key call convention (required):** a mounted widget gets its workspace id from `useWorkspaceScope()` (`context/workspaceScopeContextValue.ts`, provider `WorkspaceScopeProvider` mounted in `App.tsx` from `workspaces.activeWorkspaceId`) and passes it **explicitly** to `loadNotesWorkspace(workspaceId)` / `saveNotesWorkspace(workspace, workspaceId)` / `workspaceScopedKey(baseKey, workspaceId)`. Never resolve the write target by re-reading `0xdeck-workspace` at save time: another tab can activate a different workspace at any moment, and a tab that still renders Workspace 1 must keep writing Workspace 1. The optional `workspaceId = resolveActiveWorkspaceId()` parameter on the storage APIs exists only for backwards compatibility and pure unit tests; `lib/workspaceScope.ts` is not a mount-time source of truth for widgets.

**Multi-tab conflict policy (local only, no server, no locks):** every tab writes the whole `0xdeck-workspace` envelope, so both sides are merged instead of blindly overwritten.

- *Widget writes:* scoped by the explicit id above, so a stale tab writes the workspace it renders.
- *Envelope save:* `saveWorkspaces` (app adapter) diffs the store against what this tab last read/wrote and names the changed workspace ids; `mergeWorkspaceCollections` then lets only those override the stored entry, adopts every other stored workspace (including ones created in another tab) and appends workspaces created here. The merged `activeWorkspaceId` is the writing tab's own active id: `resolveMergedActiveId` has three fallback tiers — (1) the writing tab's preferred active id, if it exists in the merged set; (2) otherwise the stored `activeWorkspaceId`, if it exists; (3) otherwise the first merged workspace (`workspaces[0]?.id ?? preferredId`). Tier 3 is unreachable under normal conditions — a merge keeps every workspace this tab holds, so the writer's id is always present — and exists only as a defensive fallback. A write from any tab therefore stamps that tab's active workspace — a tab that merely dragged a panel does too.
- *Envelope read:* the `storage` event on `0xdeck-workspace` re-reads the envelope and adopts external changes (`reloadWorkspaces` → `adoptExternalWorkspaces`), keeping the workspaces this tab edited but has not saved yet, and keeping this tab's active workspace — a switch in another tab is not a switch here, so two tabs can render different workspaces at the same time. `0xdeck-workspace.activeWorkspaceId` is therefore neither a per-tab view nor "the workspace activated most recently": it is the last writer's active workspace, and only a freshly loaded tab adopts it as its own active workspace.
- A merge never drops a stored workspace. Deleting one (right click on its icon, never the last one) first records it in `0xdeck-deleted-workspaces`; every load and save leaves those ids out, so a stale tab cannot bring it back. Its panel records and notes stay stored, so restoring returns everything; concurrent edits of the *same* workspace are last-write-wins per workspace.

**Moving and resizing without dragging:** a panel header's right-click menu (`PanelHeaderMenu.tsx`, one for all panels) and a button shown only while it has the keyboard focus open `ArrangePanelBar.tsx`. The new place is a draft in `App.tsx`, rendered through `shownLayout` and stored only by **Done**; dragging is off meanwhile. Steps and limits are pure in `lib/arrangePanel.ts`. Closing a panel by key focuses its neighbor.

**Right-side bar:** Screens I–V and Screen Lock are a vertical button group in an `<aside>` right of the workspace scroller (`App.tsx`), always visible at every width. It takes 40px from the grid, so `breakpoints.ts` lowers the lg/md thresholds by the same amount and a window keeps the layout it had. The About button at its bottom (`AboutMenu.tsx`) starts the tour, lists the mouse and keyboard shortcuts (`ShortcutsDialog.tsx`; add new gestures there), names the data sources (`DataSourcesDialog.tsx`; a new provider goes there and into the README) and links to the repository and the developer; the Backup button above it (`BackupMenu.tsx`) downloads or restores everything stored in this browser.

**Tour for first visitors:** `TourGuide.tsx` is a card beside the control each of its steps is about, with a ring around that control; it blocks nothing. It opens the example **BTC Perp VWAP** first (`TOUR_WORKSPACE_ID`), or starts at the chart where that example is missing or already open. The steps are pure in `lib/tour.ts` and end when the workspace, a panel's place or a chart's settings change as asked, so no other component knows the tour. It looks its targets up by `aria-label`, `.panel-drag-handle`, `data-workspace` and `data-grid-panel`: after renaming one of those, run `e2e/tour.spec.ts`. It is offered only where no earlier visit left data.

**Header at narrow widths:** the header is a wrapping flex row (`flex-wrap`, `md:flex-nowrap`): below `768px` the right control group (Theme, Widgets) moves to a second row and wraps internally if it still cannot fit, so every control stays reachable instead of overflowing. From `768px` up it is one row, the workspace icon strip is the only horizontally scrollable part (`max-w-[50vw]`, hidden scrollbar) and `+` sits outside the strip. `e2e/workspace-switcher.spec.ts` asserts every control is fully inside the viewport and clickable at 375px and 600px, and that the header stays a single row at 900px with 16 workspaces.

**Widget instances:** `WIDGET_REGISTRY` defines templates; each open panel gets a unique id (`btc-perpetual-chart-a1b2c3`). Add widget menu **adds** instances in the first free place from the visible part of the workspace down (`src/lib/placePanel.ts`); panel **X** closes. Each instance has its own settings in localStorage. A Perp Chart's gear menu **clones** it: `src/lib/clonePanel.ts` copies the panel's record under every `0xdeck-widget-*` key, so a new per-panel setting must keep the `{ [panelId]: record }` shape. **Reusable widget** = one registry entry, add many instances, port bodies from other projects ([WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md)).

## Common user tasks

| User goal | Where to work | Doc |
|-----------|---------------|-----|
| Add a widget | `widgets/registry/definitions.tsx` | [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) |
| Wire API data | `api/client.ts`, hooks, panel components | [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) |
| Add a color theme | `index.css`, `themeStorage.ts` | [docs/THEME-GUIDE.md](docs/THEME-GUIDE.md) |
| Add shadcn component | `npx shadcn@latest add <component>` | [shadcn docs](https://ui.shadcn.com) |
| Change what a first visitor sees | `lib/firstVisit.ts` (`DEFAULT_ACTIVE_PANELS` in `panels.ts` is only for earlier visitors without a saved workspace) | — |
| Perp Chart / market chart | `BtcPerpetualChartPanel.tsx`, `src/market/`, `backend/app/market/` | [README.md](README.md) (Perp Chart), [backend/README.md](backend/README.md) |

## Agent conventions

1. **Minimize scope** — match existing patterns; no unrelated refactors
2. **No hardcoded colors in widgets** — shadcn semantic tokens (`text-up`, `text-bid`, `bg-card`, …)
3. **Shell vs body** — panel chrome in `App.tsx` (Card); widget body from registry `component`
4. **Registry-first widgets** — add one `WidgetDefinition` entry; no manual kind union or router switch
5. **Imports at top of file** — no inline imports
6. **One name each** — widget names come from the registry (`Perp Chart`), interval texts from `candleIntervalLabel` (`15m`, `4H`, `1D`)
7. **`minW`/`minH` in registry `grid`** = minimum size; `openSize` = size when added from the Add widget menu (default: the minimum)
8. **Server startup** — follow [working boundaries](#working-boundaries) and the [configured local ports](CONTRIBUTING.md#set-up).
9. **Commits** — commit only within the approved assignment and its branch. Follow [contribution and verification requirements](CONTRIBUTING.md#verification).
10. **Read `.agents/skills/shadcn/SKILL.md`** when working with shadcn components
11. **shadcn first** — before building UI, check if shadcn has the component; compose thin wrappers only
12. **Chart tools & indicators** — follow [docs/CHART-OBJECT-STANDARD.md](docs/CHART-OBJECT-STANDARD.md) for chart tools, indicators and their settings (shared color/opacity, width and interaction modules; no parallel pickers or pointer paths)
13. **Outlines** — panels, menus, popovers and dialogs share `ring-2 ring-foreground/10 ring-inset`; buttons around the workspace use `shellButtonClass`; controls inside a panel header have a fill and no outline

## Chart objects (indicators & tools)

The normative rules are [docs/CHART-OBJECT-STANDARD.md](docs/CHART-OBJECT-STANDARD.md) — capability matrix by object type, shared color picker, mouse contract, settings dialog, persistence, feature parity. This list is the checklist, not a second standard.

1. **Read the standard first** — before adding or changing a chart indicator, tool, chart-object setting or chart-object interaction.
2. **Check feature parity** — compare with existing objects of the same category before adding a control; a missing capability the matrix requires is a conformance gap, not an exception.
3. **Reuse shared UI** — `ColorOpacityField` + `colorPickerPalette`, `LineChartStrokeSelectFields`, the shadcn `Dialog` with `chartSettingsDialogLayout` constants. No parallel picker, width control or modal shell.
4. **No inconsistent styling controls or mouse interactions** — one behavior per action (single click, double click, outside click, `Esc`) across tools, panes and indicators.
5. **Verify render + reload** — every exposed setting MUST change the chart and survive a reload; no persisted-but-unrendered or rendered-but-unpersisted setting.
6. **Update the documentation in the same PR** — capability matrix, reference table, persistence keys and known gaps when chart capabilities change. When a calculation changes, also update [how indicators are calculated](docs/USAGE.md#how-indicators-are-calculated).
7. **Conformance review** — before approving a chart tool or indicator PR, verify the capability matrix, shared components, interaction and persistence contracts against the actual change. Record evidence for each affected requirement. Never accept an undocumented capability gap.
8. **Primitive redraw lifecycle** — `updateAllViews()` is view-only and never requests another redraw; only attachment, external data/style/visibility changes, public updates and user interaction invalidate. Ship a counting test (one request per external change, zero from library callbacks, idle quiescence, dispose stops scheduling) plus real-library frame coverage where painted frames matter — see [Series primitive redraw lifecycle](docs/CHART-OBJECT-STANDARD.md#series-primitive-redraw-lifecycle-must).
9. **Rolling VWAP bands are one primitive** — a Rolling VWAP instance keeps its native centre `LineSeries` for identity/last value/price line, while its six band outlines and three fills are one official series primitive (`src/market/rollingVwapBandSeriesPrimitive.ts`). Do not reintroduce per-band native series; hit testing, the per-band halo and settings resolve through the shared `ChartObjectSettingsTarget` path. See [Rolling VWAP band primitive](docs/CHART-OBJECT-STANDARD.md#rolling-vwap-band-primitive-262-must).
10. **Performance contract** — before changing history application, live updates, paint geometry or a benchmark, read the [performance and cost contracts](docs/CHART-OBJECT-STANDARD.md#performance-and-cost-contracts-must) and the per-object [chart performance audit](docs/CHART-PERFORMANCE-AUDIT.md). Name the cost layer, keep per-paint work bounded by the visible window, never cache coordinate transforms across paints, do not derive inactive objects for the screen (hydrate them exactly when enabled), and preserve seeds, UTC session boundaries, exact viewport and final loaded history.

Deviations are recorded in [Known conformance gaps](docs/CHART-OBJECT-STANDARD.md#known-conformance-gaps), a table expected to be empty once the standard is met; a resolved or removed gap must never be cited as precedent.

## shadcn-first workflow

Before any new UI work:

1. Read `.agents/skills/shadcn/SKILL.md`
2. Search: `npx shadcn@latest search @shadcn -q "<name>"`
3. Docs: `npx shadcn@latest docs <component>`
4. Add: `npx shadcn@latest add <component>`
5. Compose in app code — only build custom **wrappers** (e.g. `ThemeSelect`, `WidgetSelect`), not custom primitives

## Agent skills (`.agents/skills/`)

Project-local skills for AI agents. Read the relevant `SKILL.md` before working in that area:

| Skill | Path |
|-------|------|
| shadcn/ui | `.agents/skills/shadcn/SKILL.md` |
| Lightweight Charts | `.agents/skills/lightweight-charts/SKILL.md` |
| Lightweight Charts plugins | `.agents/skills/lightweight-charts-plugin-authoring/SKILL.md` |
| Radix → Base UI migration | `.agents/skills/migrate-radix-to-base/SKILL.md` |

## UI inventory

### shadcn installed + in use

| Component | Used in |
|-----------|---------|
| `button` | `App.tsx`, header controls, pickers |
| `card` | `App.tsx` (panel shell) |
| `table` | `Btc15mWatchlistPanel.tsx` |
| `tabs` | `NotesPanel.tsx` |
| `textarea` | `NotesPanel.tsx` |
| `badge` | `ColorOpacityField` |
| `dropdown-menu` | `ThemeSelect`, `WidgetSelect`, `HeaderSelect` |
| `dialog` | chart settings dialogs |
| `skeleton` | loading states in data widgets |

### Intentionally custom (not shadcn)

| Area | Why |
|------|-----|
| `react-grid-layout` + `App.css` | Drag/resize grid — no shadcn equivalent |
| `layoutStorage.ts`, `lib/workspaceStorage.ts`, `lib/workspaceScope.ts`, `themeStorage.ts` | Persistence logic |
| `ThemeSelect`, `WidgetSelect`, `WorkspaceSwitcher` | Thin app wrappers composing shadcn |
| `PanelHeaderControls`, `useMarketWidgetSettings` | Header dropdowns (exchange/interval/indicators/tools) |
| `BtcPerpetualChartPanel`, `src/market/*` | Lightweight Charts candlestick + indicators + FRVP tool |
| `formatTime.ts` | Epoch timestamp display helpers |

## Themes

| ID | Label |
|----|-------|
| `neutral` | Neutral (default) |
| `stone` | Stone |
| `mauve` | Mauve |
| `taupe` | Taupe |
| `olive` | Olive |
| `black` | Black (Neutral-derived palette, `#000000` background) |
| `cream` | Cream (warm light palette; `applyTheme` removes `.dark` for every light theme) |
| `salmon` | Salmon (light, salmon paper, serif titles) |
| `terminal` | Terminal (dark, amber and cyan, IBM Plex Mono everywhere incl. the chart) |
| `crimson` | Crimson (light, red accent, serif titles) |
| `slate` | Slate (light, slate blue and coral, serif titles) |
| `ledger` | Ledger (light, blue and gold, serif titles) |
| `atlas` | Atlas (light, teal and rose, serif titles) |
| `forecast` | Forecast (light gray, blue and coral, Archivo titles) |
| `vivid` | Vivid (dark cards on black, vivid green, red and cyan) |
| `indigo` | Indigo (light, indigo and navy) |
| `print` | Print (light cream paper, green and brick, serif titles) |

## Widgets

| kind | Purpose |
|------|---------|
| `notes` | Markdown editor + preview (localStorage) |
| `market-times` | Exchange sessions — open/close, countdown (no backend) |
| `stat-card` | One live number with its 24h change and the last hour as a line; today the BTC perpetual price from Binance, Lighter or Hyperliquid, chosen in the header and read directly by the browser (`market/perpTicker.ts`, also in `relay` mode). The line (`StatTrendLine.tsx`) is an SVG redrawn only when a price arrives: many cards stay open at once, so nothing in it may animate per frame |
| `polymarket-odds-card` | **BTC 15m Odds** (the id is older than the choice of market): Up and Down price in cents and the time left of the 15-minute BTC market that is open now (`Btc15mOddsCardPanel.tsx`), read directly by the browser, also in `relay` mode. The header chooses one of the markets of the watchlist (`market/btc15mMarkets.ts`, Polymarket by default). `hooks/useBtc15mOdds.ts` reads Polymarket from `market/polymarketOddsFeed.ts` (it also has the market's name, and the last trade while the spread is wide) and the others from the watchlist's feed; both are shared by all cards and move on to the next market when a round ends. Down is 100¢ minus Up, – above a 20¢ spread. Below it, where there is room, `StatTrendLine` draws the price of Up over the whole round on a fixed 0–100¢ scale with a dashed line at 50¢ (`hooks/useOddsTrend.ts`: past prices from the exchange, `market/oddsHistory.ts`, then one point per 5 seconds) |
| `btc-15m-watchlist` | One row per open 15-minute BTC market (`Btc15mWatchlistPanel.tsx`): Polymarket, Lighter and the Hyperliquid series of Outfox (Chainlink, perp trades) and Outcome (mark price), read directly by the browser, also in `relay` mode. Up and Down are the middle of the best prices (– above a 20¢ spread); the target is the BTC price Up has to reach. Cost (`pairCost`) is what one Up and one Down cost together before fees, 100¢ plus the spread; one of them pays 100¢, so it turns green below 100¢. Vol is the number of contracts traded on the market so far (each pays $1 if it wins), the one unit all venues share: Polymarket's `volumeNum` counts contracts too, not dollars, and is asked for every 15 seconds; the others stream it. Trend (`RoundTrendLine.tsx`, `lib/roundTrend.ts`) is the price of Up in this round as a small line, green above 50¢ and red below: one point every 10 seconds from the prices already streamed, never animated; what a watchlist opened late or disconnected missed is read once from the exchange (`market/oddsHistory.ts`). All watchlists and BTC 15m Odds cards share one feed (`market/btc15mWatchlistFeed.ts`), which reads only the exchanges somebody looks at, Hyperliquid uses one socket for its three markets, and its Yes and No books are combined (`market/binaryMarkets.ts`, which also tells the series apart by their descriptions). No settings |
| `btc-15m-cheapest-pair` | The cheapest Up plus the cheapest Down across Polymarket, Lighter and Outfox · Chainlink (`Btc15mCheapestPairPanel.tsx`, `cheapestPair` in `market/btc15mMarkets.ts`), against the 100¢ one of them pays, before fees. Only these three settle on the same Chainlink average and target, so do not add the other two: both sides could lose. Lighter sends prices only every 2 seconds, so a pair below 100¢ counts as a possibly late price for its first 3 seconds. No settings |
| `btc-15m-up-down` | One bar per open 15-minute BTC market, split into the price of Up and of Down, and a sentence that counts the sides (`Btc15mUpDownPanel.tsx`, `describeLean`). It and `btc-15m-cheapest-pair` read the feed of the watchlist and share `Btc15mPanelFrame.tsx`. No settings |
| `btc-15m-orderbook` | Order book of one 15-minute BTC market, chosen in the header like the one of BTC 15m Odds, for Up or Down (`Btc15mOrderbookPanel.tsx`), read directly by the browser, also in `relay` mode. Markets are never combined. Rows are whole cents (tenths below 4¢ and above 96¢), rounded away from the middle, as many as fit; Down is the mirror image of Up (`bookOf`). Below, the average price, cost and distance from the best price of buying the entered number of contracts, before fees (`fillOrder` in `market/orderbook.ts`). `market/btc15mOrderbookFeed.ts` has one feed per market, shared by all panels, and moves on when a round ends. `market/orderbookStreams.ts` keeps the book: Polymarket sends every change; Lighter numbers its changes, and a missing one opens the channel again; Hyperliquid sends only the best 20 prices of each side every few seconds and the best 5 twice a second (`fast`), and its No book is the mirror of Yes, so adding both would count every order twice |
| `countdown-15m` | **15min Countdown** (`CountdownPosterPanel.tsx`): the time left until :00/:15/:30/:45 by the local clock, as an orange poster over the whole panel, header included (it lets the mouse through, so the header still drags). The digits fill the poster and grow as they get fewer, minutes stand above seconds when it is not wider than tall, the rule is the part of the round that is left, the label breaks into two lines at three columns and is left out at two, and the last minute shows only seconds with paper and ink swapped, and its last ten seconds swap them every second (`lib/countdownPoster.ts`). A digit that changes rolls in for 0.4 s; in the last ten seconds the whole number falls onto the poster and shakes it instead. Both are CSS transforms alone, and off with reduced motion. Sizes are CSS container units in `App.css`. No settings |
| `widget-button` | **Widget Button** (`WidgetButtonPanel.tsx`): a 30px button on the canvas in neutral theme colors (`WidgetButtonIcon.tsx`, moves only on hover and while open), `bare` in the registry (no panel, header or resize edges, always above the panels). A click opens `WidgetGallery.tsx`, all other widgets by `category` with a drawing (`WidgetPreview.tsx`, theme colors, never live); the chosen one opens in the free place closest to the button (`appendPanelNear`, `nearestFreePlace` in `lib/placePanel.ts`; also in the md/sm layout on screen, which is stored then as after a drag) through `AddWidgetContext`. Shift keeps the gallery open. A drag is not a click. Right-click moves or removes it. No settings |
| `binary-wide-15m` | BTC perpetual price from the trades of Binance USD-M (default, `market/binanceTrades.ts`) or Hyperliquid (`market/hyperliquidTrades.ts`), chosen in the header and direct also in `relay` mode, drawn with [Liveline](https://benji.org/liveline) (`BinaryWidePanel.tsx`) against the opening price of the current 15-minute round (:00/:15/:30/:45), a solid line for the elapsed part and dotted for the rest. The live price stays in the middle; `15m` shows 22.5 minutes back and 16 ahead. Round rules are pure in `lib/binaryRound.ts`; all panels on one exchange share one feed (`market/binaryRoundFeed.ts`) that reads Binance's past trades back (`market/binanceTradeHistory.ts`, 20 requests at once, then paced) and falls back to minute candles, the only past Hyperliquid has. The prices of both are kept in this browser (`market/savedRoundPoints.ts`) and are there after a reload; on Binance only the missing trades are read then (`market/tradeHoles.ts`), because past trades use up the request limit. Liquidations are Binance's on either exchange. `lib/binaryChartPaint.ts` adds the opening-price line and the two colors (`--win` above, `--down` below) by adjusting Liveline's calls on its own canvas context, so `liveline` is pinned to an exact version: check the chart after an upgrade. `patches/liveline+0.0.7.patch` (applied by `patch-package` on install) adds the props it lacks (`tailSecs`, `rangeMargin`, `onLayout` and more); after changing it start Vite once with `--force`. The round is drawn as a hollow live 15-minute candle on its end line. Binance liquidations of the last 22.5 minutes are marked at their real time and price, those of the round also on that candle, which starts empty with each round (`market/binaryLiquidationsFeed.ts`: those received since the page connected, in `relay` mode also the stored ones; a note names the start while it is in view), sized like Liquidation Event Marks; the pointer on a mark names it. Its header is the Perp Chart's (`PanelHeaderControls`, `chartMenu`): exchange, time window, Indicators menu, Chart settings (Clone chart) and chart note. `binaryWideIndicators.ts` lists its five indicators; they use the Perp Chart's settings dialogs (`BinaryWideDialogs.tsx`) and storage keys, only with other starting values (RSI 7 at 70/30, VWAP distance ±0.15 %, Aggregated Liquidations from $10K, marks from $10K, every Liquidation Levels bar colored, no cumulative line). The opening price on the start line, the countdown on the end line and the distance from the opening price at the live dot share one badge, shaped like Liveline's price badge (`BinaryBadge.tsx`); the countdown is in the first row while that line is out of view. `BinaryLiquidationLevels.tsx` paints the Perp Chart's Liquidation Levels (same Hyperliquid feed, settings and `paintLiquidationLevels`) behind the curve at the price axis, never widens that axis for them, and names the nearest level on each side while none is in view. Below the chart `BinaryIndicatorStrip.tsx` draws RSI and Rolling VWAP Distance of one-minute candles on the same time axis; `lib/binaryStrips.ts` turns their settings into a strip and says how many candles it needs (`needBinaryMinutes`; a VWAP window ends at one day), and only the part of a line beyond a level is colored. `BinaryStripPane.tsx` makes every strip resizable at its top border, and a double click opens its settings. `lib/binaryRsi.ts` and `lib/binaryVwap.ts` follow them inside every minute, one value per five seconds, and equal the Perp Chart's calculations at the end of it. A solid line (the start and end of the round are dotted and fainter) runs through the chart and all strips, each with its value there: it moves with the live price, and follows the pointer over the past (`crosshairAt` in `lib/binaryStripFrame.ts`; Liveline's own line and readout are left out). A third strip, `BinaryLiquidationStrip.tsx`, is the Perp Chart's Aggregated Liquidations per minute, gray below the highlight threshold, with the totals of all liquidations of the round in its label |
| `binary-zoom-15m` | **15min Binary Zoom** (`BinaryZoomPanel` in `BinaryWidePanel.tsx`): 15min Binary Wide with one fixed window, 16 minutes back and 8 ahead with 15 % of the width free at the left (`leftGap`), so the whole round is in view (12 and 12 below 446px, where the lanes need the room: `shift`), and no interval in its header. Both are `BinaryRoundPanel` with another `BinaryView`, so a change to one changes the other. The round's candle stands at the live price (`isCandleLive`, `candleXAt` in `lib/binaryChartPaint.ts`), drawn over the end of the curve just before Liveline's dot; the vertical line leaves its height free, and its wick is cut at the chart's edge when the round's high or low is out of view. Left of it, behind the curve, stand the candles of the rounds before in faint gray, with the live one as many as the volume profile has (`candleCount`, also while that is hidden), the falling ones filled (`pastRoundCandles` in `lib/binaryRound.ts`, from the feed's one-minute candles); they are not on the time axis and never widen the price axis. With `hasBands` lanes beside the price axis, on the chart's price scale (`BinaryLevelLanes.tsx`, `lib/binaryLevelLanes.ts`), show take profits (dashed), liquidations and stop losses (`market/tpslLevelsFeed.ts` for the first and the last), and from 490px without the price axis (`BANDS`) first the Binance spot order book (`market/binanceSpotBook.ts`, `market/binanceSpotBookFeed.ts`, connected only while such a lane is on screen, direct also in `relay` mode): one whole book of 5,000 prices per side, then its numbered changes; a missing one reads it again. A new wall takes 30 seconds to full strength (`riseRows`), the rows are moved by the smoothed difference between chart and spot price, the lane has its own brightness scale (`wallStrength`), and its numbers name the largest wall in view. A row is $10 of price, more where that is under 3px, and the brighter the more dollars stand there, compared with the other rows in and near the view; liquidations and stops share one scale, rows under $10K are left out. Green orders buy when the price gets there, red ones sell, so take profits are the other way round. The place of an order tells its side, not its sign: `stop_losses` has shown signs that do not fit its place. Over the lanes stand the price, distance and size of the nearest level of at least $100K on each side (`lib/binaryLargeLevels.ts`). A lane whose feed is not up to date is faint. Of the Liquidation Levels settings only the two colors apply. The look follows LiquidityMapperFast (MIT, `docs/licenses/`). Above the line at the live price stands only the time (`hidesLivePrice`); the pointer on the past adds the price of that moment. Its header has no title (`hideHeaderTitle`) and holds the round's change (`headerSlot`); there is no row above the chart. A bar below everything (`BinaryRoundBand`) starts at the line at the live price and is as long as the time left of the whole round, with its seconds beside that line and the passed time faint behind it; it is not on the chart's time axis. `BinaryYesPrice.tsx` hangs Polymarket's price of Up (`usePolymarketOdds`, shared with the odds cards) below the badge at the live dot. The free space holds the volume profile of the last 16 15-minute candles (`BinaryVolumeProfile.tsx`, `lib/binaryVolumeProfile.ts`: `computeFixedRangeVolumeProfile` on the feed's one-minute candles, once per second), on the chart's price scale and down beside the strips; it is drawn once all its candles are there; it is not a `MarketIndicatorId`, so the Indicators menu gets it as `volumeProfile` and it has a store of its own. Same settings keys |
| `btc-perpetual-chart` | BTC perpetual candles from **Binance USD-M** (default) or **Hyperliquid**, selected in the header; header exchange + interval (`1m`–`1w`), indicators (3 EMA, 2 EMA, RSI, daily/weekly/monthly/quarterly/yearly VWAP, rolling VWAP overlay instances, Rolling VWAP distance pane, Aggregated Liquidations, liquidation event marks), tools (fixed-range volume profile, rectangle/box, line); per-chart candle Body/Border/Wick colors, visibility and opacity plus the Position Markers wallet from the panel's **Chart settings** (gear) menu; REST history + live kline WebSocket relay |

**`src/market/` (Perp Chart):** candle parsing/merge, chart history and live updates, VWAP context requests, rolling VWAP instances/settings UI, Rolling VWAP distance pane (own RSI-style pane: `rollingVwapDistance.ts`, `rollingVwapDistanceLineColors.ts`, `rollingVwapDistanceChartPane.ts`, `RollingVwapTimeWindowFields.tsx`; two independent signed upper/lower percentage levels around the zero crossing with inclusive per-point coloring and one one-sided fill per level, Threshold Glow; the pane always computes its own Rolling VWAP from its own configurable time window and minimum-bars floor with the shared calculation — no source selection, no overlay and no instance), fixed-range volume profile selection/render pipeline, Aggregated Liquidations per-interval bucket requests in `relay` mode (`aggregatedLiquidationsBuckets.ts`, one path at every interval, Binance data on either chart) plus the shared event-paging primitive (`aggregatedLiquidationsHistory.ts`) that the liquidation event marks import, the liquidation event marks overlay (`liquidationEventMarks*.ts`: one mark per Binance USD-M execution at its raw execution price, on either candle exchange, labelled `Binance liquidations` in its dialog/hover — `liquidationEventMarksLabel.ts`), and pure Hyperliquid account fill dedupe/bucketing/side-only marker grouping. Indicator availability is interval-specific and never exchange-specific: an exchange-bound feed is stated in the indicator label instead (`· Binance data` / `· Hyperliquid data`; `MARKET_INDICATOR_DATA_SOURCE` in `market/indicators.ts`), so every indicator works on both charts. On the chart itself a feed shows only a small status dot (`market/paneStatusLabel.ts`: green dot live, grey ring syncing, red cross stale/offline; the pointer over it names the status), never text.

## Persistence keys (localStorage)

| Key | Content |
|-----|---------|
| `0xdeck-workspace` | **Shared by every workspace and tab.** `{ version, activeWorkspaceId, workspaces: [{ id, name?, screenNames?, activePanels, layout, narrowLayouts?, gridVersion }] }` (`name` is the optional user-given name, set by double-clicking the workspace icon; `screenNames` maps a zero-based screen index to its name, set by double-clicking a screen button) — `layout` is the lg layout; `narrowLayouts` (`{ md?, sm? }`) holds only the narrower layouts the user arranged, a missing one is derived from lg and panels added later go below it. Panels are instance ids. A legacy `{ activePanels, layout, gridVersion }` payload (or its `layouts.lg` variant) is migrated in place to Workspace 1; a pre-version payload (no `gridVersion`, 12 columns) is scaled 12→36 exactly once. Panel ids the catalog cannot resolve and orphan layout items are kept in the payload (filtered only when rendering). Written with the two-tab merge policy above (see *Multi-tab conflict policy*); `activeWorkspaceId` is the active workspace of the tab that wrote the envelope last, which is what a newly loaded tab opens — a write from any other tab replaces it |
| `0xdeck-deleted-workspaces` | Deleted workspaces in their persisted form, the last deleted first (`src/lib/deletedWorkspaces.ts`) |
| `0xdeck-closed-panels` | The last 20 closed panels `[{ workspaceId, item, narrow? }]` (`src/lib/closedPanels.ts`; `item` is the lg place, `narrow` the places in arranged md/sm layouts); the Add widget menu reopens them with the same id, so settings, drawings and chart note are back |
| `0xdeck-tour` | `open` once the tour was offered, `closed` after it was finished or closed (`src/lib/tour.ts`). Without it, the tour is offered only if neither `0xdeck-theme` nor `0xdeck-workspace` is stored |
| `0xdeck-damaged:<key>` | Copy of a value that could not be read at start (`keepDamagedData`), made before the next save overwrites it |
| `0xdeck-restored-at` | Written first while a backup is restored: other tabs stop saving and reload; never part of a backup |
| `0xdeck-theme` | Theme id string — **global**, shared by all workspaces |
| `0xdeck-custom-themes` | The user's own themes, global: `[{ id: 'custom-…', name, base, colors: { background, card, text, accent } }]`. `src/customThemes.ts` derives every other token; `base` is the built-in theme that supplies the rest |
| `0xdeck-widget-theme-colors` | Look of candles, indicators and drawings **per theme** (colors, opacities, line widths and styles, visible candle parts; "colors" below): `{ [panelId]: { [settingKey]: { [theme]: colors, '*': colors before the first save, savedIn: theme of the last save, lineLook: true once widths, styles and visibility are included } } }`. `src/lib/themeColors.ts` splits them off on every save and puts the active theme's colors on every read; all other fields stay shared by the themes. A new setting with colors must read and write through `readThemedRecord` / `writeThemedRecord` (or `themed: true` in `createPanelSettingStore`) and be recolored in `applyThemeColors` (`BtcPerpetualChartPanel.tsx`) |
| `0xdeck-widget-candle-colors` | Per-instance Perp Chart candle appearance. `body`/`border`/`wick` each store `{ visible, rising, falling, opacity }`. Defaults are `#DBDBDB` / `#808080` (Cream and the publication themes have their own, see `src/market/themeDefaultColors.ts`), Body and Wick visible, Borders hidden, opacity 100. Missing/invalid fields fall back per field; only the Candle colors dialog's Save writes it, and theme changes never rewrite it; the colors shown come from `0xdeck-widget-theme-colors` |
| `0xdeck-filled-panels` | Panels that fill a screen after a double-click on their header: `{ [panelId]: { before, filled, above } }` (grid places, `src/lib/fillScreen.ts`; the md and sm layouts have records of their own under `panelId@md` / `panelId@sm`; `above` are the panels that lay above it). A second double-click restores `before` and puts it below `above` again, unless the panel no longer has the place `filled` |
| `0xdeck-panel-stack` | Stacking order `{ [workspaceId]: panelIds }`, the lowest panel first (`src/lib/panelStack.ts`); closed panels that can be reopened keep their place in it. Only a real move or resize, filling the screen or a new panel changes it |
| `0xdeck-chart-notes` | Per-instance Perp Chart note `{ text, width, height }` (note icon next to the gear). Outside the `0xdeck-widget-` prefix so **Clone chart** does not copy it |
| `0xdeck-candle-colors` | Former global candle appearance: read-only starting value of every panel without its own record (legacy `rising`/`falling` seeds all three parts); never written |
| `0xdeck-notes:<workspaceId>` | Notes workspace of one workspace (files, contents, active tab). Written with the **explicit** workspace id of the widget's context (never resolved at save time). The legacy `0xdeck-notes` singleton is read for **Workspace 1 only**, so existing notes survive the upgrade; other workspaces seed from the bundled notes. A mounted panel writes only through its `createNotesSession` (`src/lib/notesSession.ts`): every change is applied to the currently stored notes, so tabs and panels never overwrite each other, and a failed save stays pending and is shown. Files and contents are shared, open tabs and the active note belong to each panel |
| `0xdeck-notes-unreadable:<workspaceId>` | Raw notes payloads that could not be parsed (`string[]`), copied before the bundled notes replace them; removed only by the panel's **Delete copy** |
| `0xdeck-widget-market-exchanges` | Per-instance Perp Chart exchange (`binance` default / `hyperliquid`) |
| `0xdeck-widget-stat-cards` | Per-instance Stat Card `{ exchange }` (`binance` default / `lighter` / `hyperliquid`) |
| `0xdeck-widget-odds-cards` | Per-instance BTC 15m Odds `{ market }` (`polymarket` default / `lighter` / `outfox-chainlink` / `outfox-perp` / `outcome-mark`) |
| `0xdeck-widget-orderbooks` | Per-instance BTC 15m Orderbook `{ market, side, contracts }` (markets as above, `polymarket` default; `up` default / `down`; 1 to 1,000,000, default 100) |
| `0xdeck-widget-binary-volume-profile` | Per-instance volume profile of 15min Binary Zoom `{ isShown, candles }` (shown by default; 1 to 96 15-minute candles, default 16, also the number of candles on the chart) |
| `0xdeck-widget-binary-wide-settings` | Per-instance 15min Binary Wide and 15min Binary Zoom (which ignores `windowSecs`) `{ exchange, windowSecs }` (`binance` default / `hyperliquid`; `60` / `300` / `900` default) |
| `0xdeck-hyperliquid-round-points`, `0xdeck-binance-round-points` | Prices of the 15min Binary widgets on each exchange, about the last 23 minutes as `[[time, price]]`; shared by all panels and saved every 10 seconds and when the page is left |
| `0xdeck-binance-round-progress` | Which past Binance trades are missing among those prices, `{ lastTrade, holes: [{ from, to, beforeId }] }` (`src/market/tradeHoles.ts`); saved with them, so a reload reads only what is missing |
| `0xdeck-binance-requests` | What all tabs have asked Binance's futures API in the last minute, and until when it refuses: `{ blockedUntil, spent: [[time, weight]] }` (`src/market/binanceRequestGate.ts`) |
| `0xdeck-widget-market-intervals` | Per-instance Perp Chart candle interval |
| `0xdeck-widget-market-indicators` | Per-instance enabled market indicators |
| `0xdeck-widget-market-rsi-settings` | Per-instance RSI period and overbought/oversold levels (Perp Chart) |
| `0xdeck-widget-market-position-markers` | Per-instance Position Markers `{ enabled, size }` — toggle (default OFF) plus marker arrow size (`0.5×`–`3×`, step `0.25`, default `1×`). A legacy boolean record migrates on read (toggle kept, size ⇒ default); invalid values fall back to OFF at the default size |
| `0xdeck-widget-position-wallets` | Per-instance Position Markers wallet `{ exchange: 'hyperliquid' \| 'lighter', address, lighterAccountIndex }`, independent of the candle exchange. Unset/invalid ⇒ built-in Hyperliquid wallet; a Lighter index is only kept for `lighter` |
| `0xdeck-position-wallet` | Former global wallet: read-only starting value of every panel without its own wallet; never written |
| `0xdeck-widget-liquidations-settings` | Per-instance Aggregated Liquidations source (`binance` only in V1), pane position (`bottom` default / `top`) and highlight threshold: `thresholdMode` (`off` default / `auto` = largest 10 % of the bars in view / `manual`) with `thresholdUsd` (default 1,000,000); bars below it are faded gray |
| `0xdeck-widget-rolling-vwap-instances` | Rolling VWAP overlay instances with embedded settings per instance (Perp Chart) |
| `0xdeck-widget-rolling-vwap-settings` | Legacy per-panel rolling VWAP settings (read for migration into instances only; not written on save) |
| `0xdeck-widget-rolling-vwap-distance-settings` | Per-instance Rolling VWAP distance pane: the pane's own Rolling VWAP window (`windowSettings`: shared `fixedTimePeriod` Auto/fixed days/hours/minutes + `minBars`, sanitized by `sanitizeRollingVwapSettings`, derived on demand — never persisted as an instance), the two independent signed percentage levels `upperLevelPercent` (default +1) / `lowerLevelPercent` (default -1, anchored at the 0 % crossing), `thresholdGlow` (default on) and the distance-line color/opacity/width/style. Reads sanitize per field: an invalid level falls back to that field's default, a pair not anchored at zero (`upper < 0` or `lower > 0`) falls back to the default `+1/-1`, and earlier unsigned records keep their magnitudes (`upperThresholdPercent`/`lowerThresholdPercent` ⇒ `+upper`/`-lower`, single `thresholdPercent` ⇒ `+t`/`-t`). There is no source field: the pane always computes its own centre, the earlier `standardWindowSettings` name is accepted as the window's legacy alias, and the retired `sourceInstanceId`/`standardWindowSource` fields are dropped on read |
| `0xdeck-widget-fixed-range-vp-instances` | Fixed-range volume profile instances (Perp Chart) |
| `0xdeck-widget-rectangle-instances` | Rectangle/box drawing instances (Perp Chart) |
| `0xdeck-widget-line-instances` | Line drawing instances (Perp Chart) |
| `0xdeck-widget-anchored-vwap-instances` | Anchored VWAP drawing instances (Perp Chart) |
| `0xdeck-widget-market-pane-heights` | Per-instance heights of the RSI, Rolling VWAP distance and Aggregated Liquidations panes relative to the candle pane, `{ [role]: ratio }`; written only after the user drags a pane border, so untouched charts open with equal panes |
| `0xdeck-widget-market-chart-viewports` | Per-instance Perp Chart viewport by candle interval |

**Saving (required):** write `localStorage` only through `writeStorage` / `writeStorageOrThrow` (`src/lib/browserStorage.ts`), which report a failed save in the app (`StorageNotice`). Keep the `0xdeck-` prefix: the backup (`src/lib/appBackup.ts`) copies every key that has it. Drawing lists go through `src/lib/instanceMerge.ts`, so two tabs showing the same chart keep each other's drawings.

All `0xdeck-widget-*` keys are **workspace-private in practice**: they are keyed by the panel instance id, and every workspace creates its own instance ids (chart configs, indicators, drawing instances, RSI, liquidations and viewports therefore never leak across workspaces). `0xdeck-theme` is global.

Invalid saved theme ids fall back to `neutral`. Older browser data from pre-0xDeck builds is not migrated automatically.

**Workspace screens:** `m` then `1`–`9` scrolls the outer workspace scroller to screen positions 1–9 (`screenNavigationShortcuts.ts`). The screen position is the scroller's offset, so it is per tab and shared by every workspace in that tab (switching workspaces keeps the current screen; there is no per-workspace scroll memory). The tab's active screen index is stored **per tab** in `sessionStorage` under `0xdeck-workspace-screen` (`0`…`8`, not workspace-scoped): it is written on every screen change (`m` + digit jump, Screen Lock alignment, debounced wheel/scrollbar settle) and restored once after a refresh, as soon as the viewport measurement produced the virtual extent (clamped by `resolveLockedWorkspaceScreenScrollTop`, no animation, also updates `activeScreenIndexRef`). An invalid, out-of-range or missing value — or storage that is unavailable/throwing — falls back to Screen 1, and a new tab starts on Screen 1. A wrapper inside `.workspace-scroller` reserves a virtual 9-viewport extent so empty screens stay reachable without moving any widget. The right-side bar's **Screen Lock** button (`App.tsx`, in-memory) pins the workspace to the active screen: manual scrolling snaps back to the active screen's exact top, `m` + digit still jumps, and viewport resize re-aligns. Lock math is pure in `screenNavigationShortcuts.ts`. Outer `.workspace-scroller` and panel `.panel-body` use hidden scrollbars (`App.css`); both regions remain scrollable.

Backend state: `backend/.canvas-state.json` (parquet folder path, gitignored).

Backend persistence: normalized Binance USD-M liquidation history is stored in `backend/.liquidations.sqlite3` (gitignored, WAL mode; override with `OXDECK_LIQUIDATIONS_DB`). Collection runs continuously while the backend is started (not only while a chart is open) and serves `GET /api/market/binance/usdm/btcusdt/liquidations/history` (newest-first event pages) and `GET /api/market/binance/usdm/btcusdt/liquidations/buckets` (one SQL `GROUP BY` per chart interval over `[from, to)`, no bucket table or schema change; `time` is the bucket open in seconds and `long`/`short` are summed notionals). In `relay` mode the chart reads buckets at **every** interval for the loaded candle range (Issue #300) and never pages the event endpoint; a `truncated` response or a client-side bucket-cap narrowing shows an explicit coverage notice. Every row carries `source`: `live` for the collector, `import` for rows backfilled from historical force-order parquet by `backend/scripts/import_liquidation_parquet.py` (which stores the source's order price in `order_price` and uses `trade_time = event_time` as its documented fallback, because that recorder never persisted Binance's `o.T`). Schema changes are additive and idempotent, so an existing database keeps working and its live rows stay `source='live'`. There is no upstream backfill beyond the collector and that importer. Tests disable the collector with `OXDECK_DISABLE_LIQUIDATION_COLLECTOR=1`.

**Binance request limit (required).** Binance counts 2400 weight per minute for one internet address, and bans an address that goes on asking while it is refused, for longer each time. Every request to `fapi.binance.com` goes through `requestBinanceRows` (`src/market/binanceRequest.ts`), never through `fetch` or `requestMarketRows`: it adds up what all tabs spend, keeps the detail of the 15min Binary line (budget `detail`) far below the candles (`candles`), and sends nothing while Binance refuses. State the real weight of a new endpoint.

**Chart request volume (Issue #238).** One relay connection per channel however many panels render it (`subscribeWidgetStream` → `src/lib/streamSubscriptionRegistry.ts`); identical market reads are joined or reused by request key (`src/lib/requestCache.ts`) for klines, context, history, liquidation pages and the bucket window. The Aggregated Liquidations pane has **one** data path (`src/market/aggregatedLiquidationsBuckets.ts`): one bucket window per loaded candle window at every interval, so there is no event walk and, in `relay` mode, no `liquidations` socket in the panel (the event-paging modules stay for the liquidation event marks work that imports them). By default (`direct`) nothing is requested: the pane and the event marks use what the page's one `forceOrder` socket has brought (`src/market/liveLiquidations.ts`), and that socket stays open once a panel has used it; in `relay` mode the bucket window is re-read once per `AGGREGATED_LIQUIDATIONS_BUCKETS_LIVE_REFRESH_MS` (**5 s**) per panel and the panel ticks are wall-clock phase-aligned, so panels showing one window refresh together; a settled window is then reused for `AGGREGATED_LIQUIDATIONS_BUCKETS_SHARE_TTL_MS` (1 s). The share TTL must stay **strictly below** the refresh period: `requestCache` measures it from when the response settles, so a TTL equal to the period makes every second tick a cache hit and halves the live refresh rate. The overlay projects only the buckets inside the time scale's visible range (binary search in `aggregatedLiquidationsRenderGeometry.ts`), so a per-paint geometry build stays O(visible) even at the 20 000-slot cap. `candleRangeRevision` is bumped **only** when the loaded candle window really changed, never for a notice-only refresh.

## Run & build

Use the [setup guide](CONTRIBUTING.md#set-up) for installation, ports and commands. Use `npm ci` for a clean locked install, `npm run build` for the frontend build and `npm run dev` only for an explicitly requested local run. The default frontend can run without the optional Python service. For relay or backend work, follow the [backend guide](backend/README.md) and the selected path’s network requirements.

## Verification

Use the [change and check table](CONTRIBUTING.md#verification) to select required checks. Apply the affected standards and issue criteria. For code changes, include relevant automated checks and regressions. For data contracts, cover the affected inputs, outputs and compatibility. For documentation, check the changed text, examples, references, anchors and any targeted assertions.

- Find the commands run by [PR checks](.github/workflows/pr-checks.yml) under [Automated checks](CONTRIBUTING.md#automated-checks). Record local and CI outcomes separately.
- See [Targeted checks](CONTRIBUTING.md#targeted-checks) for browser specs, performance and legacy helper tests. For a chart benchmark, use [the performance guide](perf/README.md) and the chart standard’s measurement rules.
- A browser-visible change needs a local preview at the revision under review. Include the branch and head SHA, environment, commands, ports, scenarios, results and who performed the check. A screenshot alone cannot confirm interaction. Record automation and manual checks separately. Explain why a preview is inapplicable or why it could not run.
- For a widget, trace its definition to the body and menu. Check the [definition of done](docs/WIDGET-STANDARD.md#definition-of-done), including instance ownership, data states and registration. For a concrete change, see the [clock example](CONTRIBUTING.md#example-of-a-scoped-widget-contribution).
- When the head changes, follow the [revision rules](CONTRIBUTING.md#when-a-revision-changes). Identify stale or missing evidence. An unexecuted check remains unverified.

## Handoff

Use the [development task template](.github/ISSUE_TEMPLATE/development-task.md) for the task record and the [PR template](.github/pull_request_template.md) for changes and verification. Keep project documentation, issue descriptions and handoffs in English. A new contributor should be able to continue from GitHub alone.

1. When the task reaches its turn, the scope is settled and issue creation is authorized, link the issue and roadmap item in both directions. Keep priorities in the roadmap. Put the detailed steps, exclusions, acceptance criteria and ongoing handoff in the issue.
2. Record the decision and rationale, full commit SHA, UTC update time and links to the relevant standards, PR and checks. Map results to criteria. Separate completed work from failed, skipped, stale and pending checks.
3. Treat [documentation updates](docs/README.md#keep-records-current) as part of completion. Update affected material in the same change. Keep implementation, owner merge and verified deployment distinct. A change with outstanding required evidence or documentation stays open.
4. On pause or transfer, name the last verified step, remaining work, blocker, decision owner and the first action that can resume progress. Follow the [handoff fields](docs/product/templates/04-EVOLUTION-ROADMAP.md#13-agent-handoff). If GitHub writes are outside the assignment, return the proposed handoff to the user and identify what still needs recording.

Keep private audit records outside the repository. A development task that originates in a review needs a self-contained public description with safe acceptance criteria. Never require a contributor to open a private evidence folder.

## Extended docs

- [README.md](README.md) — project overview, quick start
- [docs/USAGE.md](docs/USAGE.md) — how to use the app; update it when a control it names changes
- [CONTRIBUTING.md](CONTRIBUTING.md) — setup, checks and pull requests for all contributors
- [SECURITY.md](SECURITY.md) — private security reports
- [docs/README.md](docs/README.md) — documentation index
- [docs/WIDGET-STANDARD.md](docs/WIDGET-STANDARD.md) — normative widget rules
- [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) — add/customize widgets
- [docs/CHART-OBJECT-STANDARD.md](docs/CHART-OBJECT-STANDARD.md) — normative chart tool / indicator rules
- [docs/CHART-PERFORMANCE-AUDIT.md](docs/CHART-PERFORMANCE-AUDIT.md) — chart object performance inventory, measured evidence and unmeasured risks
- [docs/THEME-GUIDE.md](docs/THEME-GUIDE.md) — add/customize themes
- [docs/DEPLOY.md](docs/DEPLOY.md) — 0xViz Pages deployment, verification, recovery and the legacy 0xDeck boundary
- [docs/NEXT-STEPS.md](docs/NEXT-STEPS.md) — roadmap
- [backend/README.md](backend/README.md) — API reference
