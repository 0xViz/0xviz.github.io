# 03 — Gap Analysis

**0xViz · Product Evolution · 3/4 · v1.0** · [Repository](https://github.com/0xViz/0xviz.github.io)

> Which goals are met, what needs to change, and what supports that judgment?

**Blank comparison template.** Record an authorized analysis in `docs/product/GAP-ANALYSIS.md`. Read `AGENTS.md` and `docs/README.md`. The [assessment method](02-CURRENT-STATE.md) explains the input. Use the completed `docs/product/CURRENT-STATE.md` for the selected version and `docs/product/PRODUCT-VISION.md` for approved targets. If no assessment exists, index goals only.

Start with sections 01–02. Use 03–14 as perspectives on the same records. Record each gap once and reference its ID elsewhere. Return evidence questions to the assessment. This assignment authorizes no new tests, app changes, GitHub writes or publication. Leave the dependencies and handoff in sections 15–16.

- [01 Assessment Scope](#01-assessment-scope) · [02 Vision Mapping](#02-vision-mapping) · [03 Functional Gaps](#03-functional-gaps) · [04 Architecture Gaps](#04-architecture-gaps)
- [05 Modularity Gaps](#05-modularity-gaps) · [06 Extensibility Gaps](#06-extensibility-gaps) · [07 Data Infrastructure Gaps](#07-data-infrastructure-gaps) · [08 Customization Gaps](#08-customization-gaps)
- [09 Widget Ecosystem Gaps](#09-widget-ecosystem-gaps) · [10 AI and MCP Gaps](#10-ai-and-mcp-gaps) · [11 User Experience Gaps](#11-user-experience-gaps) · [12 Documentation Gaps](#12-documentation-gaps)
- [13 Agent Readiness Gaps](#13-agent-readiness-gaps) · [14 Technical Debt](#14-technical-debt) · [15 Dependency Mapping](#15-dependency-mapping) · [16 Gap Summary](#16-gap-summary)

## 01 Assessment Scope

| Field | Record |
|---|---|
| Analysis | [GA-YYYYMMDD-NN · UTC · owner · authority] |
| Ideal state | [version · source · decisions] |
| Current state | [CS ID · record link · repository · full SHA] |
| Conditions | [users, environments, providers, variants, limitations] |
| Scope | [included and excluded goals with reasons] |
| Launch references | [audit ID, release match, controls and shareable findings] |
| Unknowns | [missing input · impact · owner · next step] |

Check that the inputs cover the same claim and conditions. Preserve revision boundaries when comparing releases.

## 02 Vision Mapping

Assign a stable `V-nnn` to each observable goal. Retain assigned IDs even if the vision has no numbering. Writing a widget by hand, creating one through an agent and importing it into a browser are separate goals.

| ID and vision reference | User, condition and outcome | Decision | Scope |
|---|---|---|---|
| [V-001 · link] | [who can do what, when] | [approved / open / excluded] | [in or out · reason] |

Compare approved in-scope goals. Split independent paths, providers and environments. Open questions go to the decision list. Respect exclusions such as first-party order execution.

### Classify each condition

| State | Decision rule in order | Record |
|---|---|---|
| `Unverified` | Insufficient, conflicting or mismatched evidence | Missing proof and next step |
| `Misaligned` | An existing behavior conflicts with an approved principle, such as instances changing one another's settings | Contradiction and gap card |
| `Implemented` | All conditions on the intended path are verified | CAP and evidence |
| `Partial` | Both the working portion and the shortfall are demonstrated | Separate them in a gap card |
| `Missing` | Evidence establishes absence within a defined search boundary | Search record and gap card |

If provider A is verified and B inaccessible, mark B unverified separately. A missing menu entry alone cannot establish absence. Recover the search record when no capability matches.

| Target and condition | Current behavior | Assessment, evidence and limits | State and reason | Gap or question |
|---|---|---|---|---|
| [V-001/a] | [CAP · result] | [CS · E · boundary] | [classification] | [link] |

### Gap card

Repeat per independent gap. Share one card only where the cause and closure criteria coincide.

| Field | Record |
|---|---|
| Gap ID | [GAP-001 · short name · primary section · related sections] |
| Ideal State Reference | [V IDs · vision revision · section and expected behavior] |
| Current State Reference | [CS · target SHA · CAP, M and E records · conditions] |
| Gap Description | [state, current behavior and missing or conflicting outcome] |
| Root Cause | [confirmed cause and basis · separate hypotheses and open questions] |
| User Impact | [affected audience · task · result · workaround] |
| Architectural Impact | [affected modules, data, permissions and behavior to preserve] |
| Required Capabilities | [specific capabilities needed to close this gap] |
| Dependencies | [prerequisite, other GAP, decision or external dependency · section 15] |
| Estimated Complexity | [low / medium / high / unknown · reasons and uncertainty] |
| Recommended Approach | [suggestion, assumptions, alternatives and rationale] |
| Acceptance Criteria | [precondition → action → observable outcome · verification and expected proof] |
| Timing and basis | [class · reason · applicable launch control or user decision] |

A local change may be low complexity, integration through documented interfaces medium, and shared execution, data migration or permission changes high. Use unknown when evidence could change the estimate. Complexity alone gives neither time nor priority.

| Primary class | When it applies |
|---|---|
| `Launch Blocker` | A verified condition blocks the current announcement. Cite an audit record or explicit decision. |
| `Pre-Launch Improvement` | Useful for today's release before the announcement, with no automatic blocking effect. |
| `Foundation` | Shared prerequisite for other work. |
| `Evolution` | Approved product progress after the announcement. |
| `Future Exploration` | Open option or research question for the decision list. |

Link secondary effects. Separate fixing a misleading claim today from implementing a future feature. A shareable roadmap and GitHub-only handoff are required by announcement time. Apply `A14-007`, `A14-008` and `docs/audit/foundation/EVALUATION.md` for launch decisions. Refer missing evidence to the audit without treating uncertainty as a confirmed violation.

## 03 Functional Gaps

Compare the full user job, from discovery to usable result.

| Goal and audience | Steps completed | First divergence and impact | Evidence and result |
|---|---|---|---|
| [V · task] | [steps] | [condition] | [CAP · E · GAP or question] |

## 04 Architecture Gaps

Trace the local and live paths in Current State section 06. Identify the responsibility or data boundary that affects the target.

| Goal | Current ownership and path | Needed boundary and reason | Evidence and gap |
|---|---|---|---|
| [V] | [module → consumer] | [contract or isolation] | [E · GAP] |

## 05 Modularity Gaps

Use the ten scenarios in Current State section 07. Label predicted changes separately from actual diffs.

| Scenario | Question | Boundary and result |
|---|---|---|
| M02 · Change | Can a setting stay within the instance and its contract? | [CAP · E · GAP or question] |
| M03 · Remove | What happens to saved layouts, independent panels and shared feeds? | [ref] |
| M08 · Reuse | Can another tool reuse a calculation or view without unrelated dependencies? | [ref] |
| M09 · Link | Does only the chosen information reach the selected instances? | [ref] |

## 06 Extensibility Gaps

Separate source changes from runtime extensions. Find the first additional work beyond the documented path.

| Scenario | Trace | Extra work, evidence and result |
|---|---|---|
| M01 · Widget | Example → definition → menu → independent instance | [CAP · E · GAP] |
| M04 · Venue | Provider → common format → existing panel | [ref] |
| M05 · Data type | Input → processing → views | [ref] |
| M06 · Indicator | Calculation → display → settings → persistence | [ref] |
| M07 · Drawing | Geometry → interaction → controls → storage | [ref] |
| M10 · Core independence | Documented entry → loading → use | [ref] |

## 07 Data Infrastructure Gaps

| Dimension | Question | Feed, evidence and result |
|---|---|---|
| Connector | Are available instruments, data types and unavailable options explicit? | [ref] |
| Normalization | Are symbols, time units and price semantics preserved across providers? | [ref] |
| Open Access | Can users reach underlying records and see access conditions? | [ref] |
| Transparency | Which values are direct and which transformations apply? | [ref] |
| Verifiability | Can users reproduce a value or marker from the same inputs? | [ref] |
| Permissionless Access | Does a public path require an account, connection or signature? | [ref] |

For fills, separate price venue from account source. Check timing, price, direction and grouping independently of open positions or PnL.

## 08 Customization Gaps

Distinguish built-in settings, source development and importing a file.

| Layer | Choices | Current path and limits | Goal, evidence and result |
|---|---|---|---|
| Workspace | Canvas, placement, size, theme, presets | [path] | [ref] |
| Widget | Appearance, settings, instances, links | [path] | [ref] |
| Chart | Indicator, drawing, overlay, data layer | [path] | [ref] |
| Data | Source, calculation, presentation | [path] | [ref] |

User priority runs from creating widgets to extending charts to connecting sources. Document the prerequisites that determine implementation order separately.

## 09 Widget Ecosystem Gaps

Compare a local timer and a data-driven widget.

| Stage | Expected behavior | V, CAP, evidence and result |
|---|---|---|
| Creation | Use documented inputs, outputs and compatibility examples to build a standalone file. | [ref] |
| Import | Choose a file, validate it and explain incompatibility. | [ref] |
| Isolation | Explain access, approve or cancel, revoke, protect unrelated data. | [ref] |
| Library | Import once and create independent instances across workspaces. | [ref] |
| Communication | Route selected information to linked panels and unlink them. | [ref] |
| Portability | Distinguish sharing from personal backup and recovery. | [ref] |

Keep unresolved design questions, such as the scope of permissions, open.

## 10 AI and MCP Gaps

| Stage | Observable target | Evidence and result |
|---|---|---|
| Discovery | Find connection instructions for an agent of choice. | [ref] |
| Capabilities | Explain tools, data, valid combinations and constraints. | [ref] |
| Creation | Describe a request and revise it through conversation without editing code. | [ref] |
| Delivery | Receive a widget or workspace file and choose whether to import. | [ref] |
| Independence | Open a compatible tool without the agent that produced it. | [ref] |

A tool definition proves only that the tool is defined. An optional companion skill becomes a requirement only through a recorded decision.

## 11 User Experience Gaps

| User and task | Expected path | Obstacle | Impact, evidence and result |
|---|---|---|---|
| First visitor | [choose a starting path] | [first divergence] | [ref] |
| Returning user | [recover previous work] | [condition] | [ref] |
| Researcher | [notice and recover a feed gap] | [condition] | [ref] |
| Device change | [transfer personal data] | [condition] | [ref] |

## 12 Documentation Gaps

Check the routes documented in Current State sections 12 and 13.

| Reader | Needed information | Path and current source | Result and acceptance |
|---|---|---|---|
| User | Start a workspace | [ref] | [criterion] |
| Developer | Combine source, transformation and display for a new tool | [ref] | [criterion] |
| Contributor | Setup, standards, checks and contribution path | [ref] | [criterion] |
| Maintainer | Decisions, evidence and continuation point | [ref] | [criterion] |

For example, could someone trace the three parts of a calculation widget without opening a private conversation?

## 13 Agent Readiness Gaps

Given only the repository URL and “Pick up the next roadmap task”, what else is needed?

| Principle | Expected GitHub context | Evidence, missing context and result |
|---|---|---|
| Single Source of Truth | Current record and reason for its authority | [ref] |
| Zero-Context Onboarding | Purpose, current state, architecture, files | [ref] |
| Agent Independence | No dependency on a specific tool, team or private instructions | [ref] |
| Execution Readiness | Task, scope, dependencies, criteria and checks | [ref] |
| Continuous Handoff | Progress, last proof, blocker and resume point | [ref] |
| Living Documentation | Guide, decision and status agree with the latest change | [ref] |

A documented wait for a decision can be a valid handoff if the owner, question and next step are known.

## 14 Technical Debt

Tie debt to present impact or an evidenced obstacle. Distinguish legacy compatibility from an obsolete project reference. Describe data and behavior that must survive a change.

| Decision and basis | Repeated work or risk | Goals and capabilities | Behavior to preserve | Gap and evidence |
|---|---|---|---|---|
| [decision or unknown] | [effect] | [V · CAP · M] | [contract] | [GAP · E] |

## 15 Dependency Mapping

Use **prerequisite → dependent** consistently.

| Prerequisite | Dependent | Relation and basis | Proof of satisfaction |
|---|---|---|---|
| [GAP, decision, external service] | [target] | [required / optional / unresolved] | [observable outcome] |

1. Name the criterion that would fail without the prerequisite. Investigate unproven links.
2. Record shared needs once and link every affected GAP.
3. Flag cycles. Isolate the smallest independent capability or needed decision before ordering work.
4. Keep approved behavior stable while comparing implementation options.

For a standalone widget, investigate the developer contract and whether an SDK is needed, file version compatibility, runtime isolation, permission review and revocation, and reuse through the library and examples. Each question need not become a task.

**Illustrative acceptance.** Import a compatible countdown in the browser without modifying or rebuilding the source. Approving permissions makes it available in the menu. Cancelling preserves the workspace. Verify the two paths separately.

## 16 Gap Summary

**Summary** — [vision revision · CS · SHA · conditions · major user impact · uncertainty].

| Measure | Record |
|---|---|
| Goals | [unique V · approved · open · excluded] |
| Scope | [included · justified exclusions · condition rows] |
| Results | [Implemented · Partial · Missing · Misaligned · Unverified] |
| Gaps | [unique GAPs · shared causes · related targets] |

The five outcome counts must equal the condition count. Avoid counting parents with children. Multiple rows can share a GAP. Do not infer a product completion percentage.

| Question | Type | Missing information | Owner and next step |
|---|---|---|---|
| [V or CAP] | [Unverified] | [record and condition] | [return to assessment] |
| [vision section] | [Future Exploration] | [question and options] | [decision and follow-up] |

### Handoff to roadmap planning

| Gap and target | Timing and basis | Required and preserved behavior | Dependencies and unknowns | Acceptance, verification and first step |
|---|---|---|---|---|
| [GAP · V · CAP · card] | [class or decision] | [user result · exclusions] | [IDs · complexity] | [proof · resume point] |

List pre-launch referrals and public references, foundational work and what it enables, independent evolution tasks, unresolved decisions and the next GitHub entry point.

- [ ] Every approved goal has a state or justified exclusion, tied to release evidence.
- [ ] Partial, Missing and Misaligned rows have deduplicated cards.
- [ ] M01–M10 and all six handoff principles are covered or explicitly excluded.
- [ ] Impact, timing, dependencies, unknowns and testable criteria are explicit.
- [ ] Launch issues, future ideas and open decisions stay separate.
- [ ] Shared records are sanitized and linked, with access limits visible.

**Handoff** — [interim / comparison complete · UTC · open items]. This record sets no implementation order, assignment, publication or launch decision.
