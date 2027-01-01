# A10 · Legal and licensing

**0xViz Launch Master Audit · v0.1**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Organize evidence for shipped code, media and data using `LICENSE`, `docs/licenses/`, `patches/`, dependency records and distributed materials. Record source, exact version, use, governing text, condition and compliance evidence per item. Leave interpretation to a legal specialist. A title or repository owner alone cannot establish rights.

**References** — [Open Source Guides · licensing](https://opensource.guide/legal/) · [SPDX license list](https://spdx.org/licenses/) · [Lightweight Charts license](https://github.com/tradingview/lightweight-charts#license)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A10-001 · Project license

*REQUIRED* — Compare the license file, README and contribution terms.

- **Acceptance** — The published version has clear, consistent terms.
- **Evidence** — File, version and ambiguity.

### A10-002 · Dependencies

*REQUIRED* — Separate browser bundle, development tooling and backend inventories. Review version-specific texts.

- **Acceptance** — Trace every shipped item to its license, notice obligations and fulfillment.
- **Evidence** — Component license table.

### A10-003 · Chart attribution

*REQUIRED* — Compare LICENSE, NOTICE and attribution guidance for the installed Lightweight Charts version with actual presentation.

- **Acceptance** — Evidence covers applicable notices and links for that release.
- **Evidence** — Version, basis and visible location.

### A10-004 · Adapted work

*REQUIRED* — Trace origin and edits for Rolling VWAP, third-party patches and imported code.

- **Acceptance** — Origin and reuse basis are known. Flag uncertainties.
- **Evidence** — Source, version and change type.

### A10-005 · Market data

*REQUIRED* — Consider browser access, storage and redistribution separately per provider.

- **Acceptance** — Applicable terms or explicit rights-holder authorization cover the chosen use.
- **Evidence** — Dated terms, clause and use.

### A10-006 · Visual assets

*ADVISORY* — Trace logos, fonts, previews and sample content.

- **Acceptance** — Sharing and attribution requirements are documented.
- **Evidence** — Asset and source list.

## Handoff

Missing terms establish neither permission nor breach. Carry unresolved required questions into the decision.

**Related areas** — [A02 privacy and personal exposure](A02-PRIVACY-AND-PERSONAL-EXPOSURE.md) · [A11 repository hygiene](A11-REPOSITORY-HYGIENE.md) · [A14 open source readiness](A14-OPEN-SOURCE-READINESS.md)
