# A09 · Usability and accessibility

**0xViz Launch Master Audit · v0.6**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Use a clean profile, keyboard, accessibility tree, contrast meter and authorized screen reader. Compare `docs/USAGE.md` and `src/ChartTextSummary.tsx`. Project examples use 375, 600 and 900 CSS pixels. Scope browsers and WCAG target explicitly. This sample alone cannot establish full conformance.

**References** — [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A09-001 · First task

*REQUIRED* — Record the initial screen. Rely on interface cues alone before consulting source, shortcuts or guides.

1. Find Add Widget and select Notes. Expect one more open panel, identifiable and reachable.
2. Write a distinct synthetic note, verify its workspace, wait for save, reload and locate it.
3. Close it, check neighbors and identify any undo or reopen path. Undo should recover the record. A newly added panel follows the documented sharing rules.

- **Acceptance** — Users can discover offered actions, see results and understand the effect of closure. Distinguish adding a new panel from undo. Require undo only if promised.
- **Evidence** — Initial view, labels, counts and note state after each step, first point requiring help.

### A09-002 · Narrow screens

*REQUIRED* — Reach header controls with many workspaces at all three widths. For supported mobile targets in A08-008 check touch menus, scrolling and return to the active panel after rotation separately.

- **Acceptance** — Menus are reachable and overflow never blocks the task.
- **Evidence** — Browser target, dimensions, orientation, input, device or simulation and recording.

### A09-003 · Keyboard

*REQUIRED* — Fix the viewport, choose a panel with spare room and record geometry. Use visible keyboard focus alone to reach arrangement controls. Move and resize, observe the draft, cancel and reload to verify the original. Repeat and confirm, then verify the new geometry after exit and same-width reload. Record focus on each exit and after closing the panel by keyboard.

- **Acceptance** — Assess movement, resize, cancellation, save and focus return separately. Expect a reachable neighbor or defined fallback. Flag hidden focus, traps and pointer-only steps.
- **Evidence** — Key and focus sequence, width and geometry at start, draft, exit and reload.

### A09-004 · Dialogs

*REQUIRED* — Open settings and use Tab, Shift+Tab and Esc.

- **Acceptance** — Focus remains inside an open modal and returns appropriately on close.
- **Evidence** — Focus transitions.

### A09-005 · Visual alternatives

*REQUIRED* — Review price, interruption and color-coded state through accessible names and a screen reader.

- **Acceptance** — Key meaning survives without color or drawing alone.
- **Evidence** — Spoken text and visual state.

### A09-006 · Themes and motion

*ADVISORY* — Measure selected text in dark and light themes. Observe countdown with reduced motion.

- **Acceptance** — Chosen contrast criteria and motion preference are respected.
- **Evidence** — Ratio, theme, state and observation.

## Handoff

Separate real devices from emulation and screen-reader observations from tree inspection.

**Related areas** — [A06 reliability](A06-RELIABILITY.md) · [A12 documentation](A12-DOCUMENTATION.md) · [A16 public perception](A16-PUBLIC-PERCEPTION.md)
