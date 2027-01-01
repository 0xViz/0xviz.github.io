# 0xViz roadmap

**Current focus — prepare the existing workspace for its first broad announcement.** Check the behavior people rely on, document its limits and resolve verified release blockers. New capabilities belong to the subsequent development phase.

[Current product](PRODUCT-POSITIONING.md) · [Product vision](product/PRODUCT-VISION.md) · [Launch review method](audit/README.md) · [Contributor handoff](#how-to-pick-up-work)

## Where work stands

| Question | Current answer |
| --- | --- |
| What is the goal? | Let people build a market research workspace from reusable widgets, with clear data sources and control over their work. See the [approved direction](product/PRODUCT-VISION.md#approved-priorities). |
| What is the baseline? | Repository revision [`efedbdb`](https://github.com/0xViz/0xviz.github.io/commit/efedbdb3bece119d717a29311773a556a16fbabe). The references below describe the source at that revision. We have yet to verify which revision is live. |
| Is there a next implementation task? | **No new task is marked `Ready` here.** The earlier live data item needs a narrower scope. There is no approved development order in this revision of the plan. |
| What is needed first? | Confirm the release candidate with the owner. For an authorized assessment, record current capabilities and evidence for that revision, then compare them with the approved vision. |
| What must be in place before the announcement? | A release recommendation based on evidence and a published, prioritized roadmap with dependencies and handoff records. The owner decides whether to announce. |

This file is the **single active roadmap**. The [planning template](product/templates/04-EVOLUTION-ROADMAP.md) defines how to maintain it. The following inventory preserves earlier work while release evidence and prioritization are pending.

## Done

The [earlier roadmap](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/NEXT-STEPS.md#L7-L14) recorded six completed items. These references show the corresponding source or documentation at that revision. They establish historical context only. A release review still needs evidence for the selected candidate.

| Earlier entry | What the recorded revision contains | Revision references |
| --- | --- | --- |
| Local Python backend | An optional FastAPI service with local setup instructions. | [Application](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/backend/app/main.py#L46) · [Setup](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/backend/README.md#L5-L23) |
| Widget catalog | The earlier list named twelve panels. The registry and usage guide also include **Widget Button**, bringing the catalog to thirteen definitions. | [Registry](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/widgets/registry/definitions.tsx#L21-L268) · [Catalog and gallery](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/USAGE.md#L5-L8) |
| Multiple instances | A shared definition supplies separate IDs and grid records for each added panel. | [Instance creation](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/panels.ts#L70-L84) · [Instance guide](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/WIDGET-GUIDE.md#L52-L61) |
| Custom widgets | A starter component, registry instructions and a widget contract support source-based extensions. | [Starter](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/templates/widget/README.md#L1-L11) · [Guide](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/WIDGET-GUIDE.md#L63-L70) · [Standard](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/WIDGET-STANDARD.md#L7-L22) |
| Perp Chart | Historical and live BTC candles, indicators, Rolling VWAP, Fixed Range Volume Profile, Rectangle, Line and Anchored VWAP. | [Binance history](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/market/binanceKlinesDirect.ts) · [Hyperliquid history](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/market/hyperliquidKlinesDirect.ts) · [WebSocket](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/market/directKlineStream.ts#L1-L18) · [Chart controls](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/USAGE.md#L22-L37) · [Overlays](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/README.md#L124-L125) |
| Workspace navigation | Jump to screens with `m` followed by `1`–`9`. Screen Lock keeps the current screen in view. | [Shortcuts](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/USAGE.md#L12-L14) · [Screen count](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/screenNavigationShortcuts.ts#L11-L14) · [Lock control](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/App.tsx#L1007-L1019) |

## Remaining

### Live data for custom widgets

**Awaiting assessment.** The [previous priority 1](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/NEXT-STEPS.md#L16-L20) combined two questions. They need separate evidence before anyone selects work.

| Question | What is already documented | What remains open |
| --- | --- | --- |
| Are there live widgets beyond Perp Chart? | The [Stat Card feed](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/market/perpTicker.ts#L1-L6) and [BTC 15m Watchlist feed](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/market/btc15mWatchlistFeed.ts#L1-L5) are concrete examples. | Identify the specific user need, market or feed behind any request for another widget. |
| Can a contributor connect a new panel to an existing feed through a documented, reusable interface? | The [stream guide](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/WIDGET-GUIDE.md#L127-L135) describes subscriptions. The [shared client](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/widgets/stream/sharedClient.ts#L79-L91) exposes a subscription and cleanup path. | Establish what the public guide covers, what is specific to a provider and which steps still require changes to shared code. |

**First step for an authorized assessment.** Trace one documented live panel from its registry definition to its data source, loading and error states, then to cleanup when one of two instances closes. Record the relevant revision, direct or relay path, evidence and limitations. Compare the supported path with the [modularity goal](product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget). A missing explanation, an unmet current promise and a proposed new capability belong in separate records.

The owner can then decide whether to close, narrow or split the earlier item. Its former rank establishes no current priority.

## Ideas awaiting a decision

These suggestions combine [Roadmap Ideas](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/PRODUCT-POSITIONING.md#L154-L167) and [Optional polish](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/docs/NEXT-STEPS.md#L22-L26). Their order carries no priority. Existing examples narrow the question to what people still need.

| Original suggestion | Decision still needed |
| --- | --- |
| Blank widget template and scaffold guide | The [starter](../templates/widget/README.md) and [guide](WIDGET-GUIDE.md#add-a-new-widget) exist. Which setup step, if any, still needs help? |
| Widget gallery | [Widget Button already opens a gallery](https://github.com/0xViz/0xviz.github.io/blob/efedbdb3bece119d717a29311773a556a16fbabe/src/WidgetButtonPanel.tsx#L43-L57). Would another gallery serve a different purpose, such as browsing example code? |
| Research workflow examples | Which complete workspace would help a newcomer understand how to combine panels? |
| Bot monitor example | Is there a useful read-only monitoring example within the [support boundaries](product/PRODUCT-VISION.md#official-support-boundaries)? |
| Strategy notebook widget | Which research task needs more structure than Notes provides? |
| Saved query or report widget | Which data source, stored content and sharing behavior would it require? |
| Plugin-like widget folder structure | What recurring integration work would a new structure remove? |
| README positioning refresh | Which current examples and images support the [product description](PRODUCT-POSITIONING.md) at the release revision? |
| GitHub description and topics | Which terms accurately describe the current release? Earlier suggestions included `reusable-widgets`, `widget-canvas` and `market-research`. |
| Widget-first documentation index | Can a newcomer find the [widget path](README.md#create-a-reusable-widget) from the documentation index? |
| Custom widget walkthrough | Where would a worked example add value beyond the starter and registry instructions? |

## How to pick up work

1. **Check the assignment.** If a specific issue was handed over, read its latest update and compare it with the PR head if a PR exists. Stay with that assignment if blocked. Record the missing decision, its owner and the condition for resuming.
2. **For a general request**, use the [selection rule](product/templates/04-EVOLUTION-ROADMAP.md#09-execution-order). Select only an eligible `Ready` item in the active phase. If none qualifies, report the missing prerequisite from [Where work stands](#where-work-stands). Do not promote an idea or a previous rank into a task.
3. **Before setting priorities**, use the [Current State method](product/templates/02-CURRENT-STATE.md) and [Gap Analysis method](product/templates/03-GAP-ANALYSIS.md). Link actual records when evidence exists. The owner approves scope and order.
4. **For an approved task**, record its phase, order, ID, objective, rationale, evidence, gap, dependencies, status and [task card](product/templates/04-EVOLUTION-ROADMAP.md#07-tasks). Define exclusions, acceptance criteria, checks, documentation impact and the first action. When the task is due, scoped and authorized, use the [development issue template](../.github/ISSUE_TEMPLATE/development-task.md) if an issue is needed. Link the roadmap entry and the actual issue in both directions.
5. **Keep the handoff current.** Maintain the implementation details and latest [handoff](../AGENTS.md#handoff) in the issue. Link the PR, exact revision, evidence, remaining work and blockers. Update progress here when the status changes. Keep delivery, merge, deployment and announcement distinct.

For a documentation assignment or a handoff rehearsal, stop at the requested record. A roadmap entry alone grants no permission to implement or publish.
