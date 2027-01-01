# A14 · Open source readiness

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Assess first-time visitors, contributors and independent agents using `CONTRIBUTING.md`, `SECURITY.md`, `AGENTS.md`, `docs/README.md`, `.github/` and authorized GitHub views. Draft examples locally only. Never submit, open issues or change settings. A14-007 and A14-008 are mandatory for the first X announcement.

**References** — [Open Source Guides · getting started](https://opensource.guide/starting-a-project/) · [Open Source Guides · maintenance](https://opensource.guide/best-practices/) · [OpenSSF Scorecard](https://scorecard.dev/)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A14-001 · Contribution path

*REQUIRED* — Follow the steps for a typo and a major change separately.

- **Acceptance** — Contributors know where to start and which checks apply.
- **Evidence** — Both paths.

### A14-002 · Reporting routes

*REQUIRED* — Compare destinations for ordinary bugs and security reports.

- **Acceptance** — Private matters bypass public forms.
- **Evidence** — Link A01-008 and explain.

### A14-003 · Contribution terms

*REQUIRED* — Read license and contribution guidance together.

- **Acceptance** — Terms are clear and consistent.
- **Evidence** — Text references.

### A14-004 · Issue templates

*ADVISORY* — Follow the [bug report checklist](../../../CONTRIBUTING.md#bug-report-checklist) to the reporting destination as a new reporter. Compare any dedicated bug form with that guidance. If the destination is a blank issue, assess whether the written checklist is enough. Use a local draft only. A14-007/community covers availability.

- **Acceptance** — Guidance covers version, reproduction, outcome and personal data warnings.
- **Evidence** — Guidance link, destination type, fields or instructions and any missing detail. Record template availability only under A14-007/community.

### A14-005 · Expectations

*ADVISORY* — Trace usage questions, bugs, conduct issues and private security reports from README. Inspect only permitted views. Determine scope, channel and owner. Match any promised response time or maintenance schedule to current ownership. Invent no commitment and send no messages.

- **Acceptance** — Readers understand where to go and what to expect. Separate closed channels, conflicting times and public routing of confidential reports. Leave unsupported sustainability claims open.
- **Evidence** — Entry link, destination status, commitment or absence, ownership and source date. Never claim measured response times.

### A14-006 · Choice of contribution method

*ADVISORY* — Trace the same small documentation change unaided and with a contributor’s preferred agent.

- **Acceptance** — Both reach identical technical requirements and acceptance criteria without a specific agent, team, personal setup or external process repository.
- **Evidence** — Starting documents, shared criteria and any method-specific mandatory step.

### A14-007 · GitHub readiness at the first X announcement

*REQUIRED* — Start at the repository home as a signed-out visitor. Follow README and linked indexes. Use eight separate rows and reference current evidence from neighboring areas.

| Row | Acceptance |
|---|---|
| `A14-007/readme` | README explains the product, live app and present limits. Visuals and examples match the announced version. |
| `A14-007/user` | A first-time user can find how to create and use a browser workspace and run the project independently. |
| `A14-007/developer` | A developer can follow architecture, module boundaries and current extensions through a widget example. |
| `A14-007/vision` | Vision, open data, modularity and long-term goals are clear. Planned features are labeled as future work. |
| `A14-007/roadmap` | Before announcement, a reachable roadmap shows work from current to target state, priorities, dependencies and progress. |
| `A14-007/audit` | In [stage 5](../process/05-RE-AUDIT-AND-RELEASE-DECISION.md), methods, checklists and the current A12-007 summary are accessible on GitHub without signing in. Public content matches the reviewed sanitized text. |
| `A14-007/community` | License, contribution guide, security policy, private reporting, issue and PR templates are discoverable and usable. |
| `A14-007/repository` | Structure, description and links are current. Relevant settings, CI and deployments match the documented process. |

- **Acceptance** — Evaluate each row independently. The summary covers results to its cutoff without preempting the decision. Never publish missing documents or change settings during review.
- **Evidence** — GitHub links, version, observation time and concrete result per row. Reuse A11, A12, A13, A15 and A16. Keep privileged settings private. Split unavailable authorized evidence into `UNVERIFIED` rows.

### A14-008 · Agent-First Repository

*REQUIRED* — Rehearse the [six principles](../../product/PRODUCT-VISION.md#agent-first-repository) with only the repository URL and the instruction below. Exclude previous chats, local notes and agent memory.

> Pick up the next roadmap task.

This is a reading exercise. Start at the repository home and draft a handoff from GitHub records alone. Do not start work, open issues, write code, run tests or submit a PR.

| Row and principle | What the handoff must demonstrate |
|---|---|
| `A14-008/source` · Single Source of Truth | Link current status, priority and decisions. Resolve conflicting sources using GitHub records. |
| `A14-008/start` · Zero-Context Onboarding | Show a path from README to current behavior, goal, architectural rationale and files without owner explanations. |
| `A14-008/independence` · Agent Independence | Use `AGENTS.md`, `docs/README.md` and `CONTRIBUTING.md` to identify scope, standard and verification without a particular team, memory, separate workflow repository or private setup. |
| `A14-008/execution` · Execution Readiness | Select feasible work or the first item after unblocking. Give scope, exclusions, first action, criteria, verification and result location. |
| `A14-008/handoff` · Continuous Handoff | From the latest record recover completed work, PR and verification where present, remaining work, blockers and next step. Identify initial state for new work. |
| `A14-008/docs` · Living Documentation | Compare the latest relevant change to version, guide and task record. Show that instructions and roadmap status reflect it. |

Follow [roadmap order](../../product/templates/04-EVOLUTION-ROADMAP.md#09-execution-order) within phase and authority. Skip a blocked item for the first independent ready candidate. If all are blocked, examine all six principles against the first item after resolution.

| Available GitHub record | A14-008/execution verdict |
|---|---|
| A feasible item and all required details exist. | `PASS`. Explain selection and any skip. |
| All candidates demonstrably blocked. Blocker, owner, needed decision or evidence, next task and all details are recorded. | `PASS` for handoff. Keep the task `Blocked` and report impact. |
| Readable records lack order, blocker, decision owner or next step. This includes empty templates alone. | `FAIL`. Identify the decision prevented. |
| Access or evidence limits prevent assessment. | `UNVERIFIED`. Identify the missing record and verification route. |

- **Acceptance** — Judge all six separately without `N/A`. A well-documented blocker remains a blocker for release.
- **Evidence** — Source links, reviewed commit and observation time for mutable records per verdict.

## Handoff

Identify the missing user journey. Absence of an optional file alone cannot block release.

**Related areas** — [A01 security](A01-SECURITY.md) · [A10 legal and licensing](A10-LEGAL-AND-LICENSING.md) · [A15 release and maintenance](A15-RELEASE-AND-MAINTENANCE.md)
