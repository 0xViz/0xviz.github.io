# 0xViz Launch Master Audit

**Open Source Release Readiness Process · v1.0 · English**

This package helps an independent agent assess readiness for the first broad 0xViz announcement. Its **36 documents** include 32 for audit work and four for product evolution. The **16 areas and 120 control definitions** describe planned coverage. Individual conditions can require separate result rows. The package version appears here. Each file carries its own source document revision.

**Latest interim result** — [Audit summary](SUMMARY.md) of the version checked before the first announcement.

## Start here

**Identify the assignment first.** For documentation alone, edit the specified material or blank template and stop. Never initiate an audit, create run records or change the application for a documentation task. Follow the [authority and handoff rules](foundation/AGENT-RULES.md) for every assignment.

### Launch Master Audit

**Is the current version ready for the first X announcement?**

- **New audit** — Read [starting an audit](#starting-an-audit), then start at [stage 1](process/01-RESEARCH-AND-SCOPING.md). If authorized only to scope, record scope and handoff and stop.
- **Existing audit** — Confirm target, scope and next action in the named private run’s `RUN-INDEX.md`. Avoid guessing by most recent directory.

### Product Evolution

**How will 0xViz reach its intended design?** Start with the assigned row. This path alone starts no audit.

| Assignment | Start | Output or stop point |
|---|---|---|
| Define the ideal product | [01 · Ideal State](../product/PRODUCT-VISION.md) | Separate approved decisions, proposals and open questions. |
| Document today’s product | [02 · Current State](../product/templates/02-CURRENT-STATE.md) | Create a CS record of capabilities, evidence and limits for one version. |
| Identify gaps | [03 · Gap Analysis](../product/templates/03-GAP-ANALYSIS.md) | Compare the vision to the relevant CS record. With an empty CS, index targets only. |
| Plan the roadmap | [04 · Evolution Roadmap](../product/templates/04-EVOLUTION-ROADMAP.md) | Prioritize verified gaps. Never infer work order from blank templates. |
| “Pick up the next roadmap task” | Current GitHub plan, latest handoff and [selection rule](../product/templates/04-EVOLUTION-ROADMAP.md#09-execution-order) | Explain the choice and first step or blocker. Verify scope and authority before implementation. |

When the same instruction appears in [A14-008](areas/A14-OPEN-SOURCE-READINESS.md), rehearse handoff only. Do not begin development.

## What needs to be ready before the first X announcement?

1. **Launch readiness** — Evaluate the existing version the user intends to announce. Keep new features outside launch requirements. Review current functions, security, data accuracy, licensing and user promises. Plan remediation and rechecks within authority.
2. **Evolution roadmap** — Before the first post, GitHub should contain a prioritized roadmap from verified current state to the [product vision](../product/PRODUCT-VISION.md). Distinguish current capabilities, planned work and undecided proposals. Continue development from that roadmap after the announcement.

**Product Evolution** — [01 · Ideal State](../product/PRODUCT-VISION.md) → [02 · Current State](../product/templates/02-CURRENT-STATE.md) → [03 · Gap Analysis](../product/templates/03-GAP-ANALYSIS.md) → [04 · Evolution Roadmap](../product/templates/04-EVOLUTION-ROADMAP.md). Route advanced modularity observations here. Blank templates alone establish neither an assessment nor a prioritized development plan.

## Agent-First Repository

A user should be able to point a new agent at the [0xViz repository](https://github.com/0xViz/0xviz.github.io) and say **“Pick up the next roadmap task.”** GitHub records alone should explain where to begin. The [six principles](../product/PRODUCT-VISION.md#agent-first-repository) define this experience. [A14-008](areas/A14-OPEN-SOURCE-READINESS.md) requires separate evidence for each at first announcement.

- **Project** — From README, reach current behavior and limits, vision, architecture, engineering standards, decision rationale and priorities.
- **Task** — State purpose, current-state reference, desired behavior, scope, exclusions, priority, dependencies, acceptance and verification.
- **Handoff** — Keep completed work, remaining tasks, blockers, applicable PRs and proof current in GitHub. The next agent can identify the first action or decision needed and why.
- **Currency** — Update affected documentation and roadmap records alongside product, architecture and process changes. Keep contribution independent of any particular agent, team or external method.

Both [GitHub readiness and independent handoff](areas/A14-OPEN-SOURCE-READINESS.md) are mandatory at first announcement. GitHub supplies context. The user authorizes work. Check repository rules at the target version.

**Freedom to contribute** — Work independently, with a team or with a tool of your choice. 0xViz documentation, task records and technical standards should suffice. A hand-written widget and one described to an agent follow the same product contract. Keep present support distinct from future goals.

## Starting an audit

1. Read [project context](foundation/PROJECT-CONTEXT.md), [authority and handoff](foundation/AGENT-RULES.md) and [evidence and decision rules](foundation/EVALUATION.md) in order. Source paths refer to the [0xViz repository](https://github.com/0xViz/0xviz.github.io). Follow the target’s `AGENTS.md` and `docs/README.md`.
2. Verify the [private record location](foundation/AGENT-RULES.md#private-record-location). Enter each run through `<private-root>/runs/<run-id>/RUN-INDEX.md` outside the release package and public repository.
3. For a new run select inputs from the [38-control parameter table](foundation/EVALUATION.md#parameters). Record decisions in [SCOPE](templates/SCOPE.md). In [MASTER-CHECKLIST](templates/MASTER-CHECKLIST.md) assign each question [one primary control](foundation/EVALUATION.md#shared-observations) and result stage. Resume inherited work at the recorded stage.
4. Read initial results in `MASTER-CHECKLIST.md`, effective candidate results in `RE-AUDIT.md` and current finding status in `AUDIT-FINDINGS.md`. All A12-007 variants and A14-007/audit receive [stage 5 evaluation](foundation/EVALUATION.md#result-stage). When targets change, check [evidence validity](foundation/EVALUATION.md#evidence-for-a-new-candidate).
5. Perform only assigned work. Hand over records at the authority boundary. No stage automatically publishes anything.

## Five stages and blank templates

Use [RUN-INDEX](templates/RUN-INDEX.md) for every audit. Copy templates into the private run and fill only those copies. GitHub should hold shareable project documentation, methodology, checklists and a sanitized [public summary](templates/RELEASE-READINESS.md#public-audit-summary). Exclude completed audit files and evidence directories from public packages. This package grants no GitHub write or publication authority.

| Guide | Records |
|---|---|
| [1 · Research and scoping](process/01-RESEARCH-AND-SCOPING.md) | [SCOPE](templates/SCOPE.md) |
| [2 · Checklist development](process/02-CHECKLIST-DEVELOPMENT.md) | [MASTER-CHECKLIST](templates/MASTER-CHECKLIST.md) |
| [3 · Audit execution](process/03-AUDIT-EXECUTION.md) | [MASTER-CHECKLIST](templates/MASTER-CHECKLIST.md) · [AUDIT-FINDINGS](templates/AUDIT-FINDINGS.md) |
| [4 · Findings and remediation](process/04-FINDINGS-AND-REMEDIATION.md) | [AUDIT-FINDINGS](templates/AUDIT-FINDINGS.md) · [REMEDIATION-LOG](templates/REMEDIATION-LOG.md) |
| [5 · Re-audit and decision](process/05-RE-AUDIT-AND-RELEASE-DECISION.md) | [RE-AUDIT](templates/RE-AUDIT.md) · [AUDIT-FINDINGS](templates/AUDIT-FINDINGS.md) · [RELEASE-READINESS](templates/RELEASE-READINESS.md) |

## Additional launch coverage

The [decision rules](foundation/EVALUATION.md#approved-additional-controls) make seven additional checks mandatory where applicable and advanced modularity advisory. All eight already count toward the 120 below.

| Topic | Reference | Record |
|---|---|---|
| Modularity | [A04-009](areas/A04-ARCHITECTURE.md) | Verify current promises through A04-007 and A13-005. Send advanced needs to Product Evolution. |
| Open data | [A07-009](areas/A07-DATA-INTEGRITY.md) | Provenance, calculation, independent verification and access conditions |
| Wallet | [A07-010](areas/A07-DATA-INTEGRITY.md) · [A06-009](areas/A06-RELIABILITY.md) | Trade markers, switches and panel isolation |
| Browser | [A08-008](areas/A08-TESTING.md) · [A06-010](areas/A06-RELIABILITY.md) | [Support matrix](templates/SCOPE.md) and session recovery |
| Secrets | [A01-009](areas/A01-SECURITY.md) | Surfaces reviewed and remediation evidence |
| Public report | [A12-007](areas/A12-DOCUMENTATION.md) | [Public Audit Summary](templates/RELEASE-READINESS.md#public-audit-summary) content and separate publication verification under A14-007/audit |

## Area index

Use the area guides throughout the five stages. Check labels against scope. Confirm environment, basis, criterion and evidence type before execution. External references are starting points for research. Record applicable versions and conditions in scope.

| Area | Controls |
|---|---|
| [A01 Security](areas/A01-SECURITY.md) | 9 |
| [A02 Privacy and personal exposure](areas/A02-PRIVACY-AND-PERSONAL-EXPOSURE.md) | 8 |
| [A03 Code quality](areas/A03-CODE-QUALITY.md) | 8 |
| [A04 Architecture](areas/A04-ARCHITECTURE.md) | 9 |
| [A05 Performance](areas/A05-PERFORMANCE.md) | 7 |
| [A06 Reliability](areas/A06-RELIABILITY.md) | 10 |
| [A07 Data integrity](areas/A07-DATA-INTEGRITY.md) | 10 |
| [A08 Testing](areas/A08-TESTING.md) | 8 |
| [A09 Usability and accessibility](areas/A09-UI-UX.md) | 6 |
| [A10 Legal and licensing](areas/A10-LEGAL-AND-LICENSING.md) | 6 |
| [A11 Repository hygiene](areas/A11-REPOSITORY-HYGIENE.md) | 6 |
| [A12 Documentation](areas/A12-DOCUMENTATION.md) | 7 |
| [A13 Developer experience](areas/A13-DEVELOPER-EXPERIENCE.md) | 6 |
| [A14 Open source readiness](areas/A14-OPEN-SOURCE-READINESS.md) | 8 |
| [A15 Release and maintenance](areas/A15-RELEASE-AND-MAINTENANCE.md) | 6 |
| [A16 Public perception](areas/A16-PUBLIC-PERCEPTION.md) | 6 |
| **Total** | **120** |

## Handoff example

`A06-001` covers feed interruption. Separate `A06-001/direct` and `A06-001/relay` if both routes are in scope. Give evidence an ID such as `E-001`. Link a confirmed breach to a finding such as `F-001`. Changes and rechecks reference the same finding. These IDs illustrate the method only.

## Assigning a task

**Launch Master Audit**

> Take on [stage and task] for [target version]. Use [new or run ID] and [authorized private location reference]. Limit work to [permitted actions]. Stop after [delivery point] and state what remains.

**Product Evolution**

> Work on [task] for [vision / current state / gaps / roadmap] using [GitHub links or record IDs] at [target version]. Prepare the output in [authorized location]. Stop when [expected output] is ready and identify open questions.

Replace bracketed text with the actual assignment. Examples alone grant no authority.
