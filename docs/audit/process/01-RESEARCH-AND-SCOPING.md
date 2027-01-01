# 1 · Research and scoping

**0xViz Launch Master Audit · Process 1/5 · v0.8**

[Package index](../README.md) ← [Authority](../foundation/AGENT-RULES.md) · [Decision rules](../foundation/EVALUATION.md) → [Stage 2](02-CHECKLIST-DEVELOPMENT.md)

**Purpose** — Establish the questions, version, audience and environment. Reserve product conclusions for later stages.

**Entry** — Require an assignment to prepare scope. Use [project context](../foundation/PROJECT-CONTEXT.md), user instructions, target repository guidance and the prior run index if available.

## Steps

1. **Identify the run.** For Product Evolution alone, return to the [product documents](../README.md#product-evolution) without opening an audit. For an audit, verify the [private record location](../foundation/AGENT-RULES.md#private-record-location). For a new run, copy the [run index](../templates/RUN-INDEX.md) and [scope](../templates/SCOPE.md) into the same private run directory. Resume only the designated run and preserve prior records.
2. **State the decision in one sentence.** Identify release, audience and essential first-day tasks. Separate user goals from assumptions and current claims from long-term plans. Keep new features out of first announcement requirements. Link every announcement claim to a method now and evidence or a limit later.
3. **Fix identities.** If local reading is permitted use `git rev-parse --show-toplevel`, `git rev-parse --verify HEAD`, `git status --short` and, if needed, `git rev-parse --is-shallow-repository`. Omit personal paths. If the working copy differs, use only committed content or separately scoped differences. Identify live deployment, source and external settings separately.
4. **Separate dependencies.** Give Pages, local direct data, mocks, optional relay, browser profiles and external services separate rows. Specify permitted actions, time, traffic and data limits. Simulate external service loss locally without operating that service.
5. **Collect sources.** Use area references and target documentation. Record publisher, version, location, access date, applicability and supported claim. Flag inaccessible material as unverified. Separate general guidance, user goals, project contracts and terms whose applicability remains unresolved.
6. **Map every area.** Assign `IN`, `LIMITED` or `OUT` to A01–A16 in the [index](../README.md). For limited areas enumerate included and omitted surfaces. Seek an explicit decision before reducing a core promise. Keep required inaccessible areas visible.
7. **Turn old notes into questions.** For “logo missing”, ask which attribution terms apply and where the target fulfills them. Keep date and limits. Never promote an old finding ID into a new result.
8. **Set decision inputs.** Record mandatory scenarios, budgets, devices, specialist input and duration. Select applicable [parameters](../foundation/EVALUATION.md#parameters). Link shared decisions to one scope record. Separate missing evidence from user choices. Never guess thresholds.
9. **Map launch requirements.** Match [approved additional controls](../foundation/EVALUATION.md#approved-additional-controls) to supported features, providers, browsers and publication surfaces. Separate current A04-007 and A13-005 claims from future work. Record summary target and period, private evidence owner and publishing limits.

## Stop condition

Leave affected scope open when repository identity, launch objective or assignment is unclear. Identify affected rows and the single decision needed. Never expand access or alter the repository.

## Output and handoff

`SCOPE.md` must identify target, decision, authority, sources and reasoned decisions for **all 16 areas**. Include source dates and historical notes considered. Link unresolved items and the first checklist step in `RUN-INDEX.md`. Leave incomplete prerequisites visible.
