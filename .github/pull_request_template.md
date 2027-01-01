<!--
See CONTRIBUTING.md for the shared contribution and verification rules.
Keep secrets, private notes, wallet addresses, raw backups and private links out of this PR.
Use the private reporting path in SECURITY.md for sensitive issues.
-->

## Summary

<!-- What changed, why and for whom? For roadmap work, link the task and its issue.
Use “Closes #123” only for completed work and “Refs #123” for partial work.
For a small change without an issue, state the scope here. -->

- **Issue and roadmap task, if applicable** —
- **Outcome** —

## Scope and decisions

<!-- Identify the affected behavior or documents, important design choices and exclusions.
Explain any agreed deviation from the original scope. -->

## Acceptance criteria

<!-- Reuse the criterion IDs from the task. Add one row per independent outcome.
Link to the evidence at the revision checked. State any unmet condition explicitly. -->

| Criterion | Expected result | Observed result | Evidence or remaining gap |
| --- | --- | --- | --- |
| AC1 | | | |

## Verification

- **Change type** — <!-- docs-only, code or data-contract -->
- **Branch and current PR head SHA** —
- **Verified commit and check run links** —
- **Tests added or updated** —

<!-- Record PASS, FAIL, NOT RUN or N/A with a concrete reason for omissions.
Separate local evidence from CI and state the SHA for any result from another revision.
For text-only work, record document checks. Mark unrun application checks NOT RUN.
Link the CI run when available. Do not assume a result before it completes. -->

| Check | Result | Evidence or reason |
| --- | --- | --- |
| Documentation, links and whitespace | NOT RUN | |
| `npm run build` | NOT RUN | |
| `npm run lint` | NOT RUN | |
| `npm run test:market` | NOT RUN | |
| `npm run test:ui` | NOT RUN | |
| `npm run test:navigation` | NOT RUN | |
| `npm run test:deploy` | NOT RUN | |
| Backend `python -m unittest discover -s tests` | NOT RUN | |
| Targeted checks, including browser automation where applicable | NOT RUN | |

## Local browser check

<!-- Required for browser-visible changes. Otherwise give a reason for N/A.
Use a local preview. Record hands-on checks separately from automation. -->

- **Applicability and result** —
- **Checked commit, browser, local command, port and data mode** —
- **Who checked, steps and actual outcome** —

## Documentation impact

<!-- Link affected files. Include changes to usage, contracts or decisions and their rationale.
Give a reason for an inapplicable row. Leave unfinished updates visible in the handoff. -->

- **User guidance and examples** —
- **Developer guides, standards and agent instructions** —
- **Roadmap status and issue handoff** —

## Risk and limitations

<!-- Describe regressions to watch, unverified conditions, compatibility and recovery concerns. -->

## Handoff

<!-- Link relevant reviews and unresolved discussions. Update the linked issue with the latest
resume point where authorized. A passing check alone cannot establish merge or live status. -->

- **Last verified step and UTC update** —
- **Remaining changes, checks and document updates** —
- **Blocker, owner and condition to resume** —
- **Next action** —

Only the project owner merges to `main`. Agents must never merge or enable auto-merge.
