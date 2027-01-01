# A11 · Repository hygiene

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Review the authorized tree, `.gitignore`, `AGENTS.md`, tool guides, `experiments/`, examples and authorized history. Record content classes and reasons for sharing. Leave files and history untouched.

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A11-001 · Distribution scope

*REQUIRED* — Compare source, samples and generated artifacts with the repository inventory.

- **Acceptance** — Each distributed class has a known purpose.
- **Evidence** — Category and rationale.

### A11-002 · History coverage

*REQUIRED* — Match accessible current and legacy branches, tags and ranges to an existing report. Document gaps and inaccessible history. A missing branch proves no prior review.

- **Acceptance** — Claims are verifiable and limited to the history actually covered, including shallow copies.
- **Evidence** — Range, endpoints, date and report ID. A01-009 reuses coverage and handles secret alert resolution separately.

### A11-003 · Legacy traces

*REQUIRED* — Classify 0xDeck references by storage key, data source, product name and internal operating guidance.

- **Acceptance** — Preserve necessary compatibility. Legacy deployment instructions never misdirect new users.
- **Evidence** — Categories and recommendations.

### A11-004 · Internal tools

*ADVISORY* — Identify dependencies on personal paths, external team processes or particular tools in contribution and agent guidance.

- **Acceptance** — Required contribution steps are distinguishable from maintainer tooling.
- **Evidence** — Document and intended audience.

### A11-005 · Examples and experiments

*ADVISORY* — Inventory examples, experiments and prototypes from directories and linked guides. List purpose, entry, data, dependencies and claimed support. Compare each with README, menu or registry and A11-001 distribution. Separate source-only, developer examples and release features.

- **Acceptance** — Status is clear at point of use. A prototype requiring extra setup cannot appear ready to use. Directory names alone cannot establish support.
- **Evidence** — Path, claim, actual access, distribution evidence and differences per item. Leave unproven source or release cells open.

### A11-006 · File cost

*ADVISORY* — Rank large images and binaries by purpose and inclusion in the release.

- **Acceptance** — Size meets the agreed budget or has a reasoned exception.
- **Evidence** — Size and usage location.

## Handoff

Flag cleanup proposals affecting storage compatibility. Never move or delete material during review.

**Related areas** — [A02 privacy and personal exposure](A02-PRIVACY-AND-PERSONAL-EXPOSURE.md) · [A10 legal and licensing](A10-LEGAL-AND-LICENSING.md) · [A13 developer experience](A13-DEVELOPER-EXPERIENCE.md)
