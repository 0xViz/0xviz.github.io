# Master checklist

**0xViz Launch Master Audit · MASTER-CHECKLIST · v1.0 · Stages 2–3**

> Blank template. Only for an authorized audit, copy to `<private-root>/runs/<run-id>/MASTER-CHECKLIST.md`. Keep completed records private. Use a consistent ID across records for each independent check and variant. Replace placeholders, explain unknowns and repeat rows as needed.

**Run** — `<run-id>` · **Target** — `<identity>` · **Updated** — `<UTC>` · **Owner** — `<owner>`

**Scope version** — `<SCOPE.md reference>` · **Checklist revision** — `<version>`

## Definitions

| ID and variant | Result stage | Surface, condition and input | REQUIRED / ADVISORY and reason | Prerequisite and scope record | Method and basis | Acceptance and evidence type |
|---|---|---|---|---|---|---|
| `<Axx-nnn/variant>` | `<3 or 5>` | `<environment>` | `<decision>` | `<permission, dependency, SCOPE.md ID if applicable>` | `<guide and step>` | `<expectation and proof>` |

Assign every A12-007 variant and A14-007/audit to stage 5. Their initial rows remain `PENDING`. Record their current results in `RE-AUDIT.md` in stage 5. First assess other rows in stage 3.

For example, if the A06-001/direct freshness threshold is in `P-001`, reference that ID under prerequisites and match the criterion. Hold only the affected variant for a pending value or permission. Never change a threshold to fit measurements. The example ID conveys no approval or result.

### Creating variants

Align these examples with `SCOPE.md`. Separate independent questions. When counting child rows, exclude their parent from totals. Example IDs retain the source labels `seri-1` (series 1) and `hedef-1` (target 1).

| Area | Example ID | Separate conditions |
|---|---|---|
| Secrets | `A01-009/history` | Source, history, deployment, CI/CD and rechecks where needed |
| Panel isolation | `A04-002/chart/clone` · `A04-002/chart/feed` | Independent clone settings and continuity after another panel closes |
| Modularity | `A04-009/remove` | Each advanced scenario and sample type. Reference A04-007 and A13-005 for current promises. |
| Open data | `A07-009/seri-1/verify` | Source, transformation, verification and access per series |
| Wallet | `A07-010/hl/group` · `A06-009/lighter/late` | Provider, trade scenario, delayed response, neighbor and failure |
| Browser | `A08-008/hedef-1/restore` · `A06-010/hedef-1/wake` | Each supported target, user journey and session scenario |
| Public results | `A12-007/redaction` · `A14-007/audit` | Accuracy, sanitization, currency and GitHub accessibility |

Evidence may support multiple questions. If one record shows both isolation and trade accuracy, state the specific observation in each row. Never use real accounts or secrets.

**Shared questions** — `<related area → primary check and variant → shared observation>`. Count a question once. Add rows only for distinct criteria.

## Results

| ID and variant | Target and UTC | Status | Actual observation or barrier | Evidence and finding | Next step |
|---|---|---|---|---|---|
| `<ID>` | `<target>` | `<status>` | `<observation>` | `<ID and path>` | `<step>` |

Allowed results are `PENDING`, `PASS`, `FAIL`, `PARTIAL`, `N/A` and `UNVERIFIED`. Preserve the initial record. Add candidate results to `RE-AUDIT.md`.

## Evidence record

Copy this section to `evidence/E-<nnn>-<check>.md` in the private run. Use the base ID in the filename and full variant inside. For `A06-001/direct` use a name such as `evidence/E-001-A06-001.md`. Allocate unique evidence numbers within the run.

- ID, check, UTC and target — `<details>`
- Environment, start, tool and data mode — `<conditions>`
- Steps, command where applicable and exit status — `<reproduction>`
- Expected and observed — `<measurement and unit>`
- Sanitized attachments and limits — `<relative paths and limits>`
