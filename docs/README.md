# 0xViz documentation

0xViz is a browser-first workspace for market research. You can [open the app](https://0xviz.github.io/) and [build your first workspace](USAGE.md#build-your-workspace) without setting up a development environment.

**Quick links** · [Create a widget](#create-a-reusable-widget) · [Product vision](product/PRODUCT-VISION.md) · [Active roadmap](NEXT-STEPS.md) · [Agent guide](../AGENTS.md) · [How the launch audit works](audit/README.md)

## Start here

| I want to… | Start with | What to look for |
| --- | --- | --- |
| Use the current release | [Project overview](../README.md) · [Usage](USAGE.md) | Add a chart, select a data source, arrange panels and back up your work. |
| Run it locally | [Setup](../CONTRIBUTING.md#set-up) · [Backend](../backend/README.md) | Begin with the frontend. Use the optional service for API and relay work. |
| Add a widget | [Widget standard](WIDGET-STANDARD.md) · [Guide](WIDGET-GUIDE.md) · [Starter](../templates/widget/README.md) | Implement a component and register it in source. Check instance ownership, layout and data states. |
| Change a chart tool or indicator | [Chart object standard](CHART-OBJECT-STANDARD.md) · [Chart performance audit](CHART-PERFORMANCE-AUDIT.md) | Check the capability matrix, shared controls, input, persistence, redraw and cost limits. |
| Change a theme | [Theme guide](THEME-GUIDE.md) | Use semantic tokens, shared controls and shell conventions. |
| Understand the product direction | [Positioning](PRODUCT-POSITIONING.md) · [Vision](product/PRODUCT-VISION.md) · [Product planning](#product-planning) | Distinguish the current experience, approved goals and open ideas. |
| Continue a task | [Handoff path](#pick-up-the-next-roadmap-task) · [Roadmap](NEXT-STEPS.md) | Find the priority, scope, latest evidence, blocker and next step. |
| Propose or verify a change | [Contributing](../CONTRIBUTING.md) · [Verification](../CONTRIBUTING.md#verification) | Use the same acceptance criteria and technical standards with or without an agent. |
| Report a problem | [Bugs and ideas](../CONTRIBUTING.md#report-a-bug-or-suggest-an-idea) · [Private security reports](../SECURITY.md) | Choose a channel before sharing details. |
| Understand publishing | [Deployment guide](DEPLOY.md) | Trace GitHub Pages from commit to live files. Find the boundary with 0xDeck. |
| Understand the launch review | [Audit method](#launch-audit) | Find the five stages, areas, evidence rules and blank forms. |

## Typical workflows

### Build a workspace

1. Open [0xViz](https://0xviz.github.io/). Your first workspace includes **Perp Chart** and **Notes**. Choose an exchange and candle interval on the chart.
2. Move and resize the panels to suit your screen. To start from scratch, select **+ → Empty workspace** and use **Add widget** to populate the empty workspace.
3. Use the [workspace navigation controls](../README.md#workspace-navigation) to jump between screens or lock a screen. Layouts are stored in the browser.
4. Follow the [backup instructions](USAGE.md#keep-your-work-safe) before moving to another browser or clearing site data. Treat backups as private files.

### Create a reusable widget

The documented extension path is to edit a source checkout and build it. A contributor can write the component directly or ask an agent to follow the same contract.

1. Read [WidgetDefinition](WIDGET-STANDARD.md#widgetdefinition), then follow the [widget guide](WIDGET-GUIDE.md) and [starter template](../templates/widget/README.md).
2. Put the body in a panel component under `src/`. Add one entry in [the registry](../src/widgets/registry/definitions.tsx). [Panel helpers](../src/panels.ts) derive catalog and instance behavior from the registered definitions.
3. Identify which fields belong to a panel, a workspace or the browser. Check the [architecture notes](../AGENTS.md#architecture-read-this-first) for tab behavior and shared data streams. Reuse existing pieces in `src/lib/` where applicable.
4. Apply the [widget definition of done](WIDGET-STANDARD.md#definition-of-done) and [verification rules](../CONTRIBUTING.md#verification). The [local clock example](../CONTRIBUTING.md#example-of-a-scoped-widget-contribution) illustrates a small, testable change.

### Pick up the next roadmap task

Start with [the roadmap](NEXT-STEPS.md) for priority and prerequisites. For an assigned task, follow its linked issue to the latest handoff, then compare the active PR and checked revision. For a general request, use the [selection rule](product/templates/04-EVOLUTION-ROADMAP.md#09-execution-order). A missing decision or an unresolved tie needs an explicit explanation before work can proceed.

| Question | Authoritative record |
| --- | --- |
| Why this task now? | The active roadmap entry, its priority, dependencies and linked gap or decision |
| What would count as complete? | The scoped task card until an issue exists, then the linked issue with expected outcomes, exclusions and checks. See the [issue template](../.github/ISSUE_TEMPLATE/development-task.md). |
| What changed and what was verified? | The actual PR, exact commit, linked checks and review evidence. See the [PR template](../.github/pull_request_template.md). |
| Where do I resume? | The latest issue handoff with last verified action, open questions, owner and next step |

When an approved item is ready for implementation and issue creation is authorized, link the issue and roadmap entry both ways. The [agent guide](../AGENTS.md#select-or-resume-work) describes how to handle blocked work and handoff rehearsals.

## Product planning

The [product vision](product/PRODUCT-VISION.md) describes where 0xViz is headed. The [active roadmap](NEXT-STEPS.md) is the single place for work order, dependencies and decisions. Each task's linked issue holds its live status. For example, developers can follow the [source-based widget path](WIDGET-GUIDE.md) today. Importing a standalone widget file and asking an agent to create one through MCP are [design goals](product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget).

The three documents below are **methods and blank templates**. They explain how to produce and update records. An empty form provides no evidence about a release or its priorities.

| Method | Inputs | Where the completed work belongs |
| --- | --- | --- |
| [02 · Current State](product/templates/02-CURRENT-STATE.md) | A selected revision, its capabilities, conditions and evidence | [Current state](product/CURRENT-STATE.md) at `7ec3886` |
| [03 · Gap Analysis](product/templates/03-GAP-ANALYSIS.md) | A vision goal and comparable current-state evidence | [Gap analysis](product/GAP-ANALYSIS.md) at `7ec3886` |
| [04 · Evolution Roadmap](product/templates/04-EVOLUTION-ROADMAP.md) | Verified gaps, decisions, dependencies and approved priorities | Update [Next Steps](NEXT-STEPS.md) in place |

For a planning assignment, begin with the relevant method. If current-state evidence is missing, inventory goals and record the missing inputs. Keep unverified assumptions out of the implementation queue.

## Launch audit

[How the launch audit works](audit/README.md) covers the existing release and the public claims proposed for it. The [five stages and blank templates](audit/README.md#five-stages-and-blank-templates), [16 review areas](audit/README.md#area-index) and [evaluation rules](audit/foundation/EVALUATION.md) describe how to assess readiness. They contain no release verdict. The [chart performance audit](CHART-PERFORMANCE-AUDIT.md) has a narrower scope and records costs for individual chart objects.

Follow the [assignment boundaries](audit/foundation/AGENT-RULES.md). A documentation task ends with its assigned text and consistency checks. Completed audit records and evidence stay private. The results of the review before the first announcement are in the [audit summary](audit/SUMMARY.md). Only an approved, sanitized summary may be shared as a release result.

## Keep records current

Write project documentation and GitHub handoffs in English. Update the affected material in the same change and leave unrelated documents alone.

| When this changes | Update before marking the work complete |
| --- | --- |
| Visible behavior | [Usage](USAGE.md), affected examples and the [project overview](../README.md) where relevant |
| Architecture, module boundary or technical contract | The relevant standard, implementation guide and [architecture map](../AGENTS.md#architecture-read-this-first) |
| Important decision | Its rationale in the owning guide and a link to the decision record or PR |
| Task status or dependency | The roadmap and linked issue with current evidence, remaining work and the next action |
| PR revision | Checks for the new commit, open limitations and the [handoff](../AGENTS.md#handoff) |

If a required update is outside your permissions, identify the pending change and its owner. Keep the task open until the affected records reflect the delivered work.

## Chart data and experiments

- [MarketLens price-level profiles](MARKETLENS-LIQUIDATION-LEVELS.md) documents Liquidation Levels, stop-loss and take-profit profiles, source semantics, rendering costs and persistence.
- The [MarketLens liquidation ladder](MARKETLENS-LIQUIDATIONS-DEMO.md) is a standalone experiment. Its setup and data requirements are specific to the demo.
- The [backend guide](../backend/README.md) covers FastAPI, DuckDB, Parquet data, streams and the optional relay. A new API endpoint belongs under `backend/app/`.

## Browser regression tests (e2e)

Run browser checks locally. [Playwright](../playwright.config.ts) starts its own Vite server. See [local ports](../CONTRIBUTING.md#set-up) and [targeted checks](../CONTRIBUTING.md#targeted-checks). Agents need an explicit user request to start servers, including through test commands. GitHub Actions runs [PR checks](../.github/workflows/pr-checks.yml). The Playwright suite runs separately.

Pixel and geometry assertions compare against fixed expected values and tolerances; those values are the baseline. Axis label ink is sampled by highest coverage on every platform, because antialiasing can make an edge shade more frequent than the text core (measured on macOS and on GitHub's Linux runners). The [platform tolerance helper](../e2e/platformTolerances.ts) holds the sampling rule and the measurements behind it. Record new platform evidence there, and do not lower a tolerance to make a platform pass. See [performance measurement](../perf/README.md) for workload and comparison rules.

## Widgets at a glance

The [widget registry](../src/widgets/registry/definitions.tsx) defines these widgets. The [widget reference](../AGENTS.md#widgets) explains each panel’s data route, settings and instance behavior.

| Widget | What it shows or does |
| --- | --- |
| Notes | Markdown editing and preview with local storage |
| Market Times | Exchange sessions, open or close times and a countdown |
| Stat Card | BTC perpetual price, 24-hour change and an hourly trend |
| BTC 15m Odds | Up and Down prices, time remaining and the current round’s trend |
| BTC 15m Watchlist | Open markets, prices, spread, target and time remaining |
| BTC 15m Cheapest Pair | Combined price of complementary outcomes for eligible markets with matching settlement terms |
| BTC 15m Up vs Down | One price split per market and a summary of which side leads |
| BTC 15m Orderbook | Bid and ask depth for one market and estimated fill prices for a quantity |
| 15min Countdown | Time remaining in the current quarter hour, using the local clock |
| Widget Button | A movable shortcut to the widget gallery |
| 15min Binary Wide | Live BTC price against the current round’s opening price, with liquidations and indicators |
| 15min Binary Zoom | A fixed window around the same round, with the candle at the live price |
| Perp Chart | Binance USD-M or Hyperliquid candles, indicators, drawing tools and optional read-only account markers |
