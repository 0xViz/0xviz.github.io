# Announcement readiness report

**0xViz Launch Master Audit · RELEASE-READINESS · v1.0 · Stage 5**

> Blank template. Only for an authorized audit, copy to `<private-root>/runs/<run-id>/RELEASE-READINESS.md`. Keep completed records private. Use the current candidate table and evaluation rules. Replace placeholders, explain unknowns and repeat rows as needed.

**Run** — `<run-id>` · **Target** — `<identity>` · **Updated** — `<UTC>` · **Owner** — `<owner>`

- **Report type** — `<interim / final>`
- **Recommendation** — `<HOLD / INCOMPLETE / READY-WITH-NOTES / READY>`
- **Decisive reason** — `<decision rule and evidence>`

## Scope

`<Repository, full SHA, live version match, environments, period and unexamined surfaces>`

## Results

Use the effective candidate table in `RE-AUDIT.md` and current finding cards in `AUDIT-FINDINGS.md`. Count each variant once using its current result. User risk acceptance preserves technical results.

**Interim report rule** — Any current `PENDING` result makes this report interim. Evaluate `HOLD` first. Otherwise choose `INCOMPLETE`, even for exclusively `ADVISORY` pending work. Reapply all decision rules when the last pending row resolves.

**Ongoing reviews** — `<ID, missing step or duration, owner, next step and reassessment condition>`

| Group | PASS | FAIL | PARTIAL | UNVERIFIED | PENDING | N/A | Total |
|---|---|---|---|---|---|---|---|
| REQUIRED | — | — | — | — | — | — | — |
| ADVISORY | — | — | — | — | — | — | — |

- Open findings and severity — `<unique IDs>`
- Verified fixes — `<new evidence>`
- Accepted risks, limits and open questions — `<owner and duration>`
- Actions that would change the recommendation — `<priority order>`
- Decision for the user — `<options and impact>`
- Supporting records — `<scope, checklist, findings and re-audit links>`

## GitHub readiness at the first X announcement

| Required check | Current result and basis | Missing or blocked |
|---|---|---|
| A14-007 · Repository readiness | `<row, result and evidence for each of eight topics>` | `<missing topic or access limit>` |
| A14-008 · Agent-First Repository | `<result and evidence per principle, selected item or next item after resolution, first step>` | `<missing context, blocker, owner and condition>` |

This table summarizes counted results. Never add them twice. Both sets must be fully verified before `READY` or `READY-WITH-NOTES`. A confirmed violation means `HOLD`. Missing evidence alone means `INCOMPLETE` unless another hold condition applies.

## Additional controls in the decision

Link effective child results. Exclude this summary from counts. All applicable rows of the seven additional mandatory controls require `PASS`. A04-009 covers advanced modularity. A04-007 and A13-005 cover required current promises.

| Topic | Check | Observation, limitation and decision impact |
|---|---|---|
| Secrets | A01-009 | `<coverage, safe disposition and recheck>` |
| Modularity | A04-007, A13-005, A04-009 | `<present claims and separate future handoff>` |
| Open data | A07-009 | `<source, access, processing and reproducibility per series>` |
| Wallet | A07-010, A06-009 | `<accuracy and isolation by provider and scenario>` |
| Browser | A08-008, A06-010 | `<support matrix, verified targets, session limits and missing evidence>` |
| Public summary | A12-007, A14-007/audit | `<reviewed revision, sanitization, publication match and refresh condition>` |

## Which claims can appear on X?

| Claim | Evidence | Condition or limit | Decision |
|---|---|---|---|
| `<current function>` | `<evidence ID>` | `<limit>` | `<use / qualify / remove>` |

Describe specific verified behavior and limits. Avoid general security guarantees. Label future plans clearly.

**Roadmap available on GitHub before announcement** — `<link, current state, goal, first priority, dependencies and concrete step after announcement>`. If all work is blocked, state the decision needed and route back. A handoff rehearsal preserves task status. Keep open findings in their own records.

The report gives a recommendation. Publication, merge and announcement each require separate authority.

---

## Public Audit Summary

**Preparation** — Extract only the contents of the quotation below into a separate summary. Exclude the internal report, evidence directory, raw logs, personal data and sensitive details. Verify that every link works without private access. Apply A12-007 to the prepared text and A14-007/audit separately to its published GitHub version. This template grants no publishing permission.

> ### 0xViz · Audit summary
>
> **Version reviewed** — [revision, public commit link, match to live version if known]
>
> **Date** — [review period, latest UTC cutoff for results and summary revision]
>
> **Scope and method** — [user paths, browsers, devices, providers, local and live observations, synthetic cases, method and checklist links]
>
> **Verified results** — [observed behavior, conditions and shareable basis per result]
>
> **Known limitations** — [user impact, applicable constraints and safe workaround if available]
>
> **Unverified or pending** — [claim and reason it remains open]
>
> **Outside the review** — [separate exclusions and inapplicable conditions with reasons]
>
> **Currency** — [last update, earlier summary link, changes requiring review and update owner]
>
> This summary applies only to the stated version, conditions and period.

**Private review record** — `<summary revision, private evidence link per claim, redaction outcome, latest UTC check, public URL and match if published>`. Omit this line from shared material. Date any result set used for counts. Never represent an ongoing review of the summary as complete.
