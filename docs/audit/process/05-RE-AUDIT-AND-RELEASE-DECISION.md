# 5 · Re-audit and announcement decision

**0xViz Launch Master Audit · Process 5/5 · v0.8**

[Stage 4](04-FINDINGS-AND-REMEDIATION.md) ← [Authority](../foundation/AGENT-RULES.md) · [Decision rules](../foundation/EVALUATION.md) → [Package index](../README.md)

**Purpose** — Recommend whether to announce one identifiable candidate, within demonstrated limits.

**Inputs** — Initial scope and checklist, evidence, findings, remediation log, candidate identity if changed and authority to re-audit.

## Steps

1. Prepare the [re-audit record](../templates/RE-AUDIT.md). State original target, candidate, configuration and data differences. Explain unchanged candidates. Never pass an unperformed retest.
2. **Map impact.** For every implemented fix identify the original check and neighboring flows. A note persistence change may affect reload, another tab, legacy records and backup recovery.
3. Apply [candidate evidence rules](../foundation/EVALUATION.md#evidence-for-a-new-candidate) to each row. Document identical conditions, new static equivalence evidence or fresh candidate observations. Repeat checks when behavior could change.
4. When authorized, use the [execution method](03-AUDIT-EXECUTION.md) for the original case and relevant regression checks. Preserve the original result. Enter measurements in `RE-AUDIT.md`. Date and link evidence for `VERIFIED_FIXED` or `REOPENED` in `AUDIT-FINDINGS.md`. Leave insufficiently evidenced issues open. Create separate cards for new problems.
5. **Prepare the candidate table.** Give each scoped ID and variant one effective row. Reconcile A12-007 variants and A14-007/audit in `RUN-INDEX.md` against the checklist. Keep them `PENDING` until reviewed below. Keep ongoing work pending too. Explain `UNVERIFIED` when a concluded review lacked proof. Exclude retries and references from totals.
6. **Review the summary.** Freeze a UTC cutoff and result revision. Prepare the [Public Audit Summary](../templates/RELEASE-READINESS.md#public-audit-summary) from that snapshot. Show ongoing reviews as pending. Assess text, redaction and maintenance under A12-007. Avoid certifying the summary’s own review or publication in advance.
7. **Review publication.** Under A14-007/audit compare signed-out access on GitHub to methodology, checklist and reviewed summary. Assign `PASS` for proven match and compliance, `FAIL` for proven absence or mismatch and `UNVERIFIED` for unavailable verification access. If no text exists yet, make no claim about a match. This task grants no publication authority.
8. **Refresh the decision.** Update those candidate rows and link from `RUN-INDEX.md`. Record findings for each `FAIL` and `PARTIAL`. Apply [decision rules](../foundation/EVALUATION.md) in order. Leave the frozen summary unchanged for these two post-cutoff checks alone. A new summary revision requires fresh content and publication checks. A changed product target returns to step 3.
9. In the [readiness report](../templates/RELEASE-READINESS.md) specify target, recommendation, basis, limits, open decisions and actions that could change the recommendation. Apply the [interim rule](../foundation/EVALUATION.md#interim-report) even for one pending advisory row. Use `HOLD` if a stop condition applies, otherwise `INCOMPLETE` while pending. Reference sensitive issues by safe IDs only. Keep the report in the [private record location](../foundation/AGENT-RULES.md#private-record-location).

## Closure

Reconcile counts with the candidate table, open findings with `AUDIT-FINDINGS.md` and target with scope. Include both summary reviews in the candidate table. Issue an interim report for any `PENDING` work. Resolve conflicts before finalizing. Hand over report and remaining work through `RUN-INDEX.md`. Trigger no deployment, release or announcement.
