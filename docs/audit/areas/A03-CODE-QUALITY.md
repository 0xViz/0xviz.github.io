# A03 · Code quality

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Assess whether a developer can locate a behavior and predict the effect of changing it. Review `package.json`, TypeScript and ESLint settings, source and same-commit records. Sample at least one panel, calculation and storage flow. Use a separate approved copy for authorized automation. Leave source, formatting and tests unchanged.

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A03-001 · Static checks

*REQUIRED* — Review separate evidence for the target’s `npm run build` and `npm run lint` or run only if authorized.

- **Acceptance** — Each selected command succeeds at the target. Classify warnings and omissions.
- **Evidence** — Command, environment, exit status and coverage.

### A03-002 · Types and units

*ADVISORY* — Trace one market response through model and display, including conversions and defaults.

- **Acceptance** — Time, price and quantity types are clear. Invalid values remain distinguishable from zero.
- **Evidence** — Input, transformation, output and location.

### A03-003 · Repeated rules

*ADVISORY* — Compare naming, rounding and conversion for one concept across two panels.

- **Acceptance** — A shared rule has one owner or justified variations.
- **Evidence** — Two uses and the common rule.

### A03-004 · Change complexity

*ADVISORY* — Trace two hypothetical changes such as an indicator window and line color from menu through validation, persistence, reload and use. Separate decisions from pass-through layers. Count independent definitions and identify concrete dependencies requiring unrelated changes.

- **Acceptance** — Every authoritative rule is traceable. For uncontrolled duplication or unrelated edits, show an input that could cause divergence. File length or count alone proves nothing.
- **Evidence** — Input, files, function sequence, owner, repetitions, effects and reason for coupled edits per example.

### A03-005 · Unused code

*ADVISORY* — List supported entry points for one legacy name or module. Check imports, re-exports, dynamic registry, build settings, stored keys, tests and examples. Migration reads and standalone test helpers count. Identify caller and purpose. Leave unresolved dynamic paths open.

- **Acceptance** — Show legitimate uses or record a finding for unjustified content after excluding all supported paths. Limit any absence claim to coverage. One empty search is insufficient.
- **Evidence** — Candidate, entry points, results and limits. Never delete or refactor.

### A03-006 · Failure and empty data

*REQUIRED* — Trace a failed note save, pending price and empty series separately.

- **Acceptance** — Failures never appear saved. Missing prices never appear valid.
- **Evidence** — State, return value, user outcome and test.

### A03-007 · Effects and cleanup

*ADVISORY* — Match panel subscriptions, timers and event listeners to disposal paths.

- **Acceptance** — Ownership and lifetime are clear. Consumers cannot inadvertently close a shared resource for others.
- **Evidence** — Resource, cleanup path and scenario.

### A03-008 · Local conventions

*ADVISORY* — Check imports, display names, theme tokens and settings against project rules.

- **Acceptance** — Normative rules hold or a documented applicable exception exists.
- **Evidence** — Rule and source location.

## Handoff

Support judgments with user or maintenance impact. Limit conclusions to the sample.

**Related areas** — [A04 architecture](A04-ARCHITECTURE.md) · [A08 testing](A08-TESTING.md) · [A13 developer experience](A13-DEVELOPER-EXPERIENCE.md)
