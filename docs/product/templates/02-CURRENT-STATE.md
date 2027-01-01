# 02 — Current State Assessment

**0xViz · Product Evolution · 2/4 · v1.0** · [Repository](https://github.com/0xViz/0xviz.github.io)

> What does this version do, how does it work and what evidence supports each claim?

**Blank assessment template.** Product names and scenarios are prompts. In a documentation-only assignment, leave this copy blank. An authorized assessment produces a separate release record at `docs/product/CURRENT-STATE.md` or the assigned location.

Read `AGENTS.md`, `docs/README.md` and the relevant standards. Pin the vision in `docs/product/PRODUCT-VISION.md`. Compare UI paths and documented promises with the implementation in both directions. Start with capability records in section 03. Reuse those IDs throughout. The gap analysis evaluates fit and the roadmap sets priorities. Only the launch audit determines readiness. A future feature can be absent without blocking launch.

- [01 Assessment Scope](#01-assessment-scope) · [02 Product Overview](#02-product-overview) · [03 Feature Inventory](#03-feature-inventory) · [04 Widget Inventory](#04-widget-inventory)
- [05 Workspace System](#05-workspace-system) · [06 Architecture Map](#06-architecture-map) · [07 Modularity and Extensibility](#07-modularity-and-extensibility) · [08 Data Infrastructure](#08-data-infrastructure)
- [09 Chart Ecosystem](#09-chart-ecosystem) · [10 Open Data](#10-open-data) · [11 Data Ownership](#11-data-ownership) · [12 Developer Experience](#12-developer-experience)
- [13 Documentation Inventory](#13-documentation-inventory) · [14 Agent Readiness](#14-agent-readiness) · [15 Dependencies and Limitations](#15-dependencies-and-limitations) · [16 Current State Summary](#16-current-state-summary)

## 01 Assessment Scope

Record the exact target. Branch, working copy and deployed application can differ.

| Field | Record |
|---|---|
| Assessment | [CS-YYYYMMDD-NN · UTC · owner] |
| Authority | [assignment · permitted actions · exclusions · destination] |
| Source | [repository · full SHA · branch or tag · local changes] |
| Vision | [path · revision · sections] |
| Scope | [included uses and audiences · exclusions and reasons] |
| Limits | [inaccessible surfaces · pending decisions · affected claims] |

| Target | Identity | Conditions | Evidence and boundary |
|---|---|---|---|
| Source | [SHA] | [paths inspected] | [reference] |
| Browser | [local or Pages · URL · build] | [device, profile, browser, data mode] | [release match] |
| Provider or service | [source · stream] | [direct, relay, stored or synthetic] | [authority · limits] |
| GitHub records | [issue, PR or decision] | [time read] | [validity] |

### Evidence

Make one claim per record. A registry entry proves registration. Opening the widget requires behavioral evidence. Documentation establishes intent, source shows structure and observations establish what happened, including unexpected behavior. Record where you looked before claiming absence.

| State | Meaning |
|---|---|
| `VERIFIED` | Appropriate evidence supports this claim for this target and condition. |
| `UNVERIFIED` | Access, conflicts or missing evidence prevent a conclusion. Give the next verification step. |
| `NOT_INSPECTED` | In scope and still pending. Say where to resume. |
| `OUT_OF_SCOPE` | Link the exclusion decision and reason. |

Index evidence once. Reuse its ID across capabilities. Prefer revision-pinned links. Share only synthetic examples and sanitized records. Exclude personal notes, real wallet addresses, secrets, raw backups and private paths. Mark any resulting limits.

| Evidence | Claim | Target, conditions and UTC | Source or reproduction | Observed result and limit |
|---|---|---|---|---|
| [E-001] | [CAP-001 · claim] | [target] | [link or steps] | [observation] |

## 02 Product Overview

Derive this overview from the inventory.

- **One sentence** — [who can do what with which data, in what environment]
- **First visit** — [first screen → useful result · CAP and E]
- **Return visit** — [persisted work, settings and recovery limits]
- **Developer** — [supported extension path and prerequisites]
- **Boundaries** — [accounts, wallets, providers, services and trading authority]

## 03 Feature Inventory

Assign stable `CAP` IDs to independent capabilities. Split materially different providers, conditions or user paths into variants such as `CAP-001/a` and `CAP-001/b`. Keep identity stable across versions.

| ID | Task and outcome | Entry point | Record | State |
|---|---|---|---|---|
| [CAP-001] | [action] | [menu, file or API] | [link] | [verification] |

### Capability record

Repeat for each claim.

| Field | Record |
|---|---|
| ID | [CAP-nnn or variant] |
| Capability | [short name · audience] |
| Description | [precondition → action → result today] |
| Implementation | [input → processing → output · state owner] |
| Source References | [pinned file, definition, document or decision] |
| Dependencies | [module, source or service · required or optional] |
| Limitations | [conditions, effects, unknowns] |
| Extensibility | [change points · shared components · M scenario] |
| Verification | [state from section 01 · precise claim and conditions] |
| Evidence | [E-nnn · limits or missing proof] |
| Ideal State Reference | [vision revision and section or reason for no match] |

### Map both directions

Check both directions. Record one row per approved goal. Allow many-to-many mappings, mark open or excluded goals separately and retain current features outside the vision. Document unmatched goals without inventing capability records.

| Vision reference and behavior | Decision type | Related CAPs | Evidence or question |
|---|---|---|---|
| [revision · section · goal] | [approved / open / excluded] | [IDs or search with no match] | [E or next check] |

## 04 Widget Inventory

Reconcile the registry, visible menus and docs. Keep entries found in only one source visible. Separate widget types from panel instances.

| Type and label | Purpose and CAP | How to add and configure | Data and dependencies | Source and evidence |
|---|---|---|---|---|
| [kind · name] | [task] | [menu, defaults, size] | [provider or local] | [file · E] |

| Type and CAP | Instances A and B | Shared state | Persistence and reopening | Evidence or limits |
|---|---|---|---|---|
| [type] | [settings, data, position] | [shared resource] | [outcome] | [reference] |

## 05 Workspace System

| Scenario | Before and after | State owner | CAP and evidence |
|---|---|---|---|
| First and return visits | [initial and restored content] | [profile or tab] | [reference] |
| Panel layout | [add, move, resize, overlap, keyboard] | [scope] | [reference] |
| Screen and appearance | [width, screen switch, theme] | [scope] | [reference] |
| Workspace management | [create, switch, remove, recover] | [scope] | [reference] |
| Two tabs | [same and separate workspaces, conflicting edits] | [write target] | [reference] |

## 06 Architecture Map

Trace a local widget and a live widget. Mark where state, decisions and data cross boundaries.

| Module and source | Responsibility | Input → output | Dependencies and consumers | CAP and evidence |
|---|---|---|---|---|
| [module] | [decision or state] | [contract] | [direction] | [reference] |

- **Local** — [action → panel → state → storage → reopen]
- **Live** — [provider → transport → transformation → calculation → view]
- **Lifecycle** — [first consumer → sharing → last unsubscribe → cleanup]
- **Failure** — [failed part → affected and surviving functions]

## 07 Modularity and Extensibility

Use section 06 to identify core, shared services and independent modules. For each scenario find a release-specific example. Cite changed files and PR for actual changes. Label steps inferred from source as predictions.

| ID | Change | Boundary to investigate | Example and CAP |
|---|---|---|---|
| M01 | Add a widget | What changes beyond the definition, body and menu? | [ref] |
| M02 | Modify a widget | Does a setting affect the shell or other widgets? | [ref] |
| M03 | Remove a widget type | What happens to saved layouts, settings and shared subscriptions? | [ref] |
| M04 | Connect an exchange | Who owns transport, symbols and history rules? | [ref] |
| M05 | Add a data type | Which transport, transformation and presentation layers change? | [ref] |
| M06 | Add an indicator | Can calculation, rendering, settings and persistence vary independently? | [ref] |
| M07 | Add a drawing tool | Which interaction, selection, appearance and storage rules are shared? | [ref] |
| M08 | Reuse a component | What dependencies follow a view or calculation into another panel? | [ref] |
| M09 | Link widgets | How is the selected value routed? Do unrelated instances stay independent? | [ref] |
| M10 | Extend without core changes | Where does the documented extension point end? What needs a rebuild? | [ref] |

### Repeat for each scenario

| Field | Record |
|---|---|
| Basis | [Mnn · CAP · actual change / source inspection / unknown] |
| Steps | [ordered module or file → change → reason] |
| Boundary | [module / registry / shared configuration or service / core / unknown] |
| Reuse | [inputs, outputs, contract, docs, example] |
| Cost and side effects | [duplication, unrelated changes, migrations, builds, regressions] |
| Evidence | [E · observed vs inferred · open question] |

A registration entry and a runtime change have different costs. File count alone cannot measure modularity. Distinguish shared subscriptions from user-defined links. Assess source registration, runtime file import and agent-assisted creation separately.

## 08 Data Infrastructure

| Panel, series, CAP | Provider, instrument, unit | History and live routes | Transformation and sharing | Evidence and limits |
|---|---|---|---|---|
| [type] | [source · contract] | [direct / relay / local] | [time, symbol, units, reuse] | [ref] |

Record supported assets, feeds, exceptions and access conditions. Trace last valid data, holes, reconnection and duplicates. On source changes, track old subscriptions, requests and late responses. Check per panel. Separate 0xViz hosting from any historical service supplied by 0xDeck.

## 09 Chart Ecosystem

For each chart, inventory series, indicators, drawings, overlays and data layers.

| Chart and object | Input and calculation | Rendering and interaction | Settings, storage and removal | CAP and E |
|---|---|---|---|---|
| [type · name] | [source, unit, window] | [price, pane or drawing] | [owner] | [ref] |

For account markers distinguish the price venue from the fill provider.

| Synthetic account | Fill time, side and price | Grouping and marker | Account switch | Evidence |
|---|---|---|---|---|
| [A/B · provider] | [input] | [result and rationale] | [old state] | [ref] |

Keep separate capabilities for fills, open positions and PnL.

## 10 Open Data

| Principle | Ask for each stream in section 08 | Stream, answer and evidence |
|---|---|---|
| Open Access | Which source, how much history and under what conditions? | [CAP · E] |
| Transparency | Which values are raw, transformed or calculated? | [CAP · E] |
| Verifiability | Can users reproduce the value for the same window and inputs? | [CAP · E] |
| Permissionless Access | Where are accounts, logins, wallets, signatures or special privileges required? | [CAP · E] |

Trace [source record and time] → [unit and conversion] → [group or formula] → [display] → [independent result and discrepancy].

## 11 Data Ownership

| Data class and CAP | Storage and scope | Recipient and trigger | Backup, deletion and recovery | Evidence |
|---|---|---|---|---|
| [notes, drawings, layout, settings or account selection] | [profile, tab, workspace or panel] | [field and purpose] | [extent and result] | [E] |

Where authorized, transfer synthetic data into a clean second profile. Compare the restored items by owner. Separate denied storage, legacy formats and corrupt backups. A personal backup may contain private data.

## 12 Developer Experience

Follow only documented prerequisites. Distinguish executed steps from a reading of instructions.

| Path | Starting document and prerequisites | Steps and first obstacle | CAP, result and evidence |
|---|---|---|---|
| Clean install and build | [tools, versions, patches] | [steps] | [ref] |
| First browser use | [services and network] | [steps] | [ref] |
| First widget | [example, contract, registry] | [M01] | [ref] |
| Chart or data extension | [standard and example] | [M ref] | [ref] |
| Contributing | [checks, evidence, handoff] | [steps] | [ref] |

## 13 Documentation Inventory

From the README, trace usage, architecture, extension, data, decisions and contribution guidance.

| GitHub record | Audience and question | CAP or decision | Match to release | Missing or conflicting material |
|---|---|---|---|---|
| [link] | [task] | [ID] | [E · observation] | [gap or outdated claim] |

## 14 Agent Readiness

Use only the repository URL and “Pick up the next roadmap task.” Read without starting work or consulting prior chats. Reuse valid `A14-008` evidence for this target. Leave launch decisions to the audit.

| Principle | Information available on GitHub | Source, evidence and missing context |
|---|---|---|
| Single Source of Truth | Current work, status and rationale | [ref] |
| Zero-Context Onboarding | Purpose, behavior, goals and files | [ref] |
| Agent Independence | Can a contributor use their own tools with these docs? | [ref] |
| Execution Readiness | Next task, scope, priority, prerequisites, acceptance and checks | [ref] |
| Continuous Handoff | Progress, blockers, last evidence and resume point | [ref] |
| Living Documentation | Latest change, guide, task record and roadmap | [ref] |

Record [selection and reason] → [first step] → [proof]. If blocked, give the missing decision and what follows.

## 15 Dependencies and Limitations

| Dependency | Required for | Limit | User impact and remaining functions | Evidence |
|---|---|---|---|---|
| [name and version] | [CAP · essential or optional] | [condition] | [visible state and recovery] | [ref] |

Separate supported devices and browsers from those observed. Link tab resume, disconnects, provider limits and storage quota to capabilities. Identify limitations of the assessment environment separately.

## 16 Current State Summary

**Summary** — [target · date · demonstrated uses · conditions · limits].

| Question | Answer and evidence |
|---|---|
| What works today? | [CAPs and exceptions] |
| How do the parts interact? | [sections 06 and 08] |
| What can change independently? | [M records · examples] |
| What touches shared services or core? | [M records · reasons and predictions] |
| Which claims are verified? | [E and environments] |
| What remains open? | [missing proof · impact · next step] |

Report unique capabilities, variants and counts by state separately. Keep the assessment interim while in-scope work is uninspected.

- [ ] Target, date, authority, conditions and release match are documented.
- [ ] Reconcile catalog, UI and promises. Retain unmatched items.
- [ ] Each capability has a source, state and evidence or a named gap.
- [ ] M01–M10 distinguish observation from inference and identify unknowns.
- [ ] Each approved goal has a CAP or a documented search. Mark undecided and excluded goals.
- [ ] Explain unresolved questions and how to resume.
- [ ] Sanitize shared records. Give accessible GitHub links or identify missing access.

### Handoff to gap analysis

| Field | Record |
|---|---|
| Status and version | [interim / scope complete · ID · UTC · SHA] |
| References | [vision · inventory · mappings · evidence index] |
| Comparable targets | [sections · CAP and E · conditions] |
| Open items | [target · missing information · consequence · decision] |
| First step | [starting record · completion criterion] |

Include the search boundary for unmatched goals. Insufficient evidence leaves a question open. This assessment grants no authority for subsequent work.
