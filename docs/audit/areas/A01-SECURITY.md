# A01 · Security

**0xViz Launch Master Audit · v0.6**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Review existing safeguards for the browser app, shipped files and release process. Start with `SECURITY.md`, `package-lock.json`, `backend/requirements.txt`, `.github/workflows/`, approved reports, maintenance records and ordinary use. Stay within defensive review. Never test production security or use live credentials. A missing report alone proves no defect. A01-009 is mandatory for the first announcement.

**References** — [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) · [NIST SSDF 1.1](https://csrc.nist.gov/pubs/sp/800/218/final) · [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A01-001 · Account-free use

*REQUIRED* — Start with a temporary profile without cookies, saved credentials or a wallet extension. Separate each provider and path.

1. Open the workspace, add a panel, select source and interval without entering an address. Link a default example to A02-003. Public data should require no account, login, personal API key or wallet connection.
2. In isolation, show markers with a synthetic public address, stop watching and return to charting. Expect no signature, private key, password or trading authority.

- **Acceptance** — Both paths work with the stated inputs. Distinguish optional fields from required steps. Leave unobservable steps open during outages and link A06.
- **Evidence** — Initial state, provider, data mode, field names, requirements and screens reached. Omit addresses and credentials.

### A01-002 · Shipped configuration

*REQUIRED* — Compare documented client settings, build inputs and value classes approved for sharing by the owner.

- **Acceptance** — Every browser-visible configuration class is designated public. Private settings stay separate.
- **Evidence** — Classes, purposes and environments without values. Link input and output coverage to A01-009.

### A01-003 · Dependency maintenance

*REQUIRED* — Match the lockfile to an approved report for that revision. Separate browser, development and optional Python layers.

- **Acceptance** — Current reports cover every included layer. Resolution of blocking alerts is verified.
- **Evidence** — Report ID, version, exceptions and rationale.

### A01-004 · Notes preview policy

*REQUIRED* — Review permitted Markdown, dependency assumptions and existing safe-rendering tests. Consider ordinary text, a link and a code block.

- **Acceptance** — Allowed content is documented with evidence of safe rendering for each type.
- **Evidence** — Policy or project decision, tests and sanitized view.

### A01-005 · Backup import

*REQUIRED* — Review existing restore tests and choices offered for an unsupported sample format in an isolated profile.

- **Acceptance** — Invalid files are rejected. Users know what will change before confirming any overwrite.
- **Evidence** — Synthetic file type, decision steps and evidence of preservation.

### A01-006 · Workflow permissions

*REQUIRED* — Compare current PR checks and Pages deployment by task, permission and output.

- **Acceptance** — Each write permission has a defined purpose. Contribution checks carry no implicit publishing authority.
- **Evidence** — Job, trigger, permission and rationale.

### A01-007 · External component updates

*ADVISORY* — Trace version selection and ownership for Actions, installation scripts and patches.

- **Acceptance** — Origin, approved version policy and post-change checks are clear.
- **Evidence** — Component class, version reference and maintenance record.

### A01-008 · Private reporting

*REQUIRED* — Follow contribution and security guidance without submitting a form.

- **Acceptance** — A reader can reach the responsible party privately without opening a public issue.
- **Evidence** — Instruction section and destination type.

### A01-009 · Secret exposure and response

*REQUIRED* — Verify the scope of authorized reports for API keys, tokens and private configuration. Never copy values, try them or connect to real accounts.

| Surface | Required coverage record |
|---|---|
| Current source | Full SHA, tracked files, samples and shipped content. Compare public settings with A01-002. |
| Git history | A11-002 range, accessible branches and tags, shallow or missing history. |
| Browser delivery | Candidate artifacts, available source maps and downloads. Distinguish built and published content. |
| CI/CD and release | Access level, period and review record for logs, retained artifacts and attachments. |

On an alert, stop the affected observation. Record only a safe ID, information class, surface and restricted reference. Follow `SECURITY.md` and the authorized private route. Sending messages, revocation, changes and history rewrites require separate authority.

- **Acceptance** — Reports match each applicable target and alert dispositions have reasons. For confirmed exposure, require sanitized evidence of authorized revocation or rotation, removal of release risk and rechecks of affected surfaces. File deletion alone is insufficient.
- **Evidence** — Surface, revision or period, date, limits, disposition and safe response and recheck references. Never publish raw logs, values, screenshots or private URLs.

## Handoff

Confirmed exposure without verified resolution is `FAIL`. Missing coverage or unclassified alerts remain `UNVERIFIED`. Lost access never erases a known failure. Use justified `N/A` only for a child row where the artifact type demonstrably never existed. Keep private report details out of the normal package. Use safe references.

**Related areas** — [A02 privacy and personal exposure](A02-PRIVACY-AND-PERSONAL-EXPOSURE.md) · [A10 legal and licensing](A10-LEGAL-AND-LICENSING.md) · [A14 open source readiness](A14-OPEN-SOURCE-READINESS.md) · [A15 release and maintenance](A15-RELEASE-AND-MAINTENANCE.md)
