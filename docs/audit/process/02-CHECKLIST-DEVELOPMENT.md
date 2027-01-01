# 2 · Build the Master Audit Checklist

**0xViz Launch Master Audit · Process 2/5 · v0.7**

[Stage 1](01-RESEARCH-AND-SCOPING.md) ← [Authority](../foundation/AGENT-RULES.md) · [Decision rules](../foundation/EVALUATION.md) → [Stage 3](03-AUDIT-EXECUTION.md)

**Purpose** — Turn area guides into a repeatable checklist for one target, counting each question once.

**Inputs** — Current `SCOPE.md` and run index, applicable `areas/` guides and [evaluation rules](../foundation/EVALUATION.md). Set area decisions and authority boundaries first.

## Steps

1. Copy the [checklist template](../templates/MASTER-CHECKLIST.md) into the run directory. Add scope revision and target ID. Leave old audit results behind.
2. Enumerate all controls for `IN` and `LIMITED` areas. Link explicit exclusions to scope. Use `N/A` only when evidence establishes that the applicability condition is absent.
3. Split conditions that can change the verdict. For instance, separate direct and relay A06-001 rows if both are in scope. Choose meaningful data path, browser and scenario differences. Identify unsampled cases without automatically multiplying every combination.
4. Use [shared observations](../foundation/EVALUATION.md#shared-observations) to assign each question a primary control. Make duplicate criteria under identical conditions uncounted references. Staleness signaling and recovery of missing candles are distinct questions that can share a file.
5. Preserve approved labels in the [decision rules](../foundation/EVALUATION.md). Justify other classifications against scope. One area may contain both classes. Assess finding severity separately by user impact.
6. Assign environment, inputs, method, expectation, applicable threshold and evidence type per row. Reference `SCOPE.md` IDs for relevant [parameters](../foundation/EVALUATION.md#parameters) in prerequisites. Check source version, condition and unit against the variant before measurement. Define extra run-specific checks in this list starting at `Axx-901`.
7. Order target and reference reading first, isolated checks next and separately authorized external observation last. Separate cases changing the same profile. Identify document, device and data dependencies.
8. Start applicable rows at `PENDING`. Set [result stage](../foundation/EVALUATION.md#result-stage) to 5 for all A12-007 variants and A14-007/audit, otherwise 3. Assign no `PASS`, `FAIL` or actual finding here. Record absent permission as a prerequisite.

## Checklist review

- Include eight A14-007 topics, six A14-008 principles and [approved additional controls](../foundation/EVALUATION.md#approved-additional-controls) for first launch. Map current extension claims to A04-007 and A13-005.
- Account for each included provider, path, browser and device combination by a result or justified inapplicability. Count shared observations once per distinct criterion.
- Map every guide item to a row or justified exclusion.
- Give each row one ID, unambiguous criteria and a repeatable method.
- Set thresholds before results are visible.
- Assign each core promise at least one applicable required check.
- Keep permission explicit wherever access is needed.

## Stop and handoff

Hold conflicting criteria, duplicate IDs and unsupported rows until resolved. Record gaps in `RUN-INDEX.md`. Hand over `MASTER-CHECKLIST.md` revision, counts per area, key prerequisites and first check. Stop here without execution authority.
