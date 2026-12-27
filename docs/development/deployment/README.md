# GitHub Pages Deployment Readiness

This document records the hosting decision and deployment behavior for the Official Web App
distribution path. The official site is live at <https://0xviz.github.io>, and merges to `main`
deploy it automatically with post-deploy live verification; earlier preparation notes are historical.

## Hosting decision and target

The user hosting decision records GitHub Pages through the free `0xViz` organization, with the
official site target at `https://0xviz.github.io`.

### Exact repository requirement for the target URL

GitHub Pages serves an organization site at `https://<organization>.github.io` only from an
organization repository named `<organization>.github.io`. For the organization `0xViz`, the target
`https://0xviz.github.io` therefore requires an organization Pages site repository named
`0xviz.github.io` under the `0xViz` organization: `0xViz/0xviz.github.io`.

The target is met by the public organization repository `0xViz/0xviz.github.io`, and the official
site is live at `https://0xviz.github.io`. Historically, the repository was `0xAnre/0xViz` during
readiness preparation and transfer/rename was pending; that prerequisite is superseded by the live
site and is recorded here only as historical context.

### Free-plan and public-repository constraints

GitHub Pages on the GitHub Free plan is available for public repositories, and a Free-plan Pages
site is public. The current repository is public and must remain public for this Free-plan path. If
the repository becomes private, Pages on the Free plan is not available; making it private, or
choosing a paid plan, needs a separate user decision before any live deployment. A Pages site on
the Free plan is publicly readable by anyone with the URL; no access restriction or private preview
is provided by this workflow.

## Build and artifact

The existing static build is unchanged and already matches the target:

1. `npm ci` installs the exact dependencies from `package-lock.json`.
2. `npm run build` runs `tsc --noEmit` and `vite build`, writing the static site to `dist/`.

