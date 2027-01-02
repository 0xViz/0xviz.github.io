# How 0xViz works and what launch review covers

**0xViz Launch Master Audit · Foundation 1/3 · v1.0**

Open Source Release Readiness Process

> **Decision question** — If we introduce this version to a wider audience, can a newcomer understand where the data comes from and preserve their work? Can a developer independently run and extend the project?

The [repository](https://github.com/0xViz/0xviz.github.io) and [app](https://0xviz.github.io/) were public when this work began. Launch here means the first broad announcement. Repository visibility, release tagging, deployment and announcement are separate decisions.

These are documented expectations to investigate. Each needs target-specific verification.

## 1. Three perspectives

| Reader | Goal | Important experience |
|---|---|---|
| First visitor | See a BTC chart and write a note without an account | First load, sample content, provenance and interruption state |
| Returning user | Keep layouts, drawings and notes across workspaces | Tab behavior, storage failures, migrations, backups and recovery |
| Developer | Clone the repository and add a panel | Setup, optional services, widget contract, contribution and reporting |

0xViz centers on a **customizable workspace for market research**. Users arrange charts, notes and market panels together. One widget definition can create independent instances. The announced app scope excludes account creation, collecting private keys, requesting signatures and placing orders. The possibility of building an execution interface conveys no such capability in the app.

## 2. Which version?

**Writing reference** — Local 0xViz `main` at `efedbdb3bece119d717a29311773a556a16fbabe`. This identifies the local HEAD read during original preparation. Identify the audit target and live revision separately.

Keep the following surfaces distinct in `SCOPE.md`. Leave unknown matches open.

| Surface | Identity to record | Limit |
|---|---|---|
| Source | Repository, full SHA, local differences and accessible history | A single commit cannot establish all history or GitHub settings. |
| Local app | Source, run mode, browser, dimensions, data mode and fixtures | Conclusions apply under matching conditions. |
| GitHub Pages | URL, observation time, deployment record and live SHA if known | Loading a URL cannot establish revision identity. |
| GitHub project | Repository, page or setting, access level and time | An invisible setting may still be active. |
| Optional backend | Service version, configuration type and read path | Limit conclusions to the selected service and path. |

Never choose by branch or folder name alone or blindly follow legacy paths. On target changes use [agent handoff rules](AGENT-RULES.md).

## 3. Data paths behind a screen

```text
GitHub Pages → 0xViz in the browser
               ├─ Workspace → panel instances → browser storage ↔ backup file
               ├─ Perp Chart → live and historical candles → selected exchange
               ├─ Position markers → trades for the chosen public account
               ├─ Liquidations → live stream since the page connected; stored history only in relay mode
               ├─ Other panels → relevant providers or local clock
               └─ Optional relay → FastAPI for supported reads
```

Arrows describe functional dependencies. They grant no provider access.

| Distinction | 0xViz context | Audit implication |
|---|---|---|
| Chart and source | Perp Chart may read Binance USD-M or Hyperliquid candles. Indicators may depend on another source. | Record venue, data type, interval and unit per series. |
| Account and chart | Markers may use a Hyperliquid or Lighter account, including a sample. | Never infer ownership from the candle venue or attribute samples to the user. |
| Live and historical | Live Binance liquidations start when the page connects. Stored history exists only in relay mode, from your own backend. | Current events cannot establish historical completeness. |
| Direct and relay | Default browser reads differ from `VITE_MARKET_DATA_SOURCE=relay`. Some panels stay direct in relay mode. | Record the actual path per panel. A mocked `/api` response cannot establish exchange connectivity. |
| 15-minute panels | Time, price, book and settlement terms may use different sources. | A matching duration or BTC label alone says nothing about settlement equivalence. |
| Local data and backups | Notes, layouts and preferences live in the browser. Exports can span workspaces. | Treat backups as personal content. Use synthetic examples. |

**0xViz and 0xDeck** — GitHub Pages serves 0xViz. Exclude legacy infrastructure instructions from 0xViz publishing. Historical data is a dependency. Its internals and the old repository need separate scope. Browser keys beginning `0xdeck-` belong to the storage format. Assess visible renaming and migration separately.

## 4. State ownership

| Level | Example | Interpretation |
|---|---|---|
| Browser | Theme and custom palettes | Multiple workspaces may share a theme. |
| Tab | Active workspace and screen position | Tab two cannot select the write target for tab one. |
| Workspace | Panel list, layout and notes | Notes panels in one workspace may share file content. |
| Panel instance | Chart preferences, drawings, account, open note tabs | Two instances of one type should retain independence. |

When tab one shows A and tab two selects B, a note written in tab one belongs to A. Check both whether it saved and whether it reached A.

## 5. Starting points in the project

Paths are relative to the selected **0xViz source repository**. Start with `AGENTS.md` and `docs/README.md`, then use the relevant guide. Record replacements and rationale for moved paths.

| Topic | Primary references | Areas |
|---|---|---|
| Promises and user journeys | `README.md`, `docs/PRODUCT-POSITIONING.md`, `docs/USAGE.md` | A09, A12, A16 |
| Shell and widget model | `src/App.tsx`, `src/widgets/registry/definitions.tsx`, `src/panels.ts`, `docs/WIDGET-STANDARD.md`, `docs/WIDGET-GUIDE.md` | A03, A04, A13 |
| Storage, notes and backup | `src/layoutStorage.ts`, `src/lib/workspaceStorage.ts`, `src/lib/notesSession.ts`, `src/lib/appBackup.ts` | A01, A02, A06 |
| Charts, time and calculations | `src/market/`, `docs/CHART-OBJECT-STANDARD.md`, `docs/CHART-PERFORMANCE-AUDIT.md` | A05, A07, A08 |
| Network and backend | `src/api/client.ts`, `src/widgets/stream/`, `src/market/liveLiquidations.ts`, `backend/README.md` | A01, A05, A06, A07 |
| Provenance, distribution and contribution | `LICENSE`, `docs/licenses/`, `patches/`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/` | A02, A10, A11, A14 |
| Development and release | `CONTRIBUTING.md`, `package.json`, `.github/workflows/pr-checks.yml`, `.github/workflows/pages.yml` | A08, A13, A15 |

## 6. Evidence limits

- Derive expected behavior from product guidance or project standards. Seek separate target-specific evidence of actual behavior.
- Use previous reviews, benchmarks and roadmap entries to frame questions. Match each claim to current scope before carrying it forward.
- “Opens without an account” defines a promise. A successful first load requires an observation on that version.

**Read next** — [AGENT-RULES.md](AGENT-RULES.md) defines authority and handoffs. [EVALUATION.md](EVALUATION.md) connects evidence to decisions.
