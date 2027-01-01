# 04 — Evolution Roadmap

**0xViz · Product Evolution · 4/4 · v1.0** · [Repository](https://github.com/0xViz/0xviz.github.io)

> Which task can we take on next, why now, and what will demonstrate completion?

**Planning method and blank template.** This copy contains no assigned tasks, findings or delivery dates. Use it to prepare and maintain the roadmap in `docs/NEXT-STEPS.md`. Examples throughout are illustrative.

- [01 Roadmap Overview](#01-roadmap-overview) · [02 Strategic Priorities](#02-strategic-priorities) · [03 Architectural Foundations](#03-architectural-foundations) · [04 Development Phases](#04-development-phases)
- [05 Milestones](#05-milestones) · [06 Epics](#06-epics) · [07 Tasks](#07-tasks) · [08 Dependency Graph](#08-dependency-graph)
- [09 Execution Order](#09-execution-order) · [10 Acceptance Criteria](#10-acceptance-criteria) · [11 Progress Tracking](#11-progress-tracking) · [12 Decision Log](#12-decision-log)
- [13 Agent Handoff](#13-agent-handoff) · [14 Roadmap Maintenance](#14-roadmap-maintenance)

## 01 Roadmap Overview

Read the assignment, `AGENTS.md`, `docs/README.md`, `CONTRIBUTING.md` and applicable technical standards. Open the current plan and related records. Follow a specific assignment when given. For “Pick up the next roadmap task”, use [the selection procedure](#09-execution-order). Planning ends at the assigned deliverable. A template, comment, assignment event or status change alone grants no permission to implement or publish.

### Current plan at a glance

Update this summary whenever the next task or blocker changes.

| Field | Current record |
|---|---|
| Revision | [version · UTC · editor · permanent link] |
| Baseline | [release · full SHA · deployment match · limits] |
| Goal | [user outcome · vision link] |
| Announcement | [before or after first announcement · user decision] |
| Active phase and milestone | [PH · MS · completion criterion] |
| Last completed work | [task · merge and evidence] |
| Active work or handoff | [task · owner · latest record · next action] |
| Next feasible task | [link · rationale · first step or decision] |
| Blockers | [affected tasks · prerequisites · decision owner] |

### Inputs

| Source | Use |
|---|---|
| Vision | Approved goals, priorities, boundaries and unresolved questions in `docs/product/PRODUCT-VISION.md`. Pin the revision. |
| [Current state method](02-CURRENT-STATE.md) | Completed CS, CAP, M and E records in `docs/product/CURRENT-STATE.md`. |
| [Gap analysis method](03-GAP-ANALYSIS.md) | Dependencies and handoff in sections 15–16 of the completed `docs/product/GAP-ANALYSIS.md`, with GAP, V, impact and closure criteria. |
| Launch audit | Relevant decisions, control IDs and shareable findings for that release. |

If only blank forms exist, list missing inputs and preserve the previous plan. With partial inputs, plan only supported work. Keep questions open.

Use the roadmap to develop ideas and maintain order. When a task is due and scoped, open an Issue if authorized and link it both ways. Maintain detailed scope and latest handoff there. Connect the PR to evidence. Date mutable records and use full SHAs for version-specific claims.

## 02 Strategic Priorities

Verify and prepare the existing version without expanding features. Publish the roadmap and provide a GitHub-only handoff route before the first announcement on X. Build toward the vision afterward.

| Class | Treatment |
|---|---|
| `Launch Blocker` | Reference the audit or explicit decision, remedy and retest. The audit tracks clearance. |
| `Pre-Launch Improvement` | Explain value now and document any deferral. |
| `Foundation` | List enabled goals and technical prerequisites in 03 and 08. |
| `Evolution` | Connect approved outcomes to phases and milestones. |
| `Future Exploration` | Track pending choices in section 12 without committing to delivery. |

Preserve user priority for widget creation, chart extensions and then new data sources. Explain technical prerequisites that must precede them. Compatible files follow the same rules whether written by hand or produced by an agent.

| Target and gap | Impact | Enables | Order and rationale | Decision |
|---|---|---|---|---|
| [V · GAP] | [who gains what] | [linked work] | [why now] | [link] |

Link every verified gap to a task, shared task or reasoned deferral. Send `Unverified` items back for missing evidence.

## 03 Architectural Foundations

Inspect available contracts first. Tie proposed shared infrastructure to a concrete user need.

| Shared need | Current boundary | Minimum contract | Dependents | Evidence and question |
|---|---|---|---|---|
| [GAP] | [CAP · M · E] | [inputs, outputs, owner, lifecycle] | [EP or TASK] | [link] |

Explain which modules change on addition, modification and removal, especially core changes. Assign ownership of sources, processing, personal data and permission decisions. Protect existing workspaces, records and backups. Keep approved behavior distinct from choices such as SDK, file format and runtime. Record open options in section 12.

## 04 Development Phases

Use goal → phase (`PH`) → milestone (`MS`) → epic (`EP`) → task (`TASK`) → acceptance criterion (`AC`). With no agreed dates, specify order and conditions. Keep IDs stable across reprioritization. Link shared work to one primary record.

| Phase and order | Purpose | Entry conditions | Milestones | Exit and exclusions |
|---|---|---|---|---|
| [PH-01 · name] | [V · GAP · user outcome] | [prerequisites] | [MS IDs] | [proof · boundaries] |

## 05 Milestones

Describe a job a user or developer can now complete. Verify the integrated scenario after subtasks close. Track merge, deployment and announcement separately.

| Milestone and phase | Before → after | Required epics | End-to-end acceptance | Remaining limits |
|---|---|---|---|---|
| [MS-01 · PH-01] | [behavior] | [EPs] | [scenario · version · evidence] | [open or deferred] |

## 06 Epics

An epic groups work for one outcome. Revisit a task's scope or dependencies if it cannot be verified and handed over independently.

| Epic and parent | Gaps | Inclusions and exclusions | Tasks and dependencies | Joint acceptance |
|---|---|---|---|---|
| [EP-01 · MS-01] | [GAPs] | [scope] | [TASKs] | [result · proof] |

For example, a standalone import milestone might include a compatibility epic with separate tasks for recognizing a valid file and explaining rejection of an incompatible one. Check how both affect the current workspace.

## 07 Tasks

### Task card

Complete once per task. Make the starting point, boundaries and finish line clear to someone reading only its GitHub links.

| Field | Record |
|---|---|
| Task ID | [TASK-001 · action and outcome · PH, MS, EP · GitHub link] |
| Objective | [who can accomplish what] |
| Rationale | [why needed now · priority or decision record] |
| Vision Reference | [V · revision · principle or goal] |
| Gap Reference | [GAP · link · audit reference if applicable] |
| Current State | [CS · CAP · E · SHA · behavior and conditions] |
| Target State | [observable behavior] |
| Scope | [user paths, modules and outputs] |
| Non-goals | [behavior to preserve, untouched areas, later work] |
| Technical Context | [starting files, contracts, examples and decisions] |
| Dependencies | [prerequisites · evidence · blockers] |
| Constraints | [project rules, permissions, data, compatibility, performance] |
| Acceptance Criteria | [ACs from section 10] |
| Testing Requirements | [method, environment, regression cases, evidence] |
| Documentation Requirements | [guides, examples, work records] |
| Status | [state from section 11 · owner · updated UTC · PR and verified commit if applicable] |
| Handoff | [done · remaining · first action · decision or blocker · record] |

### Ready criteria

- [ ] Objective, priority rationale and evidence for current behavior are accessible.
- [ ] Scope, exclusions and decisions affecting implementation are clear.
- [ ] Required prerequisites are proven and conflicting ownership resolved.
- [ ] Criteria, checks, standards and documentation impact are specified.
- [ ] First step and GitHub handoff destination are known.

`Ready` describes preparation. Check user authorization before starting.

## 08 Dependency Graph

Translate the relationships in Gap Analysis section 15 into prerequisite → dependent task. Identify the output the dependent task needs.

| Prerequisite | Dependent | Relationship | Affected criterion | Evidence |
|---|---|---|---|---|
| [task, decision or service] | [TASK] | [required / helpful / unresolved] | [AC · reason] | [revision or missing proof] |

A required dependency blocks the task until satisfied. A helpful one reduces cost or duplication. Record alternatives. Investigate unresolved dependencies and link decisions affecting scope or acceptance. Mark cycles, extract a common contract or resolve a decision first. Recheck dependents when prerequisites are deferred, cancelled or reopened.

## 09 Execution Order

### Pick up the next roadmap task

1. Establish scope, authority and announcement phase. Keep post-announcement features in their phase.
2. For an explicit handoff, compare the last record in section 13 with the active PR. Avoid duplicating work someone else owns.
3. For new work, list `Ready` tasks in the current phase. Recheck readiness, required dependencies and changed decisions.
4. Follow approved product and milestone priorities, then task order. Explain skipped blockers. Move to the first independent eligible candidate only for a general request. For equally ranked tasks with no tie-breaker, record options, impact and the decision needed in section 12.
5. Cite the task, rationale, sources, acceptance criteria and first action. Proceed only within authority.

If no candidate qualifies, give the first blocker, needed proof or decision and the work it unlocks. Stay on an explicitly assigned blocked task.

| Order | Task and state | Selected or skipped | Reason and source | Next action or unblock condition |
|---|---|---|---|---|
| [rank] | [TASK] | [decision] | [link] | [action] |

**Example.** A awaits a file-format decision. B documents an independent usage example in the same phase. If B is the next eligible task, record A's blocker and select B.

## 10 Acceptance Criteria

Write one observable result per criterion using a unique ID such as `TASK-001/AC-01`. Separate normal behavior, failure, cancellation and regression checks.

| Criterion | Precondition | Action | Expected result | Verification |
|---|---|---|---|---|
| [TASK/AC] | [revision, environment, state] | [one action] | [measure and basis] | [check, outcome, SHA, link] |

For example, cancel an import with two panels and a synthetic note present. Check separately for no extra panel, unchanged positions and preserved note after reload.

Plan methods and evidence up front. A contributor working alone, with a team or with any chosen tool should be able to demonstrate the same result. Respect current standards, contribution rules and permissions.

| Criterion | Version and environment | Check | Observation and evidence | Remaining issue |
|---|---|---|---|---|
| [TASK/AC] | [commit or document revision] | [method and conditions] | [result · UTC · link] | [next step] |

For changes visible in a browser, record the user path and result in an authorized environment. Explain skipped checks and which claims remain unverified. Attach current evidence and updated docs. Confirm actual merge status separately. Updating a task grants no merge or publication authority.

## 11 Progress Tracking

| State | Meaning | Follow-up |
|---|---|---|
| `Backlog` | Defined but not fully prepared or ordered | Complete the task card. |
| `Ready` | Scope, dependencies, first step and acceptance established | Record authorized handoff. |
| `In Progress` | Work has started | Keep the resume point current. |
| `Blocked` | Waiting on access, prerequisite or decision | Reassess after resolution. |
| `In Review` | Checking results or awaiting feedback | Name missing proof. Return to implementation for fixes. |
| `Done` | Acceptance verified, docs current, changes delivered | Link evidence and any merge. Reassess goals and dependents. |
| `Deferred` | Postponed by decision | Record why and when to revisit. |
| `Cancelled` | User stopped the task | Preserve state. Resume only with authorization. |

| UTC | Task and owner | Previous → new | Rationale and release | Remaining step |
|---|---|---|---|---|
| [time] | [TASK · owner] | [transition] | [GitHub link] | [action] |

Count each task once per summary, even across epics. Exclude cancellations and deferrals from completed counts. Recheck each gap independently.

## 12 Decision Log

Preserve superseded decisions and link replacements in both directions. Identify the current decision and affected work. Pending choices stay open.

| Field | Record |
|---|---|
| ID and state | [DEC-001 · open / accepted / deferred / rejected / superseded · UTC] |
| Question | [choice and affected goal] |
| Options and basis | [observations, benefits, costs, uncertainty] |
| Outcome and rationale | [choice or missing input · owner · GitHub link] |
| Impact | [V, GAP, EP, TASK · priority, contract or guide] |
| Revisit | [trigger · previous and subsequent DEC IDs] |

## 13 Agent Handoff

Leave a short record whenever work pauses, changes hands or finishes.

| Field | Handoff |
|---|---|
| Task | [TASK · link · state · UTC · participants] |
| Scope | [authorized work, exclusions and decisions] |
| Last valid point | [branch or PR · full SHA · changes · any unpublished work] |
| Completed | [result · AC · evidence] |
| Unverified | [failed, skipped or pending checks and invalid decisions] |
| Blocker | [cause, owner, exit condition, affected tasks] |
| First step | [record to open · action · stopping condition] |
| Updates due | [task, docs, dependencies and follow-up links] |

### Rehearsal without chat history

Use only the repository URL and “Pick up the next roadmap task.” Cite evidence or a missing record for each question. Link to `A14-008` during an authorized audit.

| Principle | Question | Evidence |
|---|---|---|
| Single Source of Truth | Which plan, revision and task are current? | [link] |
| Zero-Context Onboarding | Where are purpose, behavior, goal and files? | [link] |
| Agent Independence | Can I use my tools without another process repository? | [link] |
| Execution Readiness | Why this task, what first step and how to verify? | [link] |
| Continuous Handoff | What is complete, where did it stop and which proof remains valid? | [link] |
| Living Documentation | Which guides, decisions and tasks changed together? | [link] |

If essential context is personal or private, record the missing public explanation. Keep real accounts, secrets, private paths and notes out of GitHub. State the decision needed and where work resumes.

## 14 Roadmap Maintenance

Update technical docs alongside behavior. After the user merges, update status from the verified release. Leave any unauthorized writes as pending handoff work.

| Event | Review and update |
|---|---|
| Product decision | Vision, DEC, goals and tasks, including rationale. |
| Behavior or contract change | Guides, examples, tests and acceptance records. |
| PR update | New commit and affected criteria. Replace stale evidence. |
| User merge | Task and PR, assessment, gaps and dependencies. Update CAP and E where verified. |
| Gap criteria met | Recheck GAP, V, epic and milestone. Keep open variants visible. |
| Deployment change | Check deployment identity and public claims. Flag uncertain release matches. |
| Pause, deferral or cancellation | Preserve history, reason, order, dependencies and resume conditions. |

### Before handoff

- [ ] Link roadmap revision, vision, completed assessment and gap records.
- [ ] Trace each confirmed gap to work or a decision. Expose unknowns.
- [ ] Separate launch requirements, shared prerequisites and later work.
- [ ] Trace phase, milestone, epic, task and criterion.
- [ ] Record dependencies, cycles, blockers and priority rationale.
- [ ] Give every ready task scope, first step, acceptance, checks and documentation.
- [ ] Support all six handoff principles with evidence.
- [ ] Sanitize the public plan. Distinguish completed, planned and unverified work.

**Final handoff** — [plan revision · GitHub entry · milestone · next task or decision · first step · remaining uncertainty].

Launch conditions including `A14-007` and `A14-008` belong to the audit. The user decides whether to merge or announce.
