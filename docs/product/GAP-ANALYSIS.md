# Gap Analysis · 0xViz at `7ec3886`

**0xViz · Product Evolution · 3/4 · Record GA-20270101-01** · [Method](templates/03-GAP-ANALYSIS.md) · [Current state](CURRENT-STATE.md) · [Vision](PRODUCT-VISION.md)

> Which goals are met, what needs to change, and what supports that judgment?

> **Snapshot of `7ec3886`, not of the current `main`.** For what changed since then and for the current status, see [Where work stands](../NEXT-STEPS.md#where-work-stands). The roadmap that V-002 and GAP-001 call missing now exists, the launch review has started, and a first handoff rehearsal (GAP-004) has run; see [TASK-009](https://github.com/0xViz/0xviz.github.io/issues/331).

**Status: comparison complete for this pass, interim until the launch audit reports · revision 4.** Revision 2 (2027-01-01 02:49 UTC) completes every gap card, adds acceptance criteria where missing (including GAP-016), corrects timestamps and the M10 assessment after an independent review; see [Revision history](#revision-history). This record compares [CS-20270101-01](CURRENT-STATE.md) with the [product vision](PRODUCT-VISION.md). It keeps approved decisions, proposals and open questions apart. It sets no implementation order, assigns no work and makes no launch decision. Questions that need sensitive detail were referred to the private audit record and appear here only as referrals.

## 01 Assessment Scope

| Field | Record |
|---|---|
| Analysis | GA-20270101-01 · revision 1 written 2027-01-01 02:31–02:34 UTC (committed 02:34:25 UTC) · revision 2 on 2027-01-01 02:46–02:49 UTC · revision 3 on 03:04–03:06 UTC (committed 03:05:44) · revision 4 on 08:10–08:11 UTC (review follow-up) · prepared by an AI agent for the project owner under the same authority as CS-20270101-01 |
| Ideal state | [PRODUCT-VISION.md](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/docs/product/PRODUCT-VISION.md) v1.0 at `7ec3886` · approved priorities, decisions and principles |
| Current state | [CS-20270101-01](CURRENT-STATE.md) · `7ec38867e17da381c7ab9537912b4ba7e3280a99` |
| Conditions | Source, local build and unit tests; published site in one cloud browser with unknown region; no Playwright; no relay |
| Scope | Every approved goal in the vision. Design proposals and open questions go to the decision list in section 16. Exclusions named by the vision (first-party order execution, wallet connection, keys, traditional-market feeds) stay excluded. |
| Launch references | No audit run exists yet. [EVALUATION](../audit/foundation/EVALUATION.md#1-define-the-check-before-observing-results) makes A14-007 and A14-008 `REQUIRED` for the first X announcement, plus A01-009, A06-009, A06-010, A07-009, A07-010, A08-008 and A12-007. |
| Unknowns | Browser-level behavior of most capabilities, provider reachability by region, liquidation host coverage, marker accuracy. Owner: audit. Next step: audit scope and checklist. |

## 02 Vision Mapping

| ID and vision reference | User, condition and outcome | Decision | Scope |
|---|---|---|---|
| V-001 · [Approved priorities](PRODUCT-VISION.md#approved-priorities) 1 | The existing version is verified, relevant problems fixed and fixes verified before announcement | approved | in |
| V-002 · Approved priorities 2 | GitHub shows verified gaps with priorities and dependencies before announcement | approved | in |
| V-003/a–f · [Agent-First Repository](PRODUCT-VISION.md#agent-first-repository) | A new agent given the URL picks the next task, cites GitHub records and stays within authority (six principles) | approved | in |
| V-004 · [First visit](PRODUCT-VISION.md#first-visit) | A visitor starts on an empty canvas with Widgets, Workspaces and Build with AI paths | approved | in |
| V-005 · First visit | Built-in widgets and presets work without an agent | approved | in |
| V-006 · [Build with AI](PRODUCT-VISION.md#build-with-ai) | Copy MCP connection details, follow steps, import the agent's file | approved | in |
| V-007 · [Creating through conversation](PRODUCT-VISION.md#creating-through-conversation) | An agent discovers capabilities and limits through MCP and delivers an importable file | approved principle | in |
| V-008/a–d · [Open Data](PRODUCT-VISION.md#open-data-philosophy) | Each feed offers open access, transparency, verifiability and permissionless access | approved | in |
| V-009 · [Browser use without sign-in](PRODUCT-VISION.md#browser-use-without-sign-in) | Open, arrange and explore public data without account or wallet | approved | in |
| V-010 · Browser use without sign-in | Track a public address read-only per panel; panels stay independent | approved | in |
| V-011 · Read-only tracking | Fills, open positions and PnL each supported independently | approved | in |
| V-012 · [Support boundaries](PRODUCT-VISION.md#official-support-boundaries) | No first-party order routing, wallet connection or key handling | approved | in (as a constraint) |
| V-013 · [Local-first storage](PRODUCT-VISION.md#local-first-storage-and-ownership) | No account; data in the browser; full export and restore; self-hostable; external sources documented | approved | in |
| V-014 · [Markets and sources](PRODUCT-VISION.md#markets-and-sources) | Connectors declare instruments and feeds; only supported choices offered | approved (labelling is a design proposal) | in |
| V-015 · [From an idea to a working widget](PRODUCT-VISION.md#from-an-idea-to-a-working-widget) | A hand-written widget file is imported in the browser without rebuilding | approved | in |
| V-016 · same | An agent-produced file uses the identical import path | approved | in |
| V-017 · Documentation for combining parts | Components document inputs, outputs, permissions and neighbours | approved | in |
| V-018 · [Personal widget library](PRODUCT-VISION.md#personal-widget-library) | Import once, reuse across workspaces, export a standalone file | approved | in |
| V-019 · [Widget communication](PRODUCT-VISION.md#widget-communication) | Link selected instances; unlink stops updates | approved | in |
| V-020 · [Permissions and isolation](PRODUCT-VISION.md#permissions-and-isolation) | Review, approve, inspect and revoke widget access | approved | in |
| V-021 · [Workspace portability](PRODUCT-VISION.md#workspace-portability-and-sharing) | Export one workspace without personal data | approved | in |
| V-022 · [AI-native workspace creation](PRODUCT-VISION.md#ai-native-workspace-creation) | An agent returns a workspace file with panels and links | approved | in |
| V-023 · [Chart as an extensible widget](PRODUCT-VISION.md#the-chart-as-an-extensible-widget) | Indicators, drawing tools, overlays and data layers as modular extensions | approved | in |
| V-024 · [Design principles](PRODUCT-VISION.md#design-principles) | A timer has no chart or exchange dependency; visualizations reuse data infrastructure | approved | in |

| Target and condition | Current behavior | Assessment, evidence and limits | State and reason | Gap or question |
|---|---|---|---|---|
| V-001 | Candidate published; builds and unit tests pass | CS E-002 to E-008; no browser automation (E-009) | `Unverified` — audit not yet run | GAP-002, GAP-003 |
| V-002 | NEXT-STEPS has a stale baseline and no prioritized tasks | CS section 13 | `Missing` — no roadmap from verified gaps yet | GAP-001 |
| V-003/a–f | AGENTS.md, CONTRIBUTING, templates and audit package exist | CS CAP-025; rehearsal not performed | `Unverified` | GAP-004 |
| V-004 | Populated Workspace 1; one path (built-in widgets) | CS CAP-002, E-010, E-011 | `Misaligned` — default contradicts the approved decision | GAP-005 |
| V-005 | Built-ins work without an agent; no presets | CS CAP-003 | `Partial` | GAP-005 |
| V-006 | No MCP or import | CS E-018 | `Missing` | GAP-008 |
| V-007 | No MCP server or capability description | CS E-018 | `Missing` | GAP-008 |
| V-008/a Open Access | Source uses public endpoints without keys and names history limits; access observed only for Hyperliquid | CS section 10, E-010, E-012 | `Unverified` — Binance, Polymarket and Lighter did not load from the assessment network (cause unknown) | GAP-002 |
| V-008/b Transparency | Source labels for cross-venue series are defined in code and asserted by a unit test, and stated in the docs | CS section 10 | `Unverified` — labels not yet observed in the browser; registry metadata is incomplete (GAP-009) | GAP-003 |
| V-008/c Verifiability | No raw data view or export found | CS E-018 | `Missing` within the search boundary | GAP-011 |
| V-008/d Permissionless | No sign-in; some providers unreachable from the assessment network | CS E-010, E-012 | `Unverified` by region | GAP-002 |
| V-009 | App opened without account or wallet on one network; Hyperliquid data loaded; arranging panels not observed | CS CAP-001, CAP-011/b | `Unverified` — not every condition observed | GAP-002, GAP-003 |
| V-010 | Per-panel wallet, read-only | CS CAP-014, unit tests | `Unverified` in browser | GAP-003 |
| V-011 | Fills as markers; no open positions or PnL | CS section 09 | `Partial` | GAP-012 |
| V-012 | No order routing, wallet signing or key handling found | CS E-018 (third search) | `Implemented` as a constraint, within the search boundary | — |
| V-013 | Browser storage, full backup, no account; history host outside the repo | CS CAP-006, CAP-010, CAP-020 | `Partial` — self-hosting the full feature set depends on an external host | GAP-013 |
| V-014 | Provider modules per venue; BTC only; no connector declaration | CS M04, section 08 | `Partial` | GAP-014 |
| V-015 | Source-only extension: a widget needs a registry edit and a rebuild, but no core change | CS M01, M10, E-015 | `Missing` for browser import | GAP-006 |
| V-016 | — | CS E-018 | `Missing` | GAP-006, GAP-008 |
| V-017 | Widget standard, guide and starter; no per-component input/output/permission reference | CS section 12 | `Partial` | GAP-007 |
| V-018 | Multiple instances of built-ins; no library or export of a definition | CS CAP-004 | `Partial` | GAP-006 |
| V-019 | Shared feeds only; no user links | CS M09 | `Missing` | GAP-010 |
| V-020 | No permission model; `data` metadata omits dynamic sources | CS E-018, section 04 | `Missing` | GAP-009 |
| V-021 | Full backup only, includes personal data | CS CAP-010 | `Partial` | GAP-015 |
| V-022 | — | CS E-018 | `Missing` | GAP-008 |
| V-023 | Indicators and tools in source under one standard; no plug-in path | CS M06, M07 | `Partial` | GAP-016 |
| V-024 | Countdown and Market Times import no market or network code; chart indicators reuse shared market modules | CS CAP-017, M08, E-018 (third search) | `Implemented` at source level | — |

### Gap cards

| Field | GAP-001 · Evolution roadmap is not yet on GitHub |
|---|---|
| Ideal State Reference | V-002 · approved priority 2 |
| Current State Reference | CS section 13, 14 · [NEXT-STEPS at `7ec3886`](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/docs/NEXT-STEPS.md) |
| Gap Description | The single active roadmap names `efedbdb` as baseline, says the live revision is unverified and marks no task `Ready`. No prioritized gaps, dependencies or task cards exist. |
| Root Cause | Planning records were deliberately paused until current-state evidence existed (NEXT-STEPS "What is needed first?"). |
| User Impact | Contributors and agents cannot pick up work; announcement readers cannot see direction with priorities. |
| Architectural Impact | None. |
| Required Capabilities | Roadmap per [method 04](templates/04-EVOLUTION-ROADMAP.md) built from this analysis; baseline `7ec3886`; task cards with acceptance criteria. |
| Dependencies | This record; owner approval of priorities. |
| Estimated Complexity | Low (documentation) · owner decisions are the uncertain part |
| Recommended Approach | Update NEXT-STEPS in place from section 16's handoff. Keep launch remediation and post-launch evolution in separate phases. |
| Acceptance Criteria | A signed-out visitor opens NEXT-STEPS from README and finds the current baseline, phases, ordered tasks with dependencies and status, and one `Ready` item or a named blocker. |
| Timing and basis | `Launch Blocker` · approved priority 2 and EVALUATION, which makes A14-007/roadmap `REQUIRED` |

| Field | GAP-002 · Default data sources may be unreachable for some visitors |
|---|---|
| Ideal State Reference | V-008/d, V-009 · first visit |
| Current State Reference | CS CAP-011/a, CAP-016 · E-010, E-012 |
| Gap Description | From the assessment network the default Perp Chart (Binance) showed "Could not load data" and retried; Polymarket and Lighter rows stayed empty. Hyperliquid data loaded. |
| Root Cause | Unconfirmed. Hypotheses: provider restrictions by region, the cloud network, or rate limits. Needs observation from other networks. |
| User Impact | A first visitor from an affected network sees an error in the first panel. Workaround: switch to `HL`. |
| Architectural Impact | Default exchange selection, first-visit copy and error state. Preserve the per-panel exchange choice and the Binance request gate. |
| Required Capabilities | Evidence of reachability by region; a documented fallback or a clear message for an unavailable default. |
| Dependencies | Audit scope (A06, A09, A16); owner decision on defaults and announcement wording. |
| Estimated Complexity | Unknown until the cause is known |
| Recommended Approach | Reproduce from at least two other networks and a residential connection before any change. If regional, decide whether to change the default, add a notice or state the limit in the announcement. |
| Acceptance Criteria | From each network in the agreed support matrix, a fresh visit shows a loading chart or an accurate message naming the provider and the alternative. |
| Timing and basis | `Pre-Launch Improvement`, referred to the audit as a possible blocker. No audit record yet. |

| Field | GAP-003 · No browser-level automated evidence for the candidate |
|---|---|
| Ideal State Reference | V-001 |
| Current State Reference | CS E-002, E-009 · 14 capabilities rest on unit tests only |
| Gap Description | PR checks run no Playwright. The 64 e2e specs were not run for `7ec3886` in CI or in this assessment. The suite runs desktop Chromium only (default 1440 × 900; 24 specs set other sizes from 375 × 700 to 1800 × 700). No supported browser and device matrix is documented. |
| Root Cause | Confirmed for CI: the workflow omits e2e. Local: the assessment environment blocks browser downloads. |
| User Impact | Regressions in panels, storage or two-tab behavior could reach the published site unnoticed. |
| Architectural Impact | CI workflow and test infrastructure only. |
| Required Capabilities | A recorded e2e run on the candidate; a support matrix (A08-008 `REQUIRED`). |
| Dependencies | Owner decision on supported browsers and devices; an environment with Playwright browsers. |
| Estimated Complexity | Medium |
| Recommended Approach | Run the suite once on the candidate in an authorized environment and record results. Decide separately whether CI should run it. |
| Acceptance Criteria | An e2e run on `7ec3886` or its successor with pass, fail and skip counts per spec, linked from the audit record. |
| Timing and basis | `Pre-Launch Improvement` · evidence needed by A08-008 |

| Field | GAP-004 · Independent handoff not yet rehearsed |
|---|---|
| Ideal State Reference | V-003/a–f · Agent-First Repository |
| Current State Reference | CS CAP-025, section 14 |
| Gap Description | The six principles have not been tested with only the repository URL and "Pick up the next roadmap task". |
| Root Cause | The owner scheduled the rehearsal after the roadmap. |
| User Impact | Contributors and agents may need history that is not on GitHub; unknown until rehearsed. |
| Architectural Impact | None. Documentation and GitHub records only. |
| Required Capabilities | A14-008 rehearsal with six separate observations. |
| Dependencies | GAP-001 (the rehearsal needs a roadmap to select from). |
| Estimated Complexity | Low |
| Recommended Approach | Run the rehearsal with a fresh agent that has no prior chats or memory, record the six rows with GitHub links, then fix any missing context in documentation. |
| Acceptance Criteria | Six A14-008 rows are recorded with GitHub links. Each row either passes or names the missing record, its owner and the next step. |
| Timing and basis | `Launch Blocker` if any `REQUIRED` row fails · EVALUATION makes A14-008 `REQUIRED` |

| Field | GAP-005 · First visit differs from the approved design |
|---|---|
| Ideal State Reference | V-004, V-005 |
| Current State Reference | CS CAP-002, E-010, E-011 |
| Gap Description | New visitors get Perp Chart and Notes, not an empty canvas. Add widget offers built-ins only; no workspace presets or Build with AI path. |
| Root Cause | The vision was written after the current default. |
| User Impact | Today's default shows a chart at once, which some visitors may prefer. It does not introduce the creation paths. |
| Architectural Impact | `DEFAULT_ACTIVE_PANELS`, Add widget menu, preset format (new). |
| Required Capabilities | Preset workspaces; an Add widget entry for each of the three paths. |
| Dependencies | Presets need a workspace file format (GAP-015); Build with AI needs GAP-006 and GAP-008. |
| Estimated Complexity | Medium (presets) to high (AI path) |
| Recommended Approach | Keep today's default for the announcement and describe it accurately. Introduce presets first, then switch the first visit to an empty canvas once presets and at least one other path exist. |
| Acceptance Criteria | A fresh profile shows an empty canvas; Add widget shows Widgets, Workspaces and Build with AI; the first two complete without an agent. |
| Timing and basis | `Evolution`. Changing today's default before launch would be a new feature. |

| Field | GAP-006 · No standalone widget file, browser import or library |
|---|---|
| Ideal State Reference | V-015, V-016, V-018 |
| Current State Reference | CS M01, M10, E-015, E-018 |
| Gap Description | Widgets are compiled into the app. A new widget needs a source checkout, a registry edit and a rebuild (M01, M10). There is no file format, loader, runtime or library. |
| Root Cause | The architecture uses a compile-time source registry at this stage. |
| User Impact | Only developers with a checkout can add widgets; users cannot share or import one. |
| Architectural Impact | High: file format and versioning, isolated execution, registry at runtime, storage of definitions. Preserve existing instance IDs and `0xdeck-*` keys. |
| Required Capabilities | A versioned widget file format, a browser loader that validates it, a runtime registry, storage for imported definitions and a library view. |
| Dependencies | Open decisions in section 16 (file format, runtime, permission scope); GAP-009. |
| Estimated Complexity | High |
| Recommended Approach | Decide the file format and isolation model first, prototype with the local countdown, and keep built-ins on the same registry contract so both paths converge. |
| Acceptance Criteria | Import a compatible countdown in the browser without modifying or rebuilding the source; approving makes it available in Add widget; cancelling leaves the workspace unchanged; a second workspace can add it without a new upload. |
| Timing and basis | `Foundation` |

| Field | GAP-007 · Component contracts are not documented for combination |
|---|---|
| Ideal State Reference | V-017 |
| Current State Reference | CS section 12, M05, M08 |
| Gap Description | The widget standard covers registration and data modes. There is no reference of reusable feeds and calculations with their inputs, outputs and units (for example, what a CVD widget would consume). The data query type supports only `candles`. |
| Root Cause | Documentation grew around built-in widgets rather than reusable parts. |
| User Impact | Developers reverse-engineer feeds and helpers from source before they can combine them. |
| Architectural Impact | Medium: feed and calculation modules need stable, documented signatures. |
| Required Capabilities | A component reference listing each reusable feed and calculation with inputs, outputs, units, time basis and example consumers. |
| Dependencies | GAP-014 for feed contracts. |
| Estimated Complexity | Medium |
| Recommended Approach | Start with the trade and candle feeds and two calculations (VWAP, volume profile), document them from existing tests, then extend. |
| Acceptance Criteria | A developer can trace trade fields, timestamps and the output series for one calculation widget from the documentation alone, and the example compiles. |
| Timing and basis | `Foundation` |

| Field | GAP-008 · No AI and MCP path |
|---|---|
| Ideal State Reference | V-006, V-007, V-016, V-022 |
| Current State Reference | CS E-018 |
| Gap Description | No MCP server, tool descriptions, connection guide or import for agent output. |
| Root Cause | Planned future capability; not started. |
| User Impact | People who do not write code cannot create widgets or workspaces. |
| Architectural Impact | High: an MCP server that exposes the widget contract and produces importable files. |
| Required Capabilities | MCP tools for capability discovery and file generation, a connection guide, and the import path from GAP-006. |
| Dependencies | GAP-006, GAP-009, GAP-015; open decision on a companion skill. |
| Estimated Complexity | High |
| Recommended Approach | Build after the file format exists, exposing the same rules developers use, so both routes share one contract. |
| Acceptance Criteria | The vision's "two messages, one timer" scenario completes through an agent, and the resulting file opens without the agent. |
| Timing and basis | `Evolution` |

| Field | GAP-009 · No permission and isolation model |
|---|---|
| Ideal State Reference | V-020; supports V-015 |
| Current State Reference | CS section 04 (five live panels declare `data: none`), E-018 |
| Gap Description | Built-in widgets run with full page access. Registry metadata does not list every network destination, so it cannot serve as a permission declaration. |
| Root Cause | All widgets are trusted, first-party source today. |
| User Impact | None today; becomes a safety risk once third-party widgets can be imported. |
| Architectural Impact | High: execution boundary, storage partitioning, network mediation. |
| Required Capabilities | Declared permissions per widget, a review screen, revocation, and enforcement at runtime. |
| Dependencies | Decision on per-definition or per-instance permissions. |
| Estimated Complexity | High |
| Recommended Approach | Define the permission vocabulary from the vision's example table, then choose an isolation mechanism before any import ships. |
| Acceptance Criteria | Before a widget runs, the user sees requested access; cancelling prevents it from running; revoking one grant stops that data while keeping others. |
| Timing and basis | `Foundation` |

| Field | GAP-010 · No widget linking |
|---|---|
| Ideal State Reference | V-019 |
| Current State Reference | CS M09 |
| Gap Description | Instances cannot pass a selection to chosen panels. Shared feeds deduplicate requests but are not user links. |
| Root Cause | Not yet designed. |
| User Impact | Users change the same setting in each panel by hand. |
| Architectural Impact | Medium to high: instance addressing and a link model stored per workspace. |
| Required Capabilities | Link creation and removal, a typed selection message, and persistence. |
| Dependencies | Instance addressing; GAP-009 for what a link may carry. |
| Estimated Complexity | Medium to high |
| Recommended Approach | Start with one link type (instrument selection) between built-in panels. |
| Acceptance Criteria | With two charts, linking the first to a watchlist and selecting another instrument changes only the first; after unlinking, neither responds. |
| Timing and basis | `Evolution` |

| Field | GAP-011 · Values cannot be checked in the app against their source records |
|---|---|
| Ideal State Reference | V-008/c |
| Current State Reference | CS section 10 |
| Gap Description | No raw data view, export or per-value source detail. |
| Root Cause | Not yet designed. |
| User Impact | Researchers compare values with provider sites by hand. |
| Architectural Impact | Medium: access to the records behind a displayed value. |
| Required Capabilities | A source view or export for at least candles and fills. |
| Dependencies | None. |
| Estimated Complexity | Medium |
| Recommended Approach | Add a per-series "show source records" view for the visible window. |
| Acceptance Criteria | For one series a user can see the source records, provider, window and time basis behind a displayed value. |
| Timing and basis | `Evolution`. Accuracy of today's values is an audit question (A07-009, A07-010). |

| Field | GAP-012 · Open positions and PnL are not available |
|---|---|
| Ideal State Reference | V-011 |
| Current State Reference | CS CAP-014, section 09, E-018 |
| Gap Description | Only fill markers are shown. Provider position and PnL fields are parsed but not displayed. |
| Root Cause | Markers were built first. |
| User Impact | Traders track positions and PnL elsewhere. |
| Architectural Impact | Medium per provider: new panels or chart layers on existing account modules. |
| Required Capabilities | Open-position and PnL views with source, time basis and limits. |
| Dependencies | GAP-010 for wallet linking in the vision's scenario (optional). |
| Estimated Complexity | Medium per provider |
| Recommended Approach | Start with Hyperliquid open positions, reusing the existing account module. |
| Acceptance Criteria | For a public Hyperliquid address, a panel shows open positions and a PnL series, names the source and limits, and switching the address never shows the old account's values. |
| Timing and basis | `Evolution` |

| Field | GAP-013 · Full self-hosting depends on an external history host |
|---|---|
| Ideal State Reference | V-013 |
| Current State Reference | CS CAP-020, section 15 |
| Gap Description | Stored liquidation history is read from a recording host inherited from 0xDeck. The backend can record locally, but the default build points to that host and the self-hosting path is not documented end to end. |
| Root Cause | Inherited from the 0xDeck setup. |
| User Impact | A self-hoster gets live liquidations but no history unless they find and run the recorder. |
| Architectural Impact | Low to medium: configuration of the history source. |
| Required Capabilities | A documented, configurable history source and a self-hosting guide. |
| Dependencies | None. |
| Estimated Complexity | Low (documentation) to medium (configuration) |
| Recommended Approach | Document the dependency before the announcement; make the source configurable later. |
| Acceptance Criteria | A self-hoster can follow one guide to run the app with or without the history service and knows what is missing without it. |
| Timing and basis | `Pre-Launch Improvement` for documenting the dependency; details referred to the audit |

| Field | GAP-014 · No connector contract |
|---|---|
| Ideal State Reference | V-014 |
| Current State Reference | CS M04, section 08 |
| Gap Description | Each venue has its own modules for transport, symbols, ticks and history. Instruments are fixed to BTC. |
| Root Cause | Venues were added one at a time. |
| User Impact | New venues and assets take core changes, so coverage grows slowly. |
| Architectural Impact | High: shared market model across panels. |
| Required Capabilities | A connector interface that declares instruments, market types and feeds; panels that offer only supported choices. |
| Dependencies | None; enables GAP-007 and new venues. |
| Estimated Complexity | High |
| Recommended Approach | Extract the interface from the Binance and Hyperliquid modules, then port one more venue as proof. |
| Acceptance Criteria | Adding a venue requires one connector that declares its instruments and feeds, and existing panels offer only its supported choices without other code changes. |
| Timing and basis | `Foundation` |

| Field | GAP-015 · No single-workspace export or preset format |
|---|---|
| Ideal State Reference | V-021; supports V-005, V-022 |
| Current State Reference | CS CAP-010 |
| Gap Description | The only transfer is a full backup containing notes and addresses. |
| Root Cause | Backup was designed for personal recovery. |
| User Impact | Sharing a layout would leak personal data and other workspaces. |
| Architectural Impact | Medium: a workspace file schema separating shareable from personal fields. |
| Required Capabilities | Export and import of one workspace without personal data. |
| Dependencies | None; enables presets (GAP-005) and agent-made workspaces (GAP-008). |
| Estimated Complexity | Medium |
| Recommended Approach | Define which stored fields are personal, then export the rest per workspace. |
| Acceptance Criteria | Export one workspace; the file omits notes, addresses and other workspaces; importing it in a clean profile recreates the layout and settings. |
| Timing and basis | `Evolution` |

| Field | GAP-016 · Chart extensions are source-only |
|---|---|
| Ideal State Reference | V-023 |
| Current State Reference | CS M06, M07, M10, section 09 |
| Gap Description | Indicators and tools follow a strong standard but live inside the chart panel and `src/market/`. Adding one changes shared chart code (M06, M07). Calculation and presentation are not separately pluggable. |
| Root Cause | Chart objects were built as first-party features under one standard. |
| User Impact | Only contributors who change the chart code can add an indicator, drawing tool, overlay or data layer. |
| Architectural Impact | High: an extension interface for calculation, presentation (pane or overlay), settings and persistence inside the chart. |
| Required Capabilities | A chart extension contract covering the four extension types, with registration outside the chart panel. |
| Dependencies | GAP-006, GAP-009; open decision on a common extension format. |
| Estimated Complexity | High |
| Recommended Approach | Define the contract from the existing chart object standard, then move one built-in indicator onto it to prove parity before opening it to files. |
| Acceptance Criteria | A developer adds a CVD indicator as an extension without editing `BtcPerpetualChartPanel.tsx` or shared modules in `src/market/`. It appears in the Indicators menu, renders in a pane that shares the time axis, its settings persist per panel and survive reload, and the same calculation can render as an overlay by configuration. Proof: the diff touches only the new extension files, plus a browser check and unit tests for the calculation. |
| Timing and basis | `Evolution` |

## 03 Functional Gaps

| Goal and audience | Steps completed | First divergence and impact | Evidence and result |
|---|---|---|---|
| V-009 · first visitor | Open app, see panels | Default chart may not load | E-010 · GAP-002 |
| V-010 · trader | Enter address per panel (source) | Browser behavior unverified | GAP-003 |
| V-015 · developer | Write component, register, build | No browser import | E-015 · GAP-006 |
| V-021 · researcher sharing a layout | Full backup | Personal data included, all workspaces | GAP-015 |

## 04 Architecture Gaps

| Goal | Current ownership and path | Needed boundary and reason | Evidence and gap |
|---|---|---|---|
| V-020 | Widgets are React components in one bundle with page-wide storage and network access | Execution and storage boundary per widget | GAP-009 |
| V-014 | Provider modules per venue | Connector contract shared by panels | GAP-014 |
| V-013 | History host configured in source | Configurable, documented service boundary | GAP-013 |

## 05 Modularity Gaps

| Scenario | Question | Boundary and result |
|---|---|---|
| M02 · Change | Can a setting stay within the instance? | Yes by convention (`{ [panelId]: record }`); prediction, browser `UNVERIFIED` |
| M03 · Remove | What happens to saved layouts? | Not traced · return to assessment |
| M08 · Reuse | Reuse without unrelated dependencies? | Pure helpers yes; panel bodies are large (Perp Chart 6,218 lines) · see section 14 |
| M09 · Link | Only chosen information reaches linked panels? | No links · GAP-010 |

## 06 Extensibility Gaps

| Scenario | Trace | Extra work, evidence and result |
|---|---|---|
| M01 · Widget | Starter → registry → build | No extra work at build level (E-015); runtime import missing (GAP-006) |
| M04 · Venue | Provider → common format → panel | Core market code changes (GAP-014) |
| M05 · Data type | Input → processing → views | Query type supports `candles` only (GAP-007) |
| M06 · Indicator | Calculation → display → settings → persistence | All in source under the standard (GAP-016) |
| M07 · Drawing | Geometry → interaction → controls → storage | Shared modules, source only (GAP-016) |
| M10 · Core independence | Documented entry → loading → use | Partly possible: widgets need no core change but a registry edit and rebuild; indicators and tools change chart code; no runtime loading (GAP-006, GAP-016) |

## 07 Data Infrastructure Gaps

| Dimension | Feed, evidence and result |
|---|---|
| Connector | Instruments and unavailable options are explicit in menus (intervals, history limits); no connector declaration (GAP-014) |
| Normalization | Price tick and history limits are provider-aware (README); cross-provider equivalence for 15m rounds is documented in Cheapest Pair |
| Open Access | Public endpoints; recording host for history (GAP-013) |
| Transparency | Labels defined in code and docs, not yet observed in the browser (V-008/b) |
| Verifiability | GAP-011 |
| Permissionless Access | No sign-in; regional availability unknown (GAP-002) |

Price venue and account source are separate choices per panel (CS CAP-014). Marker timing, price, direction and grouping need audit control A07-010.

## 08 Customization Gaps

| Layer | Current path and limits | Goal, evidence and result |
|---|---|---|
| Workspace | Placement, size, themes, custom themes; no presets | GAP-005, GAP-015 |
| Widget | Per-instance settings; no links | GAP-010 |
| Chart | Built-in indicators and tools | GAP-016 |
| Data | Fixed providers and BTC | GAP-014 |

## 09 Widget Ecosystem Gaps

| Stage | V, CAP, evidence and result |
|---|---|
| Creation | Source only · GAP-006, GAP-007 |
| Import | Missing · GAP-006 |
| Isolation | Missing · GAP-009 |
| Library | Partial (instances of built-ins) · GAP-006 |
| Communication | Missing · GAP-010 |
| Portability | Full backup only · GAP-015 |

## 10 AI and MCP Gaps

All five stages (discovery, capabilities, creation, delivery, independence) are `Missing` within the search boundary of CS E-018 · GAP-008. Today an agent can help only by editing a source checkout under AGENTS.md.

## 11 User Experience Gaps

| User and task | Obstacle | Impact, evidence and result |
|---|---|---|
| First visitor | Default chart may not load | GAP-002 |
| Returning user | Reload and two-tab behavior not observed in a browser | GAP-003 |
| Researcher | Feed gaps: status dots and notices exist for some layers (source) | Audit A06 |
| Device change | Full backup works in unit tests; second-profile transfer not observed | GAP-003 |

## 12 Documentation Gaps

| Reader | Needed information | Result and acceptance |
|---|---|---|
| User | Supported browsers and devices; provider availability | Missing · GAP-003, GAP-002 |
| Developer | Component inputs and outputs for combination | Partial · GAP-007 |
| Contributor | Setup and checks | Present; e2e setup depends on a browser download |
| Maintainer | Current baseline, roadmap, decisions | GAP-001 |

## 13 Agent Readiness Gaps

| Principle | Evidence, missing context and result |
|---|---|
| Single Source of Truth | NEXT-STEPS is the single roadmap; baseline stale · GAP-001 |
| Zero-Context Onboarding | README → docs index → AGENTS.md present · rehearsal pending (GAP-004) |
| Agent Independence | Rules do not depend on a specific tool · rehearsal pending |
| Execution Readiness | No `Ready` task · GAP-001 |
| Continuous Handoff | Handoff fields defined; no active issue · GAP-001 |
| Living Documentation | Docs match the menus observed; NEXT-STEPS lags · GAP-001 |

## 14 Technical Debt

| Decision and basis | Repeated work or risk | Goals and capabilities | Behavior to preserve | Gap and evidence |
|---|---|---|---|---|
| Single JavaScript bundle (1.55 MB) | Slower first load on slow links | V-009 | All features | CS E-004 · audit A05 |
| Perp Chart body in one 6,218-line file | Harder reviews and reuse | V-023, M08 | Chart object standard contracts | CS section 06 |
| Storage keys keep the `0xdeck-` prefix | Confusing name for new contributors | — | Existing users' data and backups | CS section 11 · keep for compatibility |
| Backend requirements are lower bounds only | Local and CI versions can differ | CAP-021 | Backend tests | CS E-007 |
| Legacy 0xDeck deploy scripts run in PR checks | Maintenance cost for scripts that do not deploy 0xViz | CAP-024 | Documented boundary in DEPLOY | CS E-008 |

## 15 Dependency Mapping

| Prerequisite | Dependent | Relation and basis | Proof of satisfaction |
|---|---|---|---|
| This gap analysis | GAP-001 roadmap | required | Roadmap cites GAP IDs |
| GAP-001 roadmap | GAP-004 rehearsal | required (selection needs a roadmap) | Rehearsal selects a task or names a blocker |
| Owner support matrix decision | GAP-003 | required | Matrix recorded in audit scope |
| GAP-002 cause | Fix or announcement wording | required | Observations from other networks |
| Decisions: file format, runtime, permission scope | GAP-006, GAP-009 | required | Decision records |
| GAP-009 | GAP-006, GAP-008, GAP-010, GAP-016 | required | Permission review works for one sample widget |
| GAP-006 | GAP-008, GAP-016, GAP-005 (AI path) | required | Countdown import acceptance |
| GAP-015 | GAP-005 (presets), GAP-008 (workspace files) | required | Single-workspace export acceptance |
| GAP-014 | GAP-007, new venues | optional for GAP-007, required for new venues | One connector added without core changes |

No cycles found. The smallest independent foundation items are the permission decision and the file-format decision.

## 16 Gap Summary

**Summary** — Vision v1.0 against CS-20270101-01 at `7ec3886`. The evidence so far is consistent with the browser-first, no-account and read-only principles, but most of it is source and unit-test level; browser verification is pending. The source base is well tested at unit level. The modular, AI-native and portable goals are largely future work. Two items block the announcement by explicit decision (roadmap, handoff rehearsal). One observed issue (default data source not loading from the assessment network) needs audit investigation before the announcement.

| Measure | Record |
|---|---|
| Goals | 24 unique V goals, all approved. Design proposals and open questions are in the table below. |
| Scope | 24 goals in scope; vision exclusions kept. 27 condition rows: V-008 split into four, V-003 kept as one row until the A14-008 rehearsal splits it. |
| Results | Implemented 2 · Partial 8 · Missing 9 · Misaligned 1 · Unverified 7 (total 27) |
| Gaps | 16 unique GAPs |

| State | Rows | Targets |
|---|---|---|
| `Implemented` | 2 | V-012, V-024 |
| `Partial` | 8 | V-005, V-011, V-013, V-014, V-017, V-018, V-021, V-023 |
| `Missing` | 9 | V-002, V-006, V-007, V-008/c, V-015, V-016, V-019, V-020, V-022 |
| `Misaligned` | 1 | V-004 |
| `Unverified` | 7 | V-001, V-003, V-008/a, V-008/b, V-008/d, V-009, V-010 |

| Question | Type | Missing information | Owner and next step |
|---|---|---|---|
| Browser behavior of CAP-004 to CAP-019 | Unverified | Browser-level evidence | Audit · run e2e and manual checks |
| Provider reachability by region | Unverified | Observations from other networks | Audit · A06/A09/A16 |
| Liquidation history coverage | Unverified | Host availability and completeness | Audit · A07 |
| Marker accuracy | Unverified | Comparison with public fills | Audit · A07-010 |
| Cloud sync scope | Future Exploration | Which data to move | Owner |
| Prediction markets outside crypto | Future Exploration | Scope decision | Owner |
| Connectors and limits to claim at announcement | Decision | Verified coverage list | Owner after audit |
| Chart extension priority; CVD as widget and indicator | Future Exploration | Design decision | Owner |
| Shared widget display settings | Future Exploration | Design decision | Owner |
| Permissions per definition or per instance | Decision | Needed before GAP-009 | Owner |
| File format, isolated runtime, persistent library | Decision | Needed before GAP-006 | Owner |
| Optional companion skill for agents | Future Exploration | Decision | Owner |

**Referred to the private audit record** — Some observations need owner review before any public description. They are indexed in the private audit record and will be handled in audit scoping.

### Handoff to roadmap planning

| Gap and target | Timing and basis | Dependencies and unknowns | Acceptance, verification and first step |
|---|---|---|---|
| GAP-001 · V-002 | Launch Blocker · approved priority 2 | This record | Update NEXT-STEPS with phases and task cards |
| GAP-004 · V-003 | Launch Blocker if a required row fails · A14-008 | GAP-001 | Run the rehearsal after the roadmap |
| GAP-002 · V-008/d, V-009 | Pre-Launch, possible blocker · audit | Cause unknown | Observe from other networks |
| GAP-003 · V-001 | Pre-Launch · A08-008 | Support matrix decision | One recorded e2e run on the candidate |
| GAP-013 · V-013 | Pre-Launch (documentation) | — | Document the history dependency |
| GAP-006, GAP-009, GAP-014, GAP-007 | Foundation | Format, runtime and permission decisions | Decision records first |
| GAP-005, GAP-008, GAP-010, GAP-011, GAP-012, GAP-015, GAP-016 | Evolution | Foundation items | Plan after launch |

**Timing changed by the roadmap (revision 4 note).** The owner set modularity and extensibility as the first post-launch priority. The roadmap therefore moves GAP-016 (chart extensions, TASK-016 to TASK-018) and the first GAP-008 step (minimal MCP server and the first end-to-end MCP trial, TASK-029 and TASK-028) into PH-02 Foundations. The row above keeps this pass's original timing; [docs/NEXT-STEPS.md](../NEXT-STEPS.md) is the current plan.

- [x] Every approved goal has a state tied to release evidence.
- [x] Partial, Missing and Misaligned rows have deduplicated cards.
- [x] M01–M10 and the six handoff principles are covered or explicitly pending.
- [x] Impact, timing, dependencies, unknowns and criteria are explicit.
- [x] Launch issues, future ideas and open decisions are separate.
- [x] Shared record sanitized; sensitive items referred to the private audit record.

**Handoff** — Comparison complete for this pass · revision 4, 2027-01-01 08:11 UTC · next: audit scope and checklist (stage 1–2), then roadmap. This record sets no implementation order, assignment, publication or launch decision.

## Revision history

| Revision | UTC | Change |
|---|---|---|
| 1 | 2027-01-01 02:31–02:34 | First record, committed 02:34:25 |
| 2 | 2027-01-01 02:46–02:49 | After an independent review: record times corrected; every gap card now has all template fields, with acceptance criteria added where they were missing (GAP-016 in particular); M10 assessed as partly possible instead of ending at the registry; Playwright scope described accurately in GAP-003. Gap states and counts are unchanged. |
| 3 | 2027-01-01 03:04–03:06 | After a second review, states now follow the Current State evidence: V-008/a, V-008/b and V-009 moved from Implemented to Unverified (only one network and no browser check of labels), V-008/c from Partial to Missing (no verification path found), V-012 and V-024 cite a recorded search. Summary and counts updated: Implemented 2, Partial 8, Missing 9, Misaligned 1, Unverified 7. Gap cards unchanged. |
| 4 | 2027-01-01 08:10–08:11 | After a third review (non-blocking findings): scope, status and handoff rows name revisions 3 and 4; the NEXT-STEPS link points to its `7ec3886` revision; a note records that the roadmap moved GAP-016 and the first GAP-008 step into PH-02 Foundations. States and counts are unchanged. |
