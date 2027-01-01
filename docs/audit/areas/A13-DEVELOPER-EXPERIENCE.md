# A13 · Developer experience

**0xViz Launch Master Audit · v1.0**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Follow `CONTRIBUTING.md`, `templates/widget/README.md`, widget guidance and lockfiles in an authorized clean environment. Identify hidden help from local tooling. Install scripts and server startup each require task authority. A13-005 is mandatory for the advertised widget development path at launch.

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A13-001 · Clean start

*REQUIRED* — Derive prerequisites solely from target public guidance. Trace tools, files and services through first build and promised use. Validate an isolated copy or matching clean record. Separate prior dependencies, local configuration, artifacts, personal paths, private credentials and running services. Preserve the user environment. Match A13-002, A13-003 and applicable A13-004 evidence in sequence. Identify the first missing instruction.

- **Acceptance** — Evidence shows independent progress with documented prerequisites. Instructions or prepared environments alone are insufficient. Report missing proof without unauthorized installs or startup.
- **Evidence** — Target, initial inventory, tool versions, documented and actual needs, evidence IDs and first blocker. Omit personal paths and values.

### A13-002 · Installation

*REQUIRED* — Where authorized, observe `npm ci` and patch application on the documented Node version.

- **Acceptance** — Dependencies and required patches install without lockfile changes.
- **Evidence** — Version and outcome.

### A13-003 · First build

*REQUIRED* — Review a clean target `npm run build` record or run when authorized.

- **Acceptance** — Expected output needs no personal configuration.
- **Evidence** — Command and output summary.

### A13-004 · Standalone frontend

*REQUIRED* — Match promised backend-independent first use to browser evidence.

- **Acceptance** — External network conditions are clear. No additional service installation is required.
- **Evidence** — Mode and result.

### A13-005 · First widget

*REQUIRED* — Start at the repository README. Trace example, registration, body and menu using only material available to a newcomer. Create no application files.

- **Acceptance** — Inputs, outputs, reusable parts and edit locations can be identified. Supported status is clear for both source registration and loading a file in the running browser.
- **Evidence** — Reading order, example, first unexplained step and A04-007 technical counterpart. Assess documentation sufficiency here.

### A13-006 · Optional backend

*ADVISORY* — Cross-check Python version, dependencies, data directory and relay settings.

- **Acceptance** — Task-specific requirements are separate from basic frontend setup.
- **Evidence** — Prerequisite and dependency map.

## Handoff

Report reading a guide separately from completing a clean installation.

**Related areas** — [A03 code quality](A03-CODE-QUALITY.md) · [A04 architecture](A04-ARCHITECTURE.md) · [A12 documentation](A12-DOCUMENTATION.md)
