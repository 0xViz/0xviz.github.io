# A15 · Release and maintenance

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Trace source, publication, ownership and recovery from `.github/workflows/pages.yml`, `.github/workflows/pr-checks.yml`, `CONTRIBUTING.md` and authorized records. Use document review and tabletop exercises only. Do not deploy, revert, tag or change settings.

**References** — [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A15-001 · Publication chain

*REQUIRED* — Match source SHA, Pages run, artifacts and publication record.

- **Acceptance** — Build origin and served output are demonstrable.
- **Evidence** — SHA and deployment reference.

### A15-002 · Required checks

*REQUIRED* — Derive checks from repository rules and change criteria. Link each to run, review or result evidence.

- **Acceptance** — Each requirement has current evidence for the candidate. A previous revision alone is insufficient. Identify any unresolved condition.
- **Evidence** — Basis, target commit, method, outcome, UTC and record link.

### A15-003 · Published output

*REQUIRED* — Review post-publication HTML and linked asset verification records.

- **Acceptance** — Trace served assets to target output.
- **Evidence** — Comparison and limits.

### A15-004 · Rollback

*REQUIRED* — On paper consider a release that fails to open and one that may have written workspaces in a format unreadable by its predecessor. Leave releases, branches and user records untouched.

1. Identify the current release and last verified candidate by full SHA, Pages run and artifact ID. Name missing records or recovery options.
2. For each incident give trigger, decision owner, authorized operator and permitted route. Only the user decides and performs any merge.
3. Assess reading and rewriting across both storage formats separately. Identify stop point, preservation steps and decision owner if newer data could be overwritten.
4. List proof needed for release identity, HTML and linked assets, first open and workspace survival. Identify stop and reporting paths on failure.

- **Acceptance** — Both cases have owners, traceable steps, safe stops and verification. Avoid unconditional rollback with unknown compatibility. Separate Pages and 0xDeck operations.
- **Evidence** — Version pair, records, storage contract, decision table and checklist. This establishes plan review only.

### A15-005 · Version identification

*ADVISORY* — Trace how a reporter would describe the installed version.

- **Acceptance** — Version links to changes and source.
- **Evidence** — Identifier and record.

### A15-006 · Service outage

*ADVISORY* — Walk through historical data unavailability on paper.

- **Acceptance** — Owner, impact, communication and recovery criteria are clear.
- **Evidence** — Decision path.

## Handoff

A recommendation grants no deployment authority. Label an untried rollback as a plan.

**Related areas** — [A01 security](A01-SECURITY.md) · [A06 reliability](A06-RELIABILITY.md) · [A08 testing](A08-TESTING.md) · [A14 open source readiness](A14-OPEN-SOURCE-READINESS.md)
