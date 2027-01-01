# A04 · Architecture

**0xViz Launch Master Audit · v0.7**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Trace one local panel and one live panel with existing model tests. Use `AGENTS.md`, `docs/WIDGET-STANDARD.md`, `docs/WIDGET-GUIDE.md`, `docs/CHART-OBJECT-STANDARD.md`, `src/App.tsx`, `src/widgets/registry/definitions.tsx` and applicable `src/lib/` contracts at the target version. A04-007 is mandatory for current launch promises. Reserve A04-009 for further extension scenarios.

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A04-001 · Panel definition

*REQUIRED* — Trace registry to menu, header and panel instance.

- **Acceptance** — Type, label, initial size and settings come from their designated sources.
- **Evidence** — Map definition and consumer files.

### A04-002 · Instance isolation

*REQUIRED* — Place A and B of the same type in one workspace and C in another. Repeat for a local widget and an isolated live widget. Derive ownership from the contract, including shared workspace notes and panel-specific chart preferences. Restore the pre-close layout and verify matching keys before the feed case.

| Variant | Action | Expected observation |
|---|---|---|
| `id` | Open A, B and C. | Three unique IDs with correct workspace associations. |
| `edit` | Move A and change an instance setting where available. | B keeps its position and independent settings. Only documented fields are shared. |
| `workspace` | Change the corresponding field on C and return. | No write reaches the workspace of A and B. |
| `clone` | If supported clone A to D, edit D, then A. | Fresh ID and defined inheritance. Later independent edits stay separate both ways. |
| `reload` | Reopen each workspace after reload. | Persistent position, settings and content return to the right instance. |
| `close` | Close B, switch workspaces and reload. | B leaves the open list. Remaining instances and records survive. |
| `feed` | Send tagged events before and after closing B. | A receives the next event once. No B listener remains. See A05-006 for final disposal. |

- **Acceptance** — Decide each behavior separately. Justify exclusions only for unavailable variants. Never infer intended sharing from what happened.
- **Evidence** — Workspace, alias, ID, before and after values, owner and basis per step. Include event and listener counts. IDs alone cannot establish isolation.

### A04-003 · Workspace ownership

*REQUIRED* — Trace a mounted panel’s note write from context to storage.

- **Acceptance** — The tab passes its workspace ID explicitly. Another tab’s last save cannot redirect the write.
- **Evidence** — Call chain and multi-tab case.

### A04-004 · Data routing

*REQUIRED* — Map Perp Chart and one 15-minute panel in direct and relay modes.

- **Acceptance** — Routing and exceptions match documentation and reveal the layer supplying each stream.
- **Evidence** — Panel, mode, provider, transport and storage.

### A04-005 · Shared streams

*ADVISORY* — Trace creation, reference tracking and shutdown for two consumers of one channel.

- **Acceptance** — Ownership and lifetime are traceable to source and contract.
- **Evidence** — Subscription graph, owner and source link. Reference A04-002 `feed` for continuity and A05-006 for counts and final disposal.

### A04-006 · Chart object contract

*REQUIRED* — Compare settings, visibility, persistence and removal for one drawing and one indicator against the target capability matrix.

- **Acceptance** — Required shared components and behaviors are present. Track documented differences explicitly.
- **Evidence** — Object type, matrix row, implementation and evidence.

### A04-007 · Promised extensions

*REQUIRED* — Trace each advertised extension from guide to implementation. Map template, registration, body, menu, settings and storage for the A13-005 panel without editing code.

- **Acceptance** — Supported paths follow existing contracts. Guides identify shared registration, core edits and rebuilds accurately. Unrelated panels need no change.
- **Evidence** — Claim, guide section, SHA, example and affected modules. Distinguish projected changes from implemented behavior. Require version-specific verification for working claims.

### A04-008 · Optional services

*ADVISORY* — Separate tasks that work without backend access from service-specific content.

- **Acceptance** — Trace each service dependency and remaining independent paths to technical evidence. Assess setup-free first use under A13-004.
- **Evidence** — Component, required input and effect of absence.

### A04-009 · Module independence and reuse

*ADVISORY* — Trace one local and one live panel, reusing matching [Current State section 07](../../product/templates/02-CURRENT-STATE.md#07-modularity-and-extensibility) records. Do not build examples or remove modules.

| Scenario | Boundary | Acceptance |
|---|---|---|
| Change | Add a display setting. | Owner and affected instances are clear. No new conditions in unrelated modules. |
| Remove | Drop a type, reopen a legacy layout and release subscriptions. | Protection of other types and user records is traceable. |
| Reuse | Share a calculation or view across panels. | No private state from the original panel is needed. |
| Add a source | Trace provider data to the common format and view. | Provider rules and necessary shared changes have known locations. |
| Add an indicator | Trace calculation, drawing, settings and persistence. | Shared tools suffice without a separate interaction or settings system. |

- **Acceptance** — Assess each scenario against its row. Distinguish catalog registration from changes to core behavior. File count alone is inconclusive.
- **Evidence** — Existing example, needed files and reasons, reused parts, core impact and evidence limits per scenario.

## Handoff

Record each broken current promise once in A04-007. Send future constraints to [Gap Analysis sections 05–06](../../product/templates/03-GAP-ANALYSIS.md#05-modularity-gaps). A missing future feature alone cannot block launch. Cite a broken contract or maintenance impact before calling a design choice a defect.

**Related areas** — [A03 code quality](A03-CODE-QUALITY.md) · [A05 performance](A05-PERFORMANCE.md) · [A06 reliability](A06-RELIABILITY.md) · [A13 developer experience](A13-DEVELOPER-EXPERIENCE.md)
