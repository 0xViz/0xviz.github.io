# 4 · Findings and remediation

**0xViz Launch Master Audit · Process 4/5 · v1.0**

[Stage 3](03-AUDIT-EXECUTION.md) ← [Authority](../foundation/AGENT-RULES.md) · [Decision rules](../foundation/EVALUATION.md) → [Stage 5](05-RE-AUDIT-AND-RELEASE-DECISION.md)

**Purpose** — Turn observations into reproducible, prioritized work. Keep proposals, implementation and verification distinct.

**Inputs** — Target details, initial evidence, `MASTER-CHECKLIST.md` and `AUDIT-FINDINGS.md`. A planning assignment ends before implementation.

## Steps

1. Trace each `FAIL` and `PARTIAL` to a finding. Separate symptom, user impact and possible cause. Qualify unproven explanations.
2. Where cause and fix are shared, link all affected checks to one finding. Separate similar issues needing independent verification. Preserve redirects for consolidated IDs.
3. Apply the [severity scale](../foundation/EVALUATION.md). In one sentence explain who is affected, when, how badly and with what workaround. Keep repair effort separate from severity.
4. Prioritize immediate harm and launch blockers, then shared dependencies and remaining improvements. Exclude sensitive details from public titles and samples.
5. In the [remediation log](../templates/REMEDIATION-LOG.md) record each proposal, expected outcome, owner or decision maker, affected neighbors, retest and rollback needs. Leave unknown ownership explicit.
6. **Planning only** leaves the action `PROPOSED`. **Separate implementation authority** permits recording shareable scope, criteria and same-revision verification path. Audit notes confer no PR permission. Take only approved, safe references and change IDs from development records.
7. For an implemented change add `IMPLEMENTED` to the log and `PENDING_RETEST` to the card in `AUDIT-FINDINGS.md`. Require fresh evidence for resolution. Only the user can accept risk. Apply the [log mapping](../templates/REMEDIATION-LOG.md) and trace the same decision, target, rationale, date and validity from both records.

## Stop and handoff

Stop at the authority boundary. Preserve competing evidence and unresolved decisions when causes are disputed. A complete plan maps each finding to at least one action or reasoned deferral, each implemented change to a target and each retest to a scenario.

Record the candidate ID or absence of changes in `RUN-INDEX.md`. Reports may include unresolved findings and must describe their actual state.
