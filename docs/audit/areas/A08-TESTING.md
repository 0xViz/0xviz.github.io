# A08 · Testing

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Map coverage from `package.json`, `.github/workflows/pr-checks.yml`, `e2e/`, `backend/tests/` and project rules. Prefer sufficient existing evidence. Execute only requested checks in authorized environments. Confirm server startup authority separately. A08-008 is mandatory for claimed support at launch.

**References** — [Playwright best practices](https://playwright.dev/docs/best-practices)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A08-001 · Risks and tests

*REQUIRED* — Locate a direct test or repeatable manual case for every core promise.

- **Acceptance** — Critical paths have expected observations and verification owners.
- **Evidence** — Promise, test, criterion and gaps.

### A08-002 · Unit checks

*REQUIRED* — Separate `npm run test:market`, `npm run test:ui` and `npm run test:navigation` coverage.

- **Acceptance** — Selected tests ran and passed on target. Skips are visible.
- **Evidence** — Command, SHA, executed, passed and outstanding counts.

### A08-003 · Backend coverage

*REQUIRED* — When selected, review `python -m unittest discover -s tests` from `backend/` in the project environment.

- **Acceptance** — Selected service contracts were exercised with required results.
- **Evidence** — Environment, coverage and result.

### A08-004 · Browser journeys

*REQUIRED* — Select Playwright cases for first open, panel addition, saving and recovery.

- **Acceptance** — Tests check visible outcomes independently of previous profile state.
- **Evidence** — Scenario, browser or engine, version, target, result and corresponding A08-008 row.

### A08-005 · Real and mock data

*REQUIRED* — Compare mocked network routes and direct-data exceptions.

- **Acceptance** — Limit each claim to the path exercised.
- **Evidence** — Path and test type matrix.

### A08-006 · Repeatability

*ADVISORY* — Preserve the first failure. Follow scoped or existing retry policy. Match SHA, tool version, profile, fixture, clock and random inputs. List automatic retries separately. Record intermittent results under identical conditions. Separate changed conditions and explain differences. Exclude attempts that never started.

- **Acceptance** — Comparable results agree. A repeatable failure leaves the functional defect open. A later success cannot erase an earlier failure. Conflicting results under identical conditions fail repeatability.
- **Evidence** — Ordered attempt IDs, first failure, differing conditions, outcomes, functional check and barriers to comparable retries.

### A08-007 · Automation limits

*ADVISORY* — Compare CI with local checks, separating performance, browser and manual work.

- **Acceptance** — Every check outside CI has an identified owner.
- **Evidence** — Commands and environments.

### A08-008 · Browser compatibility

*REQUIRED* — Use the [scope matrix](../templates/SCOPE.md). Decide desktop and mobile separately for Chrome, Firefox, Safari and Edge. The planned claim and user decision determine support.

1. Define targets by browser, version, OS and device class. Use the same project revision and synthetic baseline.
2. Separate clean start, chart and second panel, layout edit, note save, reload and restore. Include touch, scroll and rotation on mobile and keyboard and pointer on desktop as promised.
3. Link matching A08-004, A09-002 and A06-010 records. Keep conclusions specific to device, browser and revision.

- **Acceptance** — Each supported target completes the task with reachable controls and correct restoration. Justify permitted platform differences. Visual similarity alone is insufficient.
- **Evidence** — Target ID, versions, device or simulation, input, path, expectation, result and evidence. Label WebKit, Chromium and viewport emulation accurately.

## Handoff

Missing evidence for a promised browser is `UNVERIFIED` even if another passed. Open support decisions stay open. A green suite never passes an unexecuted case. Report user risk before counts.

**Related areas** — [A05 performance](A05-PERFORMANCE.md) · [A06 reliability](A06-RELIABILITY.md) · [A07 data integrity](A07-DATA-INTEGRITY.md) · [A15 release and maintenance](A15-RELEASE-AND-MAINTENANCE.md)
