# Remediation and risk log

**0xViz Launch Master Audit · REMEDIATION-LOG · v1.0 · Stage 4**

> Blank template. Only for an authorized audit, copy to `<private-root>/runs/<run-id>/REMEDIATION-LOG.md`. Keep completed records private. Separate proposals, implementation and verification. Replace placeholders, explain unknowns and repeat rows as needed.

**Run** — `<run-id>` · **Target** — `<identity>` · **Updated** — `<UTC>` · **Owner** — `<owner>`

Link every action to an existing finding in `AUDIT-FINDINGS.md`. Preserve each action with its date and basis. Read current status on the finding card.

| Action | Effect on the card |
|---|---|
| `PROPOSED` or `DEFERRED` | Preserve technical status. |
| `IMPLEMENTED` | Record `PENDING_RETEST` using the implementation record. Verification remains open. |
| `RISK_ACCEPTED` | Record `ACCEPTED_RISK` under the same user decision. Preserve the check result. |

## `F-<nnn>` · `<Action>`

- Priority and dependencies — `<reason>`
- Owner and authority — `<owner and basis>`
- Action — `<PROPOSED / DEFERRED / IMPLEMENTED / RISK_ACCEPTED>`
- Proposed change and expectation — `<plan>`
- Work performed, date, change reference and candidate SHA — `<implementation record>`
- Neighboring functions and rollback plan — `<impact>`
- Retest and regression checks — `<IDs>`
- Acceptance or deferral — `<decision reference, owner, UTC, target, reason, duration and reconsideration trigger>`
- Follow-up — `<RE-AUDIT.md reference>`
