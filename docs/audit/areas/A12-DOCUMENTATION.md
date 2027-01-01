# A12 · Documentation

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Compare README, usage, widget, backend and contribution guides with the target version and menu labels. Record section and comparison source for each row. Reference separately authorized checks for runtime behavior. A12-007 is mandatory for the first announcement.

**References** — [Open Source Guides · getting started](https://opensource.guide/starting-a-project/)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A12-001 · Getting started

*REQUIRED* — Follow the README introduction to the app and first task.

- **Acceptance** — Purpose, prerequisites and entry link are easy to locate.
- **Evidence** — Reading path.

### A12-002 · Setup instructions

*REQUIRED* — Check commands, directories, versions and ports against project configuration.

- **Acceptance** — Order and backend requirements are clear and correct.
- **Evidence** — Text and corresponding source.

### A12-003 · Data explanations

*REQUIRED* — Compare chart, example account, history and direct paths with product claims.

- **Acceptance** — Provider, market, interval, limits and services are accurate. Users can distinguish raw fields from derived values and understand account-free access conditions and missing history.
- **Evidence** — Claim, public source or formula explanation and independent A07-009 comparison.

### A12-004 · Storage explanations

*REQUIRED* — Compare notes, backup, browser clearing and restore guidance.

- **Acceptance** — Storage location and the effects of clearing or overwriting match behavior. Use A02-004 for backup scope and A06-006 for restore. Route discoverability to A02-008.
- **Evidence** — Section and behavior reference.

### A12-005 · Links

*ADVISORY* — Resolve relative paths, heading anchors and image names on target.

- **Acceptance** — References reach the intended location and content.
- **Evidence** — Path, target and status.

### A12-006 · Currency

*ADVISORY* — Match source and deployment first. Compare user guides, screenshots, reachable catalog and menus in both directions.

- For each current example locate name, menu path, data dependency and expected outcome. Check legacy instructions remain usable.
- For each visible widget find purpose and limits. Separate experimental or hidden records through A11-005. Route planned features to vision and roadmap.

- **Acceptance** — Current steps work, supported lists agree and future features are labeled. For theme-only changes describe the effect on instructions.
- **Evidence** — Section, screenshot or step, SHA, visible equivalent and user impact. Registry evidence alone cannot verify a screen.

### A12-007 · Public audit summary

*REQUIRED* — Use the [planned handoff](../foundation/EVALUATION.md#result-stage) in stage 3 and [Public Audit Summary](../templates/RELEASE-READINESS.md#public-audit-summary) in stage 5. Assess candidate content and shareability here. Evaluate public GitHub access separately in A14-007/audit.

1. State target, scope, method and UTC cutoff. Separate local, synthetic and live evidence.
2. Map every verified claim privately to current evidence. Separate missing, pending, inapplicable and excluded items. Derive counts from rows at the same cutoff.
3. Inspect text, images, filenames, links and attachments for real account details, local paths, credentials, private reports, raw evidence and internal links. Describe impact without exposing restricted details.
4. Name an owner and refresh triggers for new targets, relevant fixes, rechecks and scope changes. Keep old dates and versions visible.

- **Acceptance** — Summary accurately states version, date, method, coverage, verified results, limits and unknowns. Avoid misleading assurance or premature decisions. Record sharing review and refresh route.
- **Evidence** — Summary version, date, private claim mapping, redaction result and owner. Reassess affected rows after edits. Content acceptance grants no publication authority.

## Handoff

Separate errors in the wording from errors in behavior. Count a shared problem once.

**Related areas** — [A09 usability and accessibility](A09-UI-UX.md) · [A13 developer experience](A13-DEVELOPER-EXPERIENCE.md) · [A16 public perception](A16-PUBLIC-PERCEPTION.md)
