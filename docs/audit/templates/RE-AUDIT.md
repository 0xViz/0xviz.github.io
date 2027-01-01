# Re-audit

**0xViz Launch Master Audit · RE-AUDIT · v1.0 · Stage 5**

> Blank template. Only for an authorized audit, copy to `<private-root>/runs/<run-id>/RE-AUDIT.md`. Keep completed records private. Preserve all initial results when preparing the current candidate table. Replace placeholders, explain unknowns and repeat rows as needed.

**Run** — `<run-id>` · **Target** — `<identity>` · **Updated** — `<UTC>` · **Owner** — `<owner>`

**Initial target** — `<ID>` · **Candidate** — `<ID>` · **Changed conditions** — `<scope>`

## Impact and retest

| Finding | Change | Original scenario and neighboring checks | Method or reason for no repeat | New evidence | Card and decision time |
|---|---|---|---|---|---|
| `<F-nnn>` | `<ref>` | `<IDs>` | `<step>` | `<E-nnn>` | `<AUDIT-FINDINGS.md entry and UTC>` |

Maintain finding status and history only in `AUDIT-FINDINGS.md`. Reference its decision here.

## Evidence validity

| Check and variant | Initial target and evidence | Candidate and basis | Valid claim and limits |
|---|---|---|---|
| `<ID>` | `<SHA, UTC, E-nnn>` | `<same conditions / fresh static comparison / new observation / barrier>` | `<candidate, evidence ID and reason>` |

On a target change, compare static content across revisions and demonstrate unchanged context. Require candidate-specific runtime and publication evidence. Never carry prior verdicts forward automatically.

## Current candidate table

Show one effective result per independent check and variant for each candidate. Retain prior tables by date and target. Exclude references and duplicate attempts from totals.

**Summary basis** — `<UTC cutoff, result set revision, summary revision>`. Initial results for every A12-007 variant and A14-007/audit stay `PENDING`. After review, enter candidate results below. Count only the current result.

| Check | Classification | Initial result | Candidate result | Target and evidence | Limit or rationale |
|---|---|---|---|---|---|
| `<ID>` | `<label>` | `<status>` | `<status>` | `<path>` | `<explanation>` |

**New findings and matters requiring a user decision** — `<IDs and reasons>`
