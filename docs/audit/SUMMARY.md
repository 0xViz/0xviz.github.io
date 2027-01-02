# 0xViz · Audit summary

**Final summary of the review for the first announcement, 2027-01-02.** This page applies only to the version, conditions and period stated here.

**Version reviewed** — [`f53920b`](https://github.com/0xViz/0xviz.github.io/commit/f53920b9b5985465d37ef2768123f9803ceaedbb) on `main`. Every file of a fresh build of this commit matched the [live site](https://0xviz.github.io/) (72 of 72). The published documents were checked at [`6a15d8a`](https://github.com/0xViz/0xviz.github.io/commit/6a15d8a8422d75cb132618ed8f97c7d7ec896301) and the handoff rehearsal at [`dc6dc2d`](https://github.com/0xViz/0xviz.github.io/commit/dc6dc2d24f8c2fa8929bd979443be8f70af54dda). Both contain the same application files.

**Date** — Review from 2027-01-01 to 2027-01-02. Results up to 2027-01-02 08:46 UTC. Third revision of this summary. Earlier revisions are in the [file history](https://github.com/0xViz/0xviz.github.io/commits/main/docs/audit/SUMMARY.md).

**Who did it** — The project owner, with AI agents that ran the checks. This is a self-review with the public [method and checklists](README.md). It is not an independent security audit or legal advice.

## Result

| Checks | Passed | Partly met | Pending | Not met | Not assessed or not verified | Total |
|---|---|---|---|---|---|---|
| Required | 99 | 0 | 0 | 0 | 0 | 99 |
| Taken out of the required checks | 0 | 0 | 0 | 0 | 1 | 1 |
| Advisory | 11 | 0 | 0 | 2 | 22 | 35 |

**Scope change on 2027-01-02.** The project owner decided that A10-005, the terms of the data providers, is not a condition for the first announcement. Its result stays **not verified** and is not counted as passed. This departs from the [method](foundation/EVALUATION.md), which does not allow a required check to be taken out because its proof is missing. The decision was made after the result was known. Before the change there were 100 required checks: 97 passed, 2 not met, 1 not verified.

Some controls are split into several rows, so the totals are higher than the number of controls in the checklists.

Not every pass is a new test of this version. For 18 required checks, texts and source were compared with an earlier checked version. A02-006 rests on a decision of the project owner.

The six A14-008 checks passed together in one clean [handoff rehearsal](https://github.com/0xViz/0xviz.github.io/issues/332) at `dc6dc2d`. It was the seventh run. The first four did not meet all six, the fifth did, and the sixth met four. After that the [agent guide](https://github.com/0xViz/0xviz.github.io/pull/377) was corrected. The criteria did not change. The agent could read public notes about the earlier runs, including what the sixth had missed. After the run, only this summary, the lines that point to it and the roadmap status of this review changed.

A14-007/audit was checked on the previous revision of this page. It is repeated once this revision is published.

**Recommendation at this cutoff: ready, with notes.** All checks that are still required passed. The notes are the unverified provider terms (A10-005), the [known limitations](#known-limitations) and what was [not tested](#unverified-or-pending). This recommendation applies only with the scope change above. Without it, the method would give "incomplete". One launch task is still open: the owner's decision on [#314](https://github.com/0xViz/0xviz.github.io/pull/314). The project owner decides on the announcement.

## Scope and method

- **Browser** — Desktop Chrome is the [supported browser](../../README.md#supported-browser). The full suite ran in Chromium on macOS. An earlier version also ran in Chrome for Testing 156; two image comparisons failed there because of tiny rendering differences. Narrow screens were only simulated on a computer.
- **Local checks with made-up data** — Saving, backups, two tabs, lost connections, rejected storage, wallet markers and long pauses, with simulated exchange answers.
- **Live checks** — The published site with real data from Binance and Hyperliquid, in a fresh browser profile, without signing in anywhere.
- **Reading** — Source, guides, licenses, Git history, GitHub settings and build logs.

## Verified results

| Result | Basis |
|---|---|
| Build, lint, unit tests and backend tests pass | Local run and [PR checks](https://github.com/0xViz/0xviz.github.io/actions/runs/53264197563) |
| Browser tests: 315 passed, 1 optional test skipped | Local full run. An earlier run at the same commit had one failure caused by the test itself, see [limits](#known-limitations) |
| The site was published from the reviewed commit | [Pages run](https://github.com/0xViz/0xviz.github.io/actions/runs/53264197567) and the file comparison above |
| The app works without an account or a connected wallet | Live check |
| In the live check, the text of a note was not sent to any server, and a wallet address was not sent while markers were off | Requests recorded on the live site |
| Notes and layout are still there after a reload. A backup restores them | Live check and local tests |
| A chart without new data warns after about 45 seconds and recovers when data returns | Live check with a connection cut on purpose, Binance and Hyperliquid |
| Candles and indicators match independent calculations in the tested cases | Local tests. Live candles were compared with both exchanges on an earlier version. One closing price differed once by 0.10 USD from Binance; this did not recur and the cause is unknown |
| No known vulnerability in the installed packages on 2027-01-02 | npm audit and a lookup of the backend packages in OSV |
| No key or token found in the source, the build, the Git history or the readable build logs | Pattern search. Such a search cannot prove that none exists |
| Third-party licenses are [published with the site](https://0xviz.github.io/third-party-licenses.txt) | Live file compared with the tested build |

## Known limitations

- **Liquidations start when the page connects.** Binance offers no past liquidations, and a reload starts again. The chart names the start time.
- **Data depends on outside providers.** It can be late, incomplete or wrong. Access can be limited or blocked in some regions.
- **Everything is stored in your browser.** Clearing its data removes your work. [Download a backup](../USAGE.md#keep-your-work-safe) first.
- **Images in notes load from their own site**, which can then see your IP address. See [how notes work](../USAGE.md#write-notes).
- **Wallet markers show buys and sells**, not entries and exits. The criterion of A07-010 was [changed during the review](https://github.com/0xViz/0xviz.github.io/pull/369) to say this. The earlier wording was not met.
- **Other browsers and phones are not supported yet.**
- **Keyboard focus** does not return to the About button after one of its dialogs closes.
- **Link previews** show no picture or description of the site yet (A16-003).
- **One browser test** sometimes fails because it reads a position while a panel is still moving (A08-006). The app itself behaved correctly.

## Unverified or pending

| Check | Why it is not verified |
|---|---|
| A10-005 · Market data, not a required check since the scope change | It is not verified that the terms of every data provider cover this use. Not every provider's terms could be read or found, and some clauses leave room for interpretation. No written permission from a provider is on record. The project owner reviewed the terms of Binance and Polymarket and saw no problem. That is not legal advice |

Not tested: a real phone, the regular Chrome release, a screen reader by ear, several hours of real sleep, and an actual rollback (the plan was only reviewed). On this version, wallet markers were tested with made-up trades only. A short real sleep of a computer was tested on an earlier version only.

## Outside the review

New features, trading, accounts, other exchanges, the price accuracy of the providers themselves, and running your own backend in production.

## Required checks by area

The links explain each check.

| Area | Passed | Open |
|---|---|---|
| [A01 · Security](areas/A01-SECURITY.md) | A01-001, A01-002, A01-003, A01-004, A01-005, A01-006, A01-008, A01-009 | — |
| [A02 · Privacy and personal exposure](areas/A02-PRIVACY-AND-PERSONAL-EXPOSURE.md) | A02-001, A02-002, A02-003, A02-004, A02-005, A02-006 | — |
| [A03 · Code quality](areas/A03-CODE-QUALITY.md) | A03-001, A03-006 | — |
| [A04 · Architecture](areas/A04-ARCHITECTURE.md) | A04-001, A04-002, A04-003, A04-004, A04-006, A04-007 | — |
| [A05 · Performance](areas/A05-PERFORMANCE.md) | A05-002, A05-003, A05-004, A05-006 | — |
| [A06 · Reliability](areas/A06-RELIABILITY.md) | A06-001/relay/binance, A06-001/relay/hyperliquid, A06-001/direct/binance, A06-001/direct/hyperliquid, A06-002, A06-003, A06-004, A06-005, A06-006, A06-007, A06-009, A06-010 | — |
| [A07 · Data integrity](areas/A07-DATA-INTEGRITY.md) | A07-001, A07-002, A07-003, A07-004, A07-005, A07-006, A07-007, A07-008, A07-009, A07-010 | — |
| [A08 · Testing](areas/A08-TESTING.md) | A08-001, A08-002, A08-003, A08-004, A08-005, A08-008 | — |
| [A09 · Usability and accessibility](areas/A09-UI-UX.md) | A09-001, A09-002, A09-003, A09-004, A09-005 | — |
| [A10 · Legal and licensing](areas/A10-LEGAL-AND-LICENSING.md) | A10-001, A10-002, A10-003, A10-004 | — (A10-005 is listed [above](#unverified-or-pending)) |
| [A11 · Repository hygiene](areas/A11-REPOSITORY-HYGIENE.md) | A11-001, A11-002, A11-003 | — |
| [A12 · Documentation](areas/A12-DOCUMENTATION.md) | A12-001, A12-002, A12-003, A12-004, A12-007 | — |
| [A13 · Developer experience](areas/A13-DEVELOPER-EXPERIENCE.md) | A13-001, A13-002, A13-003, A13-004, A13-005 | — |
| [A14 · Open source readiness](areas/A14-OPEN-SOURCE-READINESS.md) | A14-001, A14-002, A14-003, A14-007/readme, A14-007/user, A14-007/developer, A14-007/vision, A14-007/roadmap, A14-007/audit, A14-007/community, A14-007/repository, A14-008/source, A14-008/start, A14-008/independence, A14-008/execution, A14-008/handoff, A14-008/docs | — |
| [A15 · Release and maintenance](areas/A15-RELEASE-AND-MAINTENANCE.md) | A15-001, A15-002, A15-003, A15-004 | — |
| [A16 · Public perception](areas/A16-PUBLIC-PERCEPTION.md) | A16-001, A16-002 | — |

## Advisory checks

These do not hold up the announcement.

- **Passed** — A02-007, A04-005, A04-008, A06-008, A11-005, A12-005, A13-006, A14-004, A14-005, A16-004, A16-006
- **Not met** — A08-006, A16-003, both explained under [Known limitations](#known-limitations)
- **Not assessed** — A01-007, A02-008, A03-002, A03-003, A03-004, A03-005, A03-007, A03-008, A04-009, A05-001, A05-005, A05-007, A08-007, A09-006, A10-006, A11-004, A11-006, A12-006, A14-006, A15-005, A15-006, A16-005

## Keeping this page current

The project owner keeps this page current. It needs a new check when the announced version, a data source, a license, the published build or an open result changes. Earlier revisions stay in the [file history](https://github.com/0xViz/0xviz.github.io/commits/main/docs/audit/SUMMARY.md).
