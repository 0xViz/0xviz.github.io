# A02 · Privacy and personal exposure

**0xViz Launch Master Audit · v0.7**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Separate browser storage, outbound data and personal traces in public materials. Start with `src/lib/appBackup.ts`, `src/lib/notesSession.ts`, `src/market/positionWallet.ts`, `docs/USAGE.md` and authorized history. Use isolated profiles, synthetic notes and sanitized summaries. Public visibility alone says nothing about consent to publish. Work by class and omit personal values.

**References** — [W3C Privacy Principles](https://www.w3.org/TR/privacy-principles/) · [MDN Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A02-001 · Data inventory

*REQUIRED* — Trace a sample note, drawing, preference, account choice and layout from creation to removal.

- **Acceptance** — Purpose, storage, scope and recipients are clear for every class.
- **Evidence** — Value-free flow table.

### A02-002 · Outbound data

*REQUIRED* — Compare request classes on first open, panel addition and account selection in an authorized isolated environment. State mock limitations.

- **Acceptance** — Recipients and fields fit the stated purpose. Content promised to remain local stays local.
- **Evidence** — Scenario, recipient type and field names. Retain no raw requests.

### A02-003 · Example and personal accounts

*REQUIRED* — Open two charts in a clean profile. Locate any sample label without inferring ownership, or record the empty state.

1. Select synthetic X only on the first chart. Check the second label and markers stay unchanged.
2. If cloning exists, document expected inheritance, clone the first chart and select Y on the clone. The original keeps X.
3. Clear or reset the original and reload. X markers should disappear and a returning sample must be recognizable.

- **Acceptance** — Label, marker source and stored choice agree throughout. Separate misleading ownership from unintended transfer.
- **Evidence** — Panel alias, expected choice, label, marker source and reload result per step. Mask every address.

### A02-004 · Backup scope

*REQUIRED* — Compare exported field types from two synthetic workspaces with the backup description.

- **Acceptance** — It explains inclusion of sensitive content such as notes and account preferences accurately.
- **Evidence** — Field names without values and user copy.

### A02-005 · Deletion and recovery

*REQUIRED* — Close a panel, remove a sample workspace and undo where supported.

- **Acceptance** — Labels distinguish closing, recoverable removal and permanent deletion according to actual retention.
- **Evidence** — Action, visible state and recoverability.

### A02-006 · Personal traces

*REQUIRED* — Review name, contact and local environment classes in authorized files, commit metadata, history reports and release materials.

- **Acceptance** — Visible classes have an intended purpose or unwanted content has been removed. Document inaccessible history.
- **Evidence** — Range, document type and decision without values. Route access secrets separately to A01-009 by safe ID.

### A02-007 · Images and support examples

*ADVISORY* — Review README media, recordings, sample reports and support templates. Apply mandatory A12-007 redaction to public summary attachments and links.

- **Acceptance** — Examples omit private content and users know what to hide.
- **Evidence** — Media or template reference and data class.

### A02-008 · Storage guidance

*ADVISORY* — Follow backup menu guidance before any risky action. Never clear a profile for this check.

| Scenario | Questions to answer beforehand |
|---|---|
| New browser, profile or device | What stays in the original profile and what transfers automatically? |
| Clearing site data | Which workspaces, notes or settings could disappear? What recovery exists without a backup? |
| Restore | What must be exported first? What transfers? Do records merge or get replaced? |

- **Acceptance** — The menu leads to answers before risk. Assess discovery here, coverage in A02-004, accuracy in A12-004 and general trust messaging in A16-002.
- **Evidence** — Menu path, explanation location and unanswered questions per case. Exclude real data loss.

## Handoff

State accessible coverage for legacy projects, issue history and third-party recipients. Never infer identity.

**Related areas** — [A01 security](A01-SECURITY.md) · [A06 reliability](A06-RELIABILITY.md) · [A11 repository hygiene](A11-REPOSITORY-HYGIENE.md) · [A12 documentation](A12-DOCUMENTATION.md)
