# Publishing 0xViz on GitHub Pages

[0xviz.github.io](https://0xviz.github.io/) serves a static frontend built by [the Pages workflow](../.github/workflows/pages.yml). This guide explains how to read the deployment record, check a reported mismatch and plan recovery. Publishing, merging and changing infrastructure require separate authorization.

## What runs where

| Activity | Where it runs | Evidence |
| --- | --- | --- |
| Development, manual UI checks and browser tests | A local development checkout | [Local setup](../CONTRIBUTING.md#set-up) and [verification](../CONTRIBUTING.md#verification) |
| Pull request checks | [PR checks](../.github/workflows/pr-checks.yml) on PRs to `main` and pushes to `main` | Check run, tested commit and job results |
| Frontend publication | [Pages workflow](../.github/workflows/pages.yml) on a push to `main` or an authorized manual dispatch | Workflow run, source commit, Pages deployment and live verification step |
| Optional local API | A separate [backend](../backend/README.md) for API or relay work | Service version, data path and applicable checks |

Use a local run for a browser-visible change. This repository provides no hosted PR preview. Agents may start a development server or a command that starts one only on explicit user request. Do not use the public site as a test environment.

## Trace a deployment

1. Identify the intended full commit SHA and the change that introduced it. For a pull request, distinguish the reviewed head from the commit that reached `main`.
2. Open the [Pages run history](https://github.com/0xViz/0xviz.github.io/actions/workflows/pages.yml). Match the event, ref, commit, run ID and attempt. A manually dispatched run may have a different source ref. Use the recorded SHA.
3. Check the build and deployment steps. The workflow uses Node.js 24, `npm ci` and `npm run build`. It uploads `dist` as the Pages artifact and deploys it to the `github-pages` environment.
4. Inspect **Verify live production deployment** on that run. The workflow compares the served HTML to the built `dist/index.html` and the referenced local `/assets/` files to the corresponding build outputs. It retries to allow for propagation. Record the final result and UTC time.
5. Check for a newer deployment that could have superseded the one under review. Report the latest supported match. If the run or deployment record is inaccessible, identify the missing evidence.

A successful PR check establishes only what that job tested. A successful Pages comparison establishes the files compared at that point in time. Provider availability, account markers, saved workspace behavior and the accuracy of market calculations need their own evidence.

## When the site and the expected version differ

| Observation | Next step |
| --- | --- |
| PR checks passed but no matching deployment is visible | Confirm the pushed or dispatched ref and look for the corresponding Pages run. Record any access limits. |
| Build or upload failed | Locate the failed step and log reference. Identify the last verified deployment independently. |
| Deployment completed and live verification failed | Treat the live version as uncertain. Check the attempt, timestamps, asset mismatch and any overlapping deployment. A failed verification can follow a successful publication. |
| HTML and assets match but a panel is stale | Identify the panel, provider, data mode and last update time. Compare the live feed with its history path. Investigate the affected data path separately. |
| A workspace changes after reload | Preserve the original records. Reproduce only in an isolated profile using synthetic data when authorized. Review [storage behavior](../AGENTS.md#persistence-keys-localstorage). |

Do not trigger a new deployment as a diagnostic step. Never expose raw request logs, account addresses, personal backups or credentials in a public incident report.

## Recovery plan

First establish the affected release and the last verified candidate. Record both SHAs, Pages runs, observed failure, user impact, owner and safe stop conditions. This section describes a planning path. A deployment record is needed to claim an actual recovery.

1. **Assess compatibility.** Compare how the two versions read and write workspace, widget and backup formats. A previous version might overwrite newer data. If compatibility is uncertain, stop before exposing users to a downgrade. Preserve data and ask the owner to choose a safe repair.
2. **Choose a change.** For an authorized recovery, propose a focused fix or a reviewed revert through the normal [contribution path](../CONTRIBUTING.md#open-a-pull-request). Specify what will be preserved, which tests cover the failure and how to recognize a failed recovery. Keep history intact.
3. **Verify before merge.** Record current checks, relevant regressions and local browser evidence for visible effects. Only the project owner merges to `main`. Agents must never merge or enable auto-merge.
4. **Confirm the result.** After an authorized release, trace its new Pages run and served files. Check first open and workspace preservation separately with appropriate evidence. If any step remains uncertain, record the remaining risk and next action.

## Legacy 0xDeck boundary

0xDeck has its own deployment and production services. You do not need access to that infrastructure to build or contribute to 0xViz. Keep the following boundaries intact.

- The historical liquidation data path can depend on a separate service. Its availability says nothing about which 0xViz frontend revision is live. See [the source selection module](../src/market/liquidationsSource.ts).
- The [legacy deployment scripts](../scripts/deploy/) and [route helper](../scripts/preview-route.mjs) concern the original 0xDeck environment. Keep its artifact publishing, host management, backend restarts and rollback procedures separate from Pages. The retained [0xDeck service definition](../scripts/deploy/0xdeck-publish.service) identifies the original project’s operational runbook for its maintainers.
- The [deploy script fixture](../scripts/deploy/fetch-and-publish.test.sh) runs in PR checks. It verifies script behavior without deploying 0xViz. The separate local route fixture requires Caddy. Neither helper is a step in a Pages deployment.
- Production hosts are reserved for production. Never run installs, builds, tests, development servers or Playwright on them. Do not restore per-PR backends, remote worktrees or retired preview routes.

For a status handoff, include the target SHA, deployment link, checked files, observation time, unresolved limits and first next action. Separate deployment observations from the user’s decision to announce the project.
