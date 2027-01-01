# From evidence to an announcement recommendation

**0xViz Launch Master Audit · Foundation 3/3 · v1.0**

[Project context](PROJECT-CONTEXT.md) · [Agent rules](AGENT-RULES.md)

The user-approved first announcement conditions are binding. Other thresholds here are proposed defaults. Record selected thresholds and user decisions during scoping. All examples are hypothetical.

| Question | Record |
|---|---|
| What did we expect? | Scope, check ID, classification and criterion |
| What did we observe? | Target-specific evidence and result |
| What is the impact? | Verified finding and severity |
| Should we announce this version? | Remaining risks, missing information and reasoned recommendation |

## 1. Define the check before observing results

**First announcement scope** — Tie checks to current behavior, a promise for this version or an applicable obligation. Keep the absence of future-only capabilities out of findings and failed results. Record them separately as roadmap candidates.

**Approved GitHub conditions** — [A14-007 and A14-008](../areas/A14-OPEN-SOURCE-READINESS.md) and every child row are `REQUIRED` for the first X announcement. GitHub must already contain the roadmap and enough context to hand over development independently. The planned new features follow announcement.

### Approved additional controls

Keep these classifications at launch. Include conditional controls and justify applicability with the target’s actual functions and promises.

| Check | Class | Scope |
|---|---|---|
| [A01-009](../areas/A01-SECURITY.md) | `REQUIRED` | Exposure review across source, Git history, distribution and CI/CD artifacts, plus evidence of remediation where relevant. |
| [A04-009](../areas/A04-ARCHITECTURE.md) | `ADVISORY` | Advanced modularity and reuse. Apply `REQUIRED` to supported extension paths under A04-007 and A13-005. |
| [A06-009](../areas/A06-RELIABILITY.md) | `REQUIRED` | Account switches, late responses and panel isolation for supported account providers. |
| [A06-010](../areas/A06-RELIABILITY.md) | `REQUIRED` | Browser sessions, wake, reconnect and storage recovery under the support matrix. |
| [A07-009](../areas/A07-DATA-INTEGRITY.md) | `REQUIRED` | Source, transformation, independent verification and promised access for announced streams. |
| [A07-010](../areas/A07-DATA-INTEGRITY.md) | `REQUIRED` | Trade and marker accuracy by supported provider. |
| [A08-008](../areas/A08-TESTING.md) | `REQUIRED` | Core journeys across supported browser versions and devices. |
| [A12-007](../areas/A12-DOCUMENTATION.md) | `REQUIRED` | Accuracy, sanitization and maintenance of the shareable summary. A14-007/audit covers publication. |

Only a conditional row for a demonstrably absent and unpromised capability can use justified `N/A` on that basis. Missing access, time or device yields `UNVERIFIED`. Unclear support is a scope gap. Evaluate any advertised current function against its claim. Never demote an obstructed requirement to `OUT` or `ADVISORY`.

### Criteria and sources

