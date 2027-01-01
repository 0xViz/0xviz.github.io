# 0xViz roadmap

**Current focus — prepare the existing workspace for its first broad announcement, then make it modular and extensible.** Before the announcement we verify and fix what exists (no new features). After it, the first priority is modularity and extensibility: widget files that run without a rebuild, chart extensions and data connectors.

[Current product](PRODUCT-POSITIONING.md) · [Product vision](product/PRODUCT-VISION.md) · [Launch review method](audit/README.md) · [Contributor handoff](#how-to-pick-up-work)

This file is the **single active roadmap**. The [planning template](product/templates/04-EVOLUTION-ROADMAP.md) defines how to maintain it. Every task has a GitHub issue with its scope, dependencies, acceptance criteria and verification; the issue holds the latest handoff.

## Where work stands

| Question | Current answer |
| --- | --- |
| Revision | 2027-01-01 · first roadmap built from the verified gap analysis, status updated at [`d1342b9`](https://github.com/0xViz/0xviz.github.io/commit/d1342b96ddb10681336e2a72d6252fe136992d67) |
| Baseline | The analysis describes [`7ec3886`](https://github.com/0xViz/0xviz.github.io/commit/7ec38867e17da381c7ab9537912b4ba7e3280a99). Merged since then: [#313](https://github.com/0xViz/0xviz.github.io/pull/313), [#318](https://github.com/0xViz/0xviz.github.io/pull/318)–[#321](https://github.com/0xViz/0xviz.github.io/pull/321), [#352](https://github.com/0xViz/0xviz.github.io/pull/352) and [#355](https://github.com/0xViz/0xviz.github.io/pull/355)–[#358](https://github.com/0xViz/0xviz.github.io/pull/358). Still open from the launch review: [#314](https://github.com/0xViz/0xviz.github.io/pull/314)–[#317](https://github.com/0xViz/0xviz.github.io/pull/317). Open proposals from a contributor: [#353](https://github.com/0xViz/0xviz.github.io/pull/353) and [#354](https://github.com/0xViz/0xviz.github.io/pull/354). |
| Goal | Let people build a market research workspace from reusable widgets, with clear data sources and control over their work ([approved priorities](product/PRODUCT-VISION.md#approved-priorities)). |
| Announcement | PH-01 comes before the first broad announcement on X. PH-02 and PH-03 come after it. The owner decides when to announce. |
| Active phase | PH-01 Launch readiness · MS-01 Approved fixes on main |
| Next `Ready` tasks | In this order: [TASK-003](https://github.com/0xViz/0xviz.github.io/issues/324), [TASK-005](https://github.com/0xViz/0xviz.github.io/issues/326). [TASK-009](https://github.com/0xViz/0xviz.github.io/issues/331) is in progress and [TASK-001](https://github.com/0xViz/0xviz.github.io/issues/322) waits on the owner's merges. [TASK-007](https://github.com/0xViz/0xviz.github.io/issues/328) is `Ready` for the owner only. |
| Launch review | In progress since 2027-01-01. Detailed records stay private; the public summary comes with [TASK-010](https://github.com/0xViz/0xviz.github.io/issues/332). |
| Blockers | DEC-003 (supported browsers) blocks [TASK-004](https://github.com/0xViz/0xviz.github.io/issues/325); DEC-004 (data-source wording) blocks [TASK-006](https://github.com/0xViz/0xviz.github.io/issues/327). Both are owner decisions. The owner's review of #314–#317 holds up TASK-001 and therefore TASK-010. |
| Inputs | [Vision](product/PRODUCT-VISION.md); [current state](product/CURRENT-STATE.md) and [gap analysis](product/GAP-ANALYSIS.md) at `7ec3886`, which also explain the GAP IDs; launch review control IDs from [`docs/audit`](audit/README.md). |

## Priorities

| Class | What it means here |
| --- | --- |
| `Launch Blocker` | Must be done before the announcement: approved fixes on main, this roadmap, a handoff rehearsal and the re-audit. |
| `Pre-Launch Improvement` | Worth doing before the announcement; can be deferred with a recorded reason. |
| `Foundation` | Post-launch, first: the shared contracts modularity and extensibility depend on. |
| `Evolution` | Product goals from the vision that build on the foundations. |
| `Future Exploration` | Open ideas with no delivery commitment (see [Decisions](#decisions)). |

Inside the foundations the vision's user priority holds: widget creation, then chart extensions, then new data sources. The first end-to-end MCP trial ([TASK-028](https://github.com/0xViz/0xviz.github.io/issues/339)) follows as soon as widget import and permissions exist.

## Architecture foundations

| Shared need | Today | Minimum contract | Used by |
| --- | --- | --- | --- |
| Widget module | React components in one bundle; a new widget needs a registry edit and a rebuild | Versioned manifest: inputs, outputs, data needs, storage keys, permissions, settings | TASK-013–015, TASK-028, TASK-029, PH-03 |
| Permissions and isolation | Page-wide storage and network | Declared grants, review before first run, revoke per grant | TASK-014, TASK-024, TASK-028 |
| Chart extension | Indicators and tools inside one large panel file | Registries for indicators, drawing tools and overlays with attach, update, dispose and persist | TASK-017, TASK-018 |
| Data connector | Provider modules per venue | Declared instruments, intervals, feeds, history limits and refusal states | TASK-020, TASK-027, new venues |
| History service | Host set in source | Documented, configurable boundary; the app works without it with stated limits | TASK-005 |

Existing `0xdeck-*` storage keys and backups stay readable through every foundation task.

## PH-01 Launch readiness (before the announcement)

Milestones: **MS-01** approved fixes on main and live · **MS-02** roadmap published and handoff rehearsed · **MS-03** re-audit, public summary and the owner's release decision.

| Task | Outcome | Class | State | Waits on |
| --- | --- | --- | --- | --- |
| [TASK-001](https://github.com/0xViz/0xviz.github.io/issues/322) | Land the approved launch fixes on main | Launch Blocker | In Review | Owner review of [#314](https://github.com/0xViz/0xviz.github.io/pull/314)–[#317](https://github.com/0xViz/0xviz.github.io/pull/317) |
| [TASK-002](https://github.com/0xViz/0xviz.github.io/issues/323) | Use a protocol-operated Hyperliquid account as the example wallet | Pre-Launch | Backlog | Plan approval (product code) |
| [TASK-003](https://github.com/0xViz/0xviz.github.io/issues/324) | Explain a provider that refuses the first load | Pre-Launch | **Ready** | — |
| [TASK-004](https://github.com/0xViz/0xviz.github.io/issues/325) | Record the supported browsers | Pre-Launch | Blocked | DEC-003; a matrix is proposed in [#354](https://github.com/0xViz/0xviz.github.io/pull/354) |
| [TASK-005](https://github.com/0xViz/0xviz.github.io/issues/326) | Document self-hosting and the history service | Pre-Launch | **Ready** | — |
| [TASK-006](https://github.com/0xViz/0xviz.github.io/issues/327) | Add a data-source and no-affiliation notice | Pre-Launch | Blocked | DEC-004 |
| [TASK-007](https://github.com/0xViz/0xviz.github.io/issues/328) | Protect main with a ruleset | Pre-Launch | Ready | Owner only: repository settings |
| [TASK-030](https://github.com/0xViz/0xviz.github.io/issues/329) | Add a code of conduct (optional) | Pre-Launch | In Review | Owner decision on [#353](https://github.com/0xViz/0xviz.github.io/pull/353) |
| [TASK-008](https://github.com/0xViz/0xviz.github.io/issues/330) | Publish the roadmap and open the issues | Launch Blocker | Done | Published with [#352](https://github.com/0xViz/0xviz.github.io/pull/352) |
| [TASK-009](https://github.com/0xViz/0xviz.github.io/issues/331) | Rehearse the handoff without chat history | Launch Blocker | In Progress | First run done on 2027-01-01. Repeat once [#359](https://github.com/0xViz/0xviz.github.io/pull/359) is merged and the task cards #324 and #331 are updated |
| [TASK-010](https://github.com/0xViz/0xviz.github.io/issues/332) | Re-audit and publish the audit summary | Launch Blocker | Backlog | TASK-001, TASK-009 |

## PH-02 Foundations for modularity and extensibility (after the announcement)

Milestones: **MS-04** a widget file runs without a rebuild, then the first agent-made file through the 0xViz MCP server · **MS-05** a chart extension without touching the chart panel · **MS-06** a venue is one connector.

| Task | Outcome | Milestone | Requires |
| --- | --- | --- | --- |
| [TASK-011](https://github.com/0xViz/0xviz.github.io/issues/333) | Define the widget manifest contract | MS-04 | — |
| [TASK-012](https://github.com/0xViz/0xviz.github.io/issues/334) | Decide the widget file format, runtime and permission scope | MS-04 | TASK-011 (helpful) |
| [TASK-013](https://github.com/0xViz/0xviz.github.io/issues/335) | Review and revoke widget permissions for one sample widget | MS-04 | DEC-002 (decided in TASK-012), TASK-011 |
| [TASK-014](https://github.com/0xViz/0xviz.github.io/issues/336) | Import a countdown widget file in the browser | MS-04 | DEC-001, TASK-013 |
| [TASK-015](https://github.com/0xViz/0xviz.github.io/issues/337) | Keep imported widgets in a personal library and export them | MS-04 | TASK-014 |
| [TASK-029](https://github.com/0xViz/0xviz.github.io/issues/338) | Serve widget capabilities and the file schema through a minimal 0xViz MCP server | MS-04 | TASK-011, TASK-013, TASK-014, DEC-001, DEC-007 |
| [TASK-028](https://github.com/0xViz/0xviz.github.io/issues/339) | **First end-to-end MCP trial:** a countdown from the user's own agent | MS-04 | TASK-011–014, TASK-029 |
| [TASK-016](https://github.com/0xViz/0xviz.github.io/issues/340) | Split the Perp Chart panel along the chart object standard | MS-05 | — |
| [TASK-017](https://github.com/0xViz/0xviz.github.io/issues/341) | Add indicators as extensions; CVD first | MS-05 | TASK-016, DEC-005 |
| [TASK-018](https://github.com/0xViz/0xviz.github.io/issues/342) | Drawing tool extension contract | MS-05 | TASK-016 |
| [TASK-019](https://github.com/0xViz/0xviz.github.io/issues/343) | Declare venues as connectors | MS-06 | DEC-006 |
| [TASK-020](https://github.com/0xViz/0xviz.github.io/issues/344) | Typed data beyond candles in the query contract | MS-06 | TASK-019 |
| [TASK-021](https://github.com/0xViz/0xviz.github.io/issues/345) | Load widgets on demand | MS-06 | — |

## PH-03 Evolution (after the foundations)

| Task | Outcome | Gap | Requires |
| --- | --- | --- | --- |
| [TASK-022](https://github.com/0xViz/0xviz.github.io/issues/346) | Export one workspace without personal data | GAP-015 | — |
| [TASK-023](https://github.com/0xViz/0xviz.github.io/issues/347) | First visit: empty canvas, Widgets, Workspaces and Build with AI, presets | GAP-005 | TASK-022, TASK-014 |
| [TASK-024](https://github.com/0xViz/0xviz.github.io/issues/348) | Link widget instances | GAP-010 | TASK-013 |
| [TASK-025](https://github.com/0xViz/0xviz.github.io/issues/349) | Build with AI for workspaces and linked widgets | GAP-008 | TASK-028, TASK-022, TASK-024 |
| [TASK-026](https://github.com/0xViz/0xviz.github.io/issues/350) | Show source records behind a value | GAP-011 | TASK-020 |
| [TASK-027](https://github.com/0xViz/0xviz.github.io/issues/351) | Open positions and PnL for a public address | GAP-012 | TASK-019 |

## Dependencies and order

No cycles. Independent starting points after the announcement: TASK-011, TASK-016, TASK-021, TASK-022.

1. Before the announcement: TASK-009 → TASK-010 → the owner's release decision. TASK-010 also needs TASK-001.
2. Alongside step 1: TASK-003 first, then TASK-005. Neither holds up TASK-009. If you look for work, take the first `Ready` task named in [Where work stands](#where-work-stands).
3. After the announcement: TASK-011 and TASK-016 in parallel → TASK-012 (decisions) → TASK-013 → TASK-014 → TASK-029 → **TASK-028 first end-to-end MCP trial** → TASK-017 → TASK-019.

## Decisions

| ID | Question | Owner | Blocks |
| --- | --- | --- | --- |
| DEC-001 | Widget file format and runtime isolation | Owner, after the TASK-012 spike | TASK-014, TASK-028, TASK-029 |
| DEC-002 | Permissions per widget definition or per instance | Owner | TASK-013 |
| DEC-003 | Supported browsers and devices at announcement | Owner | TASK-004 |
| DEC-004 | Data-source and no-affiliation wording | Owner | TASK-006 |
| DEC-005 | Chart extension API shape | Owner, after TASK-016 | TASK-017 |
| DEC-006 | Connector declaration shape | Owner | TASK-019 |
| DEC-007 | Where the 0xViz MCP server runs and how users get it | Owner | TASK-029, TASK-028 |
| Open ideas | Cloud sync scope; prediction markets outside crypto; a companion agent skill; shared widget display settings; CVD as both widget and indicator | Owner | — |

## Earlier roadmap

The [previous revision of this file](https://github.com/0xViz/0xviz.github.io/blob/7ec38867e17da381c7ab9537912b4ba7e3280a99/docs/NEXT-STEPS.md) keeps the inventory of earlier completed work and ideas for reference.

## How to pick up work

1. **Check the assignment.** If a specific issue was handed over, read its latest update and compare it with the PR head if a PR exists. Stay with that assignment if blocked. Record the missing decision, its owner and the condition for resuming.
2. **For a general request**, use the [selection rule](product/templates/04-EVOLUTION-ROADMAP.md#09-execution-order). Select only an eligible `Ready` item in the active phase. If none qualifies, report the missing prerequisite from [Where work stands](#where-work-stands). Do not promote an idea or a previous rank into a task.
3. **Before setting priorities**, use the [Current State method](product/templates/02-CURRENT-STATE.md) and [Gap Analysis method](product/templates/03-GAP-ANALYSIS.md). Link actual records when evidence exists. The owner approves scope and order.
4. **For an approved task**, record its phase, order, ID, objective, rationale, evidence, gap, dependencies, status and [task card](product/templates/04-EVOLUTION-ROADMAP.md#07-tasks). Define exclusions, acceptance criteria, checks, documentation impact and the first action. When the task is due, scoped and authorized, use the [development issue template](../.github/ISSUE_TEMPLATE/development-task.md) if an issue is needed. Link the roadmap entry and the actual issue in both directions.
5. **Keep the handoff current.** Maintain the implementation details and latest [handoff](../AGENTS.md#handoff) in the issue. Link the PR, exact revision, evidence, remaining work and blockers. Update progress here when the status changes. Keep delivery, merge, deployment and announcement distinct.

For a documentation assignment or a handoff rehearsal, stop at the requested record. A roadmap entry alone grants no permission to implement or publish.