`dist/` contains plain HTML, JavaScript, CSS and font assets, is ignored by Git and is not committed.
No application server, backend, environment variables, credentials or additional package
dependency is needed. The install and build commands are documented in the
[development guide](../README.md#package-scripts) and [CONTRIBUTING.md](../../../CONTRIBUTING.md).

### Base path, HTTPS and custom domain

[vite.config.ts](../../../vite.config.ts) does not set `base`, so Vite uses the default base path
`/`. That matches the organization Pages site served at the domain root `https://0xviz.github.io`.
No Vite or application change is needed for this target. A project site at a subpath would need a
different base path, which is outside this target.

The target is the GitHub Pages `github.io` host. No custom domain is assumed, no `CNAME` file is
added and no DNS change is needed. GitHub provisions HTTPS for the `github.io` site; keep
**Enforce HTTPS** enabled in repository Pages settings. The target URL is `https://0xviz.github.io`.

### SPA fallback and 404 considerations

The current application has a single HTML entry (`index.html`) and no client-side URL routes; state
and saved layouts live in browser storage, as described in
[Static hosting](../../user-guide/hosting.md#static-hosting). GitHub Pages serves `index.html` at
`/`, and the generated assets use root-relative paths that resolve under the root base path. Reloading
the site at `/` works, and no SPA rewrite or fallback file is required.

A request to an unknown deep path returns GitHub Pages' 404 response. No `404.html` copy or other
runtime file is added because there are no client routes to preserve. If client-side routing is
introduced later, revisit a 404 fallback or a dedicated Pages configuration in its own approved
task.

## Production workflow

The production workflow is in [`.github/workflows/pages.yml`](../../../.github/workflows/pages.yml).

### Trigger policy

The workflow runs automatically on `push` to `main` and keeps `workflow_dispatch` as manual recovery;
it has no pull-request, tag, schedule or release trigger. Merging a PR to `main` therefore deploys
production automatically, while a manual dispatch is explicit recovery and must pass live verification.

### Permissions and environment

Top-level permissions are minimal:

| Permission | Purpose |
| --- | --- |
| `contents: read` | Check out the triggering commit. |
| `pages: write` | Publish the Pages deployment. |
| `id-token: write` | Obtain the short-lived OpenID Connect token used by Pages. |

The job targets the `github-pages` environment and exposes the deployment URL from the
`actions/deploy-pages` step output as the environment URL. The `github-pages` environment should
restrict deployments to `main` and may configure required reviewers. The workflow uses only the standard
`GITHUB_TOKEN` and the
Pages OpenID Connect token; it references no repository, organization or environment secrets and no
untrusted input in `run` blocks. The checkout step sets `persist-credentials: false` because no later
step needs stored Git credentials.

### Action versions and deployment steps

Actions are pinned to stable major tags:

| Step | Action |
| --- | --- |
| Checkout | `actions/checkout@v7` |
| Node.js setup | `actions/setup-node@v7` |
| Pages metadata | `actions/configure-pages@v6` |
| Artifact upload | `actions/upload-pages-artifact@v5` |
| Pages deployment | `actions/deploy-pages@v5` |

The workflow sets up Node.js `22` (satisfying the repository's Node.js 22.18 or newer requirement
at the current 22.x release line), installs with `npm ci`, builds with `npm run build`, configures
Pages metadata, uploads `dist/` as the Pages artifact and deploys it with `actions/deploy-pages`.
`actions/configure-pages` keeps its default `enablement: false`. The workflow uses no
`pull_request_target` trigger, third-party actions or repository secrets.

After deployment, the same job runs a deterministic live verification against `https://0xviz.github.io/`:
it extracts this run's root-relative `/assets/...` references from `dist/index.html`, confirms they
exist locally, fetches the live entry and each asset over HTTPS and compares them byte-for-byte with
the local build. Pages propagation uses a bounded retry (12 attempts, 10-second delay), and the
workflow fails if live verification does not pass.

Concurrency uses the `pages` group with `cancel-in-progress: false`, which serializes automatic
merges to `main` and manual recovery runs, preventing simultaneous Pages deployments while allowing
an in-progress deployment to finish.

### Cache and reproducibility

`actions/setup-node` caches the npm download cache keyed by the lockfile, and every run still
installs from `package-lock.json` with `npm ci`. The cache only speeds installation; it does not
change build inputs or allow an unlocked dependency set. No `package.json` or `package-lock.json`
change is needed for deployment. Builds are standard Vite static artifacts produced from the
locked dependency tree at the triggered commit.

### Private-versus-public caveat and failure behaviour

The deployment assumes the Pages site is enabled with **Source: GitHub Actions** and, on the Free
plan, a public repository. Making the repository private changes the availability constraint and
is a separate decision. The target is met by the live `https://0xviz.github.io` site. A cancelled
run, or a failure in the build, artifact upload or deployment steps, does not replace the current
live deployment; the Pages deployment is only updated when the artifact and deployment steps
succeed. Once `Deploy to GitHub Pages` completes, the new artifact is live: if the subsequent
`Verify live production deployment` step fails, the run fails but the newly deployed artifact
remains live with no automatic rollback (see
[Post-deploy verification and rollback](#post-deploy-verification-and-rollback)). If production
deployment or live verification fails for a merged PR, its isolated preview is retained and reported
as a blocker instead of being retired; see [Pull request previews](../previews/README.md#mechanics).

## Pre-deploy verification checklist

Before a manual recovery deployment or any hosting-setting change, the user or approved operator
confirms:

- The `0xViz/0xviz.github.io` repository is public and Pages serves the official site from it.
- Release gate #55 (release verification, license notices, release notes and readiness checklist)
  is complete for the chosen release candidate, with the exact commit SHA selected and approved for
  publication.
- The chosen commit passes `npm ci`, `npm run typecheck` and `npm run build` locally or in CI, and
  the relevant test scripts and documentation checks pass at that commit.
- `LICENSE`, `THIRD_PARTY_NOTICES.md` and the chart attribution are unchanged and reviewed; no
  secrets, credentials or machine-specific paths are present in the repository or build inputs.
- GitHub Pages is enabled for the repository with **Source: GitHub Actions** and **Enforce HTTPS**
  enabled, and the `github-pages` environment restricts deployment branches as intended.
- The workflow file on `main` still has only `push`-to-`main` plus `workflow_dispatch` triggers,
  minimal permissions and no unexpected secret references.
- A local `npm run preview` smoke check of the production build passes, and the expected deployment
  commit SHA is recorded before dispatching the workflow.

## Post-deploy verification and rollback

Each successful run already live-verifies the entry HTML and generated assets over HTTPS. For release
acceptance, additionally verify in a browser:

- `https://0xviz.github.io/` responds over HTTPS and serves the expected `index.html`.
- The page loads its generated JavaScript, CSS and font assets from the same origin under the root
  path with no 404 or console errors, and the application shell renders.
- Reloading `/` keeps the application working; a deliberately unknown deep path returns the
  expected Pages 404 because there are no client routes.
- The Pages deployment/actions run references the intended commit SHA, and the third-party chart
  attribution and TradingView link remain present when a chart is displayed.

Rollback is manual and requires user approval. The operator can re-run a prior successful workflow
run from the Actions history (which rebuilds and deploys that earlier commit), dispatch the workflow
for an earlier approved commit, revert the bad commit on `main` and let automatic deployment (or a
recovery dispatch) deploy it after review, or disable GitHub Pages in repository settings to unpublish
the site immediately. Uploaded workflow
artifacts are retained only for a short default period, so rollback should not rely on an expired
stored artifact; re-running the workflow rebuilds from the selected commit.

## Release gate, license and approvals

Release gate #55 covers release verification, license notices, release notes and the readiness
checklist. Deployment creates no release or tag; release/tag publication remains a separate user
decision. 0xViz remains under the MIT No Attribution license in
[LICENSE](../../../LICENSE), with third-party notices preserved in
[THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md) and the chart attribution described in
[TradingView Lightweight Charts](../../../THIRD_PARTY_NOTICES.md#tradingview-lightweight-charts).
The current build does not copy `LICENSE` or `THIRD_PARTY_NOTICES.md` into `dist/`; if the hosted
site must serve those notice files directly, adding them is a separate approved change and is not
done here. The deployment must not replace or remove the repository license and notice files.

Historically, before the 2026-12-27 go-live, the following approvals were required:

1. **Organization and repository transfer/rename:** creating or changing the `0xViz` organization or
   repository, transferring `0xAnre/0xViz` to `0xViz`, and renaming it to `0xviz.github.io`.
2. **Pages settings enablement:** enabling GitHub Pages with **Source: GitHub Actions**, enabling
   **Enforce HTTPS**, restricting `github-pages` environment deployment branches and any optional
   required reviewers.
3. **First live deployment:** dispatching the manual workflow on the approved commit after the
   pre-deploy checklist and release gate #55 are satisfied, followed by post-deploy verification.
4. **Later go-live and automatic deployment:** approving each later publication, and separately
   approving any change from manual-only dispatch to an automatic `push`-to-`main` trigger.
5. **Custom domain or DNS changes:** not assumed for `https://0xviz.github.io`; any custom domain,
   DNS or certificate change needs separate explicit approval.

Current status: the official site is live, Pages enablement is complete, and the user approved
automatic `push`-to-`main` deployment and verified preview cleanup gating in Issue #188. Remaining
separate user decisions are custom domain/DNS changes and release/tag publication. Agents never
merge, enable auto-merge, manually dispatch production/preview workflows, publish live or create tags.

## Related documentation and current status

- [README](../../../README.md#supported-distribution-paths) — distribution paths overview.
- [User guide: hosting and self-hosting](../../user-guide/hosting.md#static-hosting) — production
  build, static hosting and no client-side routes.
- [Local installation](../../user-guide/installation.md#requirements) — Node.js and local build
  requirements.
- [Development guide](../README.md#checks-before-a-pull-request) — scripts and required checks.
- [Contributing](../../../CONTRIBUTING.md) — conventions, license and secrets policy.
- [Third-party notices](../../../THIRD_PARTY_NOTICES.md#tradingview-lightweight-charts) and
  [LICENSE](../../../LICENSE) — MIT-0 and third-party attribution.

The user-facing distribution documentation in
[docs/user-guide/README.md](../../user-guide/README.md#official-web-app) and
[docs/user-guide/hosting.md](../../user-guide/hosting.md) reflects the live official site and automatic
verified deployment on merges to `main`.