For revision-dependent inputs consult the [38-control parameter table](#parameters). Separate missing decisions from missing proof.

Verify claims framed as current. Treat inaccurate statements as remediation work. Moving a current risk or requirement into the roadmap cannot remove its decision impact. When resolution requires new functionality, report the blocker and the scope choice left to the user.

Assign one question per row. Saving a note, saving it in the correct workspace and restoring it on reload require separate measurements.

### Shared observations

Record one result for the same target, condition and criterion. Reference its primary row from other areas. Keep mandatory behavior on a required row. One evidence record can support different outcomes for independent questions.

| Topic | Required behavior | Supplementary review |
|---|---|---|
| Shared stream | A04-002 `feed` for remaining consumer, A05-006 for resources per key and final shutdown | A04-005 for connection ownership |
| Storage and portability | A02-004 for backup contents, A12-004 for accuracy, A16-002 for expectations at decision time | A02-008 for finding guidance from the menu before a browser or device change |
| Optional services | A13-004 for completing the promised first task without installing extra services | A04-008 for service dependency mapping |
| Contribution forms | A14-007/community for accessible, usable issue and PR templates | A14-004 for bug reporting guidance, including the blank issue path |

If different questions fail from one cause with a shared remedy, link both results to one finding. Exclude reference-only rows from totals.

### Check record

| Field | Rule |
|---|---|
| ID | Use a stable ID such as `A06-001`. Separate conditions as `A06-001/direct` and `A06-001/relay`. Never reuse an ID for another question. |
| Scope | Record target revision, surface, path, browser or environment and applicability. Give exclusions and reasons in `SCOPE.md`. |
| Basis | Identify product promise, standard, approved scope decision or relevant versioned source. Keep proposals distinct from binding rules. |
| Criterion | Specify input, method, expected observation, evidence type and success limit. Include unit, test conditions and source for numbers. |
| Decision impact | Classify before seeing results. `REQUIRED` needs verification for launch. `ADVISORY` provides supplementary assessment. |

**Classification** — Core promises, user data protection, risk of misleading market information and established distribution conditions are candidates for `REQUIRED`. Optional improvements are usually `ADVISORY`. Justify each choice. Resolve conflicts at scope level. Never relax criteria to improve observed outcomes.

## 2. When is evidence sufficient?

Another reader must understand what occurred, on which version and why the observation supports the claim. Give each record an evidence ID unique within its run, such as `E-001`, check row, target, UTC, method, expected and actual outcomes, file or source reference and limitations.

| Claim | Appropriate evidence | Insufficient alone |
|---|---|---|
| A statement exists | Full SHA, file, section or line and short quote or summary | An old review note |
| Two tabs save notes in the correct workspaces | Synthetic baseline, step order, readback and both outcomes | A workspace parameter in source |
| A calculation is accurate | Fixed inputs, independent expectation, unit, tolerance and actual result | Calling the same function twice |
| A screen is accessible | Keyboard, visual or assistive technology observation suited to the interaction | One screenshot generalized to all accessibility |
| Cost meets a limit | Comparable scenario, data size, tool, environment, repeats and criterion | “It felt fast” |
| A distribution condition is met | Version, applicable primary text, actual distribution method and proof | Another project’s practice or unsupported legal interpretation |

Label historical evidence. Keep observation times for mutable settings and external conditions. Qualify stale claims. Remove private material before any sharing. Leave a result unverified if sufficient evidence cannot be retained safely.

### Evidence for a new candidate

| Situation | Required record for the candidate |
|---|---|
| Target, environment, scope, criterion and currency preserved | Cite the original evidence ID and date. Identify conditions that still hold. |
| Target changed, claim limited to static content | Identify both targets, compare for exact content equality and show unchanged context. Link new equivalence evidence to the original. Carry forward only the narrow claim. |
| Target changed, claim concerns runtime, publication or external conditions | Require fresh candidate-specific evidence. Earlier runs, screenshots and identical filenames alone are insufficient. |
| Relevant condition changed, unclear or contradictory | Recheck affected rows. Use `PENDING` while ongoing and `UNVERIFIED` if proof is unavailable. Preserve known violations. |

For example, comparing two revisions may prove identical README paragraphs. Check separately whether a link opens today and the described action works on the candidate.

Verify fixes with the original scenario and relevant regressions. Require current evidence for changed behavior and applicable PR checks.

## 3. Check results

Assign one status per scoped row.

| Result | When to use | Minimum record |
|---|---|---|
| `N/A` | A predefined applicability condition is demonstrably absent. | Reason and basis |
| `PENDING` | Work has yet to begin or is ongoing. | Next step |
| `UNVERIFIED` | Evidence unavailable, access blocked or results unresolved. | Barrier, open claim and resolution path |
| `FAIL` | Direct evidence shows a criterion was missed. | Expected, actual, evidence and finding ID |
| `PARTIAL` | A predefined partial acceptance level is demonstrated. | Satisfied and missing conditions, evidence and finding ID |
| `PASS` | Sufficient evidence supports every condition in this row. | Evidence ID and observed outcome |

- Use `UNVERIFIED` for an applicable test without access. Keep it in scope.
- Require predefined partial criteria for `PARTIAL`. If two of three environments were verified, retain three rows and judge the third independently.
- Preserve demonstrated violations and track independent unknowns separately.
- Assess severity independently of the evidence status.

### Result stage

List all A12-007 variants and A14-007/audit in stage 2. They receive their first evaluation in stage 5. At stage 3 close, keep them `PENDING` and hand them over in `RUN-INDEX.md`. This exception postpones no other rows. Both requirements remain mandatory.

In stage 5, prepare the summary from a dated snapshot, then assess the text under A12-007 and its published version under A14-007/audit. Preserve initial rows and record candidate results in `RE-AUDIT.md`. Require `PASS` on all applicable mandatory rows before `READY` or `READY-WITH-NOTES`. Any ongoing review limits the report to interim status.

## 4. Finding, severity and follow-up

Link each `FAIL` or `PARTIAL` to at least one finding such as `F-001`. Share cards across controls with a common cause and remedy. Record claim, source, affected user, trigger, impact, workaround, recommendation and retest method. Keep unproven possibilities as questions.

| Severity | Criterion | Illustration |
|---|---|---|
| `Critical` | Confirmed severe, hard-to-reverse harm or widespread impact requiring urgent intervention | Irrecoverable workspace loss in ordinary use |
| `High` | A core task cannot be performed reliably or the result seriously misleads | A long-disconnected feed still appears live |
| `Medium` | A limited flow breaks with a viable workaround | One editing method fails while an equivalent one works |
| `Low` | Minor, readily resolved friction | An inconsistent label that allows use |

Justify **impact, affected population, triggering conditions and reversibility** in one sentence. Assess evidence quality and change acceptance separately from severity.

**Finding status** — Keep one authoritative `F` card with status and history in `AUDIT-FINDINGS.md`. Link actions from `REMEDIATION-LOG.md` and candidate results and basis from `RE-AUDIT.md` to it. Reports are dated snapshots.

- `OPEN` — Confirmed issue without a verified fix.
- `PENDING_RETEST` — Change reported, awaiting target and retest.
- `VERIFIED_FIXED` — Original case and relevant regressions passed on the new target with linked evidence.
- `REOPENED` — The issue persisted or returned during recheck.
- `ACCEPTED_RISK` — The authorized user accepted the risk with reason, scope and reconsideration condition. The technical result stands.

Report residual impact for every state except `VERIFIED_FIXED`. A proposal alone proves no implementation. Preserve the original record and identify the target for each new observation.

**Risk acceptance** — Require the user’s explicit decision. Match `RISK_ACCEPTED` in the action log to `ACCEPTED_RISK` on the finding card by the same finding and decision IDs. Record decision maker, UTC, target, reason and validity condition. `DEFERRED` alone conveys no acceptance. Revisit validity after time or scope changes. Keep the technical result and decision order intact.

## 5. Produce the announcement recommendation

For the first X announcement require current, separate `PASS` evidence for all eight A14-007 topics and six A14-008 principles. Neither admits `N/A`. Also require `PASS` for each applicable mandatory row in [approved additional controls](#approved-additional-controls). Missing rows, unsupported exceptions, undecided support or optional treatment of a requirement invalidate the list. Record demonstrated breaches as `FAIL` and missing proof separately as `UNVERIFIED`.

Determine the effective results using [candidate evidence rules](#evidence-for-a-new-candidate). Keep relevant proven issues from earlier candidates open until resolution is verified. The **first matching row** determines the recommendation. Report lower-priority gaps too.

| Order | Recommendation | Condition |
|---|---|---|
| 1 | `HOLD` | Any `Critical` or `High` finding without verified resolution, or any current `REQUIRED` result of `FAIL` or `PARTIAL`. |
| 2 | `INCOMPLETE` | Target or scope unclear, missing area decision, invalid mandatory checklist, incomplete classification, any current `PENDING` row or any `REQUIRED` row at `UNVERIFIED`. |
| 3 | `READY-WITH-NOTES` | Applicable requirements passed. Remaining low or medium findings, accepted risk, unverified advisory checks or documented announcement-relevant limitations need disclosure. |
| 4 | `READY` | Applicable checks passed, exceptions have reasons and no scoped risk or uncertainty requiring disclosure remains. |

### Interim report

Record report type independently of recommendation. Even one current `PENDING` makes the report **interim**. Check `HOLD` first, otherwise use `INCOMPLETE` while work remains pending, including advisory work alone. Never count historical rows from earlier stages again.

| Example | Report type and recommendation |
|---|---|
| One required check failed. Long session review continues. | Interim · `HOLD` |
| All required checks passed. Only advisory A05-007 continues. | Interim · `INCOMPLETE`. State remaining time, owner and next step. |
| Permitted time for A05-007 ran out. Review ended at justified `UNVERIFIED`. All requirements passed with no other blocker. | Final · `READY-WITH-NOTES`. Explain unmeasured duration and limits. |

Never reclassify ongoing work just to finish a report. When a barrier ends a review, identify missing proof and why. Restart the decision table when the last pending row resolves. Unjustified `N/A` is incomplete. An entirely inapplicable scope cannot establish readiness. Accepting risk cannot automatically lift `HOLD`.

Include target, supporting evidence, open findings, exclusions, uncertainties and concrete actions that would change the recommendation. Break counts down by status. A high pass rate cannot offset a critical issue. **Only the user decides whether to announce.**

## 6. Three outcomes for one question

**Hypothetical case** — A direct-feed panel must update its status after disconnection within an agreed time.

1. Only relay was exercised. Direct testing lacks permission. The direct row stays `UNVERIFIED` and the recommendation is `INCOMPLETE` absent another blocker.
2. In a controlled direct test, the panel still shows live after the deadline. The row is `FAIL` and the recommendation is `HOLD`.
3. A reported change moves the finding to `PENDING_RETEST`. After the original scenario and related regressions pass on the new target, record `VERIFIED_FIXED`. Reassess the entire candidate from the first decision rule.

These examples illustrate the method. They contain no actual 0xViz results.

## Parameters

These tables specify inputs for 38 controls. Find **the applicable source at the target version** before using a row. File paths are starting points. Verify existence, content and applicability.

1. **Reuse decisions.** Match approved scope, intended claim, project standards for this version and any applicable provider terms. Implementation and measurements show actual behavior. Source expectations separately.
2. **Separate open issues.** Seek missing reports, revisions and terms as evidence. Ask the user only for unresolved scope, support, budget or sharing choices. Record shared decisions once and link affected rows.
3. **Record before measurement.** Give condition, value, unit, basis and decision state an ID in [SCOPE](../templates/SCOPE.md). Reference that ID in the relevant [MASTER-CHECKLIST](../templates/MASTER-CHECKLIST.md) prerequisite. Separate environments needing different values.
4. **Keep inputs distinct from results.** Pending preparation remains `PENDING`. Unresolved missing evidence or basis at review end is `UNVERIFIED`. Require demonstrated inapplicability for `N/A`. Preserve proven violations and decision order in section 5.

For A06-001, measure time from last valid event to warning. If the target delay is unknown, record the observation and request only that missing threshold. Provider event frequency alone cannot determine the UI warning deadline.

### Security, privacy and architecture

| Check | Define in advance | First sources | If missing |
|---|---|---|---|
| `A01-002` | Public client configuration and private classes | Configuration guide, build input names and owner visibility decisions | Ask only for purpose and sharing decision by unclassified type. Never request actual values. |
| `A01-003` | Layer, dependency version, report date and release alert policy | `package-lock.json`, `backend/requirements.txt`, matching maintenance report and `SECURITY.md` | Locate matching report coverage and date. Ask for missing currency or priority policy. |
| `A01-004` | Allowed Notes Markdown elements and rendering | Usage, content policy, package version and text, link and code block tests | Clarify unresolved formats with the user. Leave safe rendering unverified without evidence. |
| `A01-007` | External version selection, update owner and review trigger | `.github/workflows/`, install records, `patches/` and maintenance policy | Trace versions in records. Seek user decision on missing policy or ownership. |
| `A02-002` | Recipient, class and purpose by action | Privacy statement, documented paths, A04-004 and permitted sanitized request data | Verify recipient. Clarify purpose of undeclared transfers with the user. Record contradictions separately. |
| `A02-006` | Personal information classes intended for source, history and release | Scope authority, publication decision and authorized inventories | Keep unknown classes private. Ask by class and purpose. Omit personal values. |
| `A03-008` | Imports, naming authority, theme tokens and settings | `AGENTS.md`, `docs/WIDGET-STANDARD.md`, theme guide and local rules | Locate directory rules first. Refer conflicting preferences to the maintainer. |
| `A04-001` | Widget identity, label, minimum and opening size, settings owner | `docs/WIDGET-STANDARD.md`, `docs/WIDGET-GUIDE.md`, `src/widgets/registry/definitions.tsx` | Resolve defaults from the standard. Clarify any exceptional opening promise. |
| `A04-004` | Providers, direct access, relay and exceptions by panel and mode | `AGENTS.md`, mode descriptions, client and feed records | Investigate routes individually. Ask about support for unresolved modes. |
| `A04-006` | Required settings, interaction, persistence and removal by type | Capability matrix and known gaps in `docs/CHART-OBJECT-STANDARD.md` | Refer missing rows to the standard owner. A documented gap conveys no exception. |
| `A04-008` | Tasks independent of local backend and service-dependent content | README, `backend/README.md`, deployment notes and A04-004 | Separate network access from installation. Resolve standalone promise once with A13-004. |
| `A04-009` | Local and live samples, affected modules and reuse boundary | Widget and chart standards, [Current State section 07](../../product/templates/02-CURRENT-STATE.md#07-modularity-and-extensibility) and [Gap Analysis](../../product/templates/03-GAP-ANALYSIS.md) | Identify missing evidence. Route future goals to the evolution plan. Clarify only unresolved current support. |

### Performance, recovery and data

Match device, viewport, warm-up, sample count and data mode to each budget. Distinguish acceptance limits from historic measurements in `docs/CHART-PERFORMANCE-AUDIT.md`, performance rules in `docs/CHART-OBJECT-STANDARD.md`, `perf/README.md` and `e2e/chart-perf.spec.ts`. Example repetition counts alone establish no threshold.

| Check | Define in advance | First sources | If missing |
|---|---|---|---|
| `A05-001` | Cold and warm trigger, first UI, usable panel and first price times in ms | Startup scenario and target acceptance budget | Ask for missing stage and device targets. Separate external price latency from UI time. |
| `A05-002` | Start, finish, median, slowest time in ms and bounded statistic over ten moves and resizes | Chart scenario, measurement guide and interaction budget | Keep statistics distinct. Ask for missing metric or budget. |
| `A05-003` | Fixed visible candles, two history sizes, active indicator, work per paint and time budget if any | Chart cost rules and per-object review | Assess visible-window rules independently. Request additional numerical targets if necessary. |
| `A05-005` | Equal open and close counts across three series, wait, memory metric and permitted deviation in MiB or % | Measurement method, browser, closure rules and budget | Request missing tolerance. Assess listener and subscription cleanup independently. |
| `A05-006` | Requests, connections and consumers for one and three same-key panels and final shutdown condition | Feed contract, `src/widgets/stream/`, direct client and sharing tests | Verify stream and request keys. Avoid assuming one connection for every provider. Clarify missing sharing goals. |
| `A05-007` | Duration, events per second, sampling interval and permitted resource or latency drift | Long-session scenario, budget and authorized time | Clarify missing usage goal. Record actual time and leave longer claims open when time runs out. |
| `A06-001` | Last valid event or signal, stale interval in seconds per feed and visible warning | Provider event definition, feed contract, status display and freshness target | Distinguish quiet markets from disconnection. Ask for missing warning threshold. |
| `A06-010` | Background, sleep, disconnection and session durations, return trigger and recovery deadline in seconds | A08-008 matrix, lifecycle scenarios and A05-007 and A06-001 decisions | Reuse shared decisions. Clarify device-specific duration. Report missing device evidence. |
| `A07-009` | Series, provider field, UTC conversion, sampling, unit, window, rounding and absolute or relative tolerance | Versioned provider definition, 0xViz calculation rule and independent example | Consult provider text for uncertainties. Ask for product precision. Never derive tolerance from outcomes. |
| `A07-010` | Trade identity, direction, grouping key and interval, candle mapping, price and amount precision by provider | Hyperliquid and Lighter definitions, target grouping contract and synthetic examples | Research provider fields in provider sources. Ask for unresolved 0xViz display grouping choices. |

### Test coverage and accessibility

| Check | Define in advance | First sources | If missing |
|---|---|---|---|
| `A08-003` | Backend scope, selected service contracts, environment version and required tests | `backend/README.md`, `backend/tests/` and target verification records | Only ask for undecided support. Keep supported services with missing tests in scope. |
| `A08-008` | Browser, version, OS, device, hardware or simulation and core tasks | Announcement, support policy and [SCOPE matrix](../templates/SCOPE.md) | Chrome, Firefox, Safari and Edge are candidates. Present unresolved desktop and mobile rows together. |
| `A09-002` | Breakpoints, CSS width, workspace count, orientation, touch or keyboard | A08-008, layout rules, `e2e/workspace-switcher.spec.ts` and screen records | Keep 375, 600 and 900 as examples. Resolve support through A08-008. Sample counts set no product limit. |
| `A09-006` | WCAG version, level, criterion, text size, contrast, theme samples and reduced motion | Accessibility target, theme guide and A09 W3C reference | Ask for missing target and scope. Verify the source criterion. Avoid broad conformance claims from samples. |

### Licensing and third-party terms

Separate the owner’s intended use from rights-holder terms. Seek dated primary text for the relevant version. Refer unresolved interpretation to a specialist.

| Check | Define in advance | First sources | If missing |
|---|---|---|---|
| `A10-001` | Project license, version and files covered | Target `LICENSE`, README, contribution terms and decision record | Refer missing selection to the user. Verify the published file separately. |
| `A10-002` | Exact distributed versions, usage, licenses and notices | Locks, actual artifacts, bundled texts and `docs/licenses/` | Seek missing texts at source. Ask only about unclear distribution plans. |
| `A10-003` | Lightweight Charts version, notice, link and attribution location | Installed LICENSE, NOTICE, official attribution guidance and target UI evidence | Leave open until version-specific basis and presentation are available. Avoid borrowing other versions’ terms. |
| `A10-004` | Origin, edits and reuse basis for Rolling VWAP, imports and patches | Upstream, exact revision, patch history and written permission if any | Request available provenance or permission records. Refer unresolved rights to a specialist by item. |
| `A10-005` | Direct reading, retention, redistribution and commercial use per provider | Dated product terms, special permission if applicable and A04-004 route | Clarify intended use. Accessibility alone grants no redistribution rights. Seek rights-holder evidence where text is missing. |
| `A10-006` | Origins, publication locations and notices for logos, fonts, screenshots and samples | Asset license, design record and announcement inventory | Ask for unknown origins or usage decisions. Verify rights separately. |

### Repository, documentation and publication

| Check | Define in advance | First sources | If missing |
|---|---|---|---|
| `A11-001` | Inclusion decisions for source, samples, personal remnants and artifacts | Inventory, `.gitignore`, build and Pages definitions | Clarify public intent with the user. Verify actual inclusion through artifact records. |
| `A11-006` | Per-file or package size, compressed or raw, unit and exceptions | Size budget, release output and approved exceptions | Request a missing limit. Record size and purpose meanwhile. |
| `A12-003` | Published claims for source, sample account, history, access and services | README, `docs/USAGE.md`, A07-009 sources and provider guidance | Verify provider limits at source. Resolve each ambiguous product claim once. |
| `A13-004` | First task without extra services and required external access | Setup guide, A04-008 service map and same-target browser record | Resolve unclear first task with A04-008. Require clean-environment proof. |
| `A14-003` | Contribution terms, applicable license and additional acceptance steps | `CONTRIBUTING.md`, `LICENSE`, A10-001 and contribution forms | Refer missing preferences to the user and unresolved legal effects to a specialist. |
| `A15-003` | Target SHA, Pages deployment ID, expected HTML, JS, CSS and other assets | A15-001 chain, `.github/workflows/pages.yml`, output and permitted post-release record | Clarify only an ambiguous target. Record missing matching output or observation. Never trigger deployment. |
