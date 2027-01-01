# 3 · Audit execution

**0xViz Launch Master Audit · Process 3/5 · v1.0**

[Stage 2](02-CHECKLIST-DEVELOPMENT.md) ← [Authority](../foundation/AGENT-RULES.md) · [Decision rules](../foundation/EVALUATION.md) → [Stage 4](04-FINDINGS-AND-REMEDIATION.md)

**Purpose** — Collect reviewable evidence against predefined checks.

**Prerequisites** — Explicit audit execution authority, fixed `SCOPE.md` and `MASTER-CHECKLIST.md` revisions, selected area guides and a suitable environment. Reading this guide grants no authority.

## Running one row

1. Take the next row for this stage from `RUN-INDEX.md`. Compare identity, method, permission, sample data and criteria. Prevent concurrent writers to the same row. When returning from stage 5, record results in the candidate table.
2. Read expectations before measuring. Record initial state, tool or browser version, data mode, network boundary and UTC. Exclude methods needing real backups or wallet data.
3. Follow the area method. For commands record repository-relative directory, sanitized invocation, exit status and completed subchecks. Keep skipped cases visible even after successful exit.
4. Assign each measurement an ID under the run’s `evidence/` directory, for example `E-001-A06-001.md`. Include check ID and [required evidence fields](../foundation/EVALUATION.md). Omit raw user data and full network traces. Preserve independent verifiability after sanitization.
5. Compare actual and expected, then record one result. For unexpected effects, consider safe repetition from identical conditions. Keep conflicting attempts and state frequency for proven intermittent failures.
6. For `FAIL` or `PARTIAL` create or reference the [finding card](../templates/AUDIT-FINDINGS.md) and link back to the row. Record the observation when cause is unknown. Leave code unchanged. Missing information alone needs a barrier record.
7. Record state created and remaining limits. Clean up only authorized temporary resources dedicated to this assignment. Leave other files, records and sessions intact.

## Reading evidence

A synthetic sequence demonstrates only the observed behavior for that input. Real provider availability and handling of other sequences need separate evidence. Give real connectivity a distinct row when included.

## Stop and handoff

Apply [agent rules](../foundation/AGENT-RULES.md) when the candidate changes, scope would be exceeded or side effects appear. At timeout report partial progress. Never pass unattempted checks.

Every stage 3 row needs evidence or a reason, every evidence record a check ID and every proven violation a finding link. Any stage 3 row still `PENDING` keeps this stage open.

**Handoff to stage 5** — Leave [stage 5](../foundation/EVALUATION.md#result-stage) A12-007 variants and A14-007/audit at `PENDING`. The summary comes later, so these rows allow stage 3 to close. Record each ID, required input and recipient in `RUN-INDEX.md`. Hand over open findings, uncertainties and first assessment task separately.
