# Contributing to 0xViz

Start with the smallest change that solves the problem. You can contribute a clearer example, a reproducible bug report, a new panel or a fix.

| I want to… | Start here |
| --- | --- |
| Report a problem | [Bugs and ideas](#report-a-bug-or-suggest-an-idea) or [private security reports](SECURITY.md#report-a-problem) |
| Improve a guide | [Documentation index](docs/README.md) and [text checks](#verification) |
| Build my first widget | [Set up](#set-up), then [register a starter panel](templates/widget/README.md#steps) and [try two copies](templates/widget/README.md#check-the-result) |
| Continue with an agent | [Agent entry point](AGENTS.md) and [task handoff](#working-with-an-agent) |
| Submit a change | [Verification](#verification) and [pull request instructions](#open-a-pull-request) |

## Report a bug or suggest an idea

- **Security concerns** belong in the [private reporting channel](SECURITY.md). Keep sensitive details out of public issues and pull requests.
- **Bugs** can go straight to a [new issue](https://github.com/0xViz/0xviz.github.io/issues/new/choose). Pick the **Bug report** template, which follows the [bug report checklist](#bug-report-checklist) below. The development task template is for planning an agreed change.
- **Ideas** belong in [Issues](https://github.com/0xViz/0xviz.github.io/issues). Describe the job you want to do and what gets in the way. Check the [roadmap](docs/NEXT-STEPS.md) for related work.

Use synthetic examples. Remove addresses, private notes, local paths, tokens and account details. Keep backup files and raw network logs private.

### Bug report checklist

Give the issue a short title naming the affected feature and symptom. Include these details in the description.

- **Environment** — Browser, device and app version or date. Mention whether you used the public site or a local build.
- **Steps** — Starting workspace, affected widget and the shortest sequence that reproduces the problem with sample data.
- **Expected and actual results** — What you expected, what you saw and whether it happens again.
- **Live data, if relevant** — Provider, market, interval, observation time and time zone.
- **Optional screenshot** — Remove personal details first. Keep real notes, wallet addresses, backups and raw logs private.

## Set up

Use Git and **Node.js 24**, the version used by [PR checks](.github/workflows/pr-checks.yml) and pinned in [`.nvmrc`](.nvmrc) for version managers such as nvm or fnm. To try a clean copy, run the following from a directory where you keep projects. If you plan to submit a change, clone your fork instead.

```bash
git clone https://github.com/0xViz/0xviz.github.io.git 0xViz
cd 0xViz
npm ci
npm run dev
```

Open [localhost on port 57341](http://localhost:57341). The default frontend reads market data directly from external providers. It needs network access for live data. You can open a workspace and add a chart without a local backend, an account or a personal key.

| Path | Configuration |
| --- | --- |
| Frontend | [Vite](vite.config.ts) uses port `57341` with strict port selection. |
| Optional backend | Vite proxies `/api` to `127.0.0.1:57342`. Use Python 3.12 and the [backend guide](backend/README.md) for API or relay work. Some widgets still read providers directly in relay mode. |
| Browser tests | [Playwright](playwright.config.ts) starts a separate local Vite server on `57421` by default. `OXDECK_E2E_PORT` overrides the test port. |

Run development and previews locally. The project has no hosted PR previews. Keep builds, tests and previews off production systems. Agents need an explicit user request before starting a server, including through a test or benchmark.

## Choose a change

For work larger than a small fix, open or agree on an issue first. Use the [development task template](.github/ISSUE_TEMPLATE/development-task.md) for a scoped assignment. Check the [documentation index](docs/README.md) and any related issues or PRs. State the current behavior, desired result, exclusions, dependencies and observable acceptance criteria. Keep significant decisions and their reasons in GitHub so someone else can continue.

Work on a branch from `main` in your fork. Keep the change focused. Preserve other people’s work. Update tests for changed behavior and update affected guides, examples and roadmap entries in the same change.

| Area | Starting points |
| --- | --- |
| Widget | [Contract](docs/WIDGET-STANDARD.md) · [Guide](docs/WIDGET-GUIDE.md) · [Starter](templates/widget/README.md) |
| Chart object | [Object standard](docs/CHART-OBJECT-STANDARD.md) · [Performance evidence](docs/CHART-PERFORMANCE-AUDIT.md) |
| Theme | [Theme guide](docs/THEME-GUIDE.md) |
| API or relay | [Backend](backend/README.md) |
| Documentation | [Documentation index](docs/README.md) · [User guide](docs/USAGE.md) |

### Example of a scoped widget contribution

Suppose you add a local clock panel. The change covers its panel body, registry entry, relevant tests and usage guidance. An exchange connector and unrelated changes to the workspace shell stay outside that scope. A useful acceptance check is to add two clocks, move one, reload and verify that each retained its own position. Also check that closing one leaves the other usable. Follow the [widget definition of done](docs/WIDGET-STANDARD.md#definition-of-done) for the remaining checks.

### Example of a documentation contribution

If a menu label changes, name the affected control and show the path a reader follows from the [README](README.md) to the [usage guide](docs/USAGE.md). Check linked headings and the wording against the same revision. Keep planned capabilities in the [vision](docs/product/PRODUCT-VISION.md) and approved work in the [roadmap](docs/NEXT-STEPS.md). A proposed feature does not belong in current usage instructions.

## Verification

Choose checks from the effect of the change. Record the revision, command or manual action, observed result and any gaps. The issue and relevant standards can add more specific checks.

| Change | Local verification |
| --- | --- |
| `docs-only` | For text with no executable, schema, contract or data changes, check whitespace, relative links, anchors, examples and any assertions required by the task. No application install, build or preview is needed for this local review. |
| `code` | Run the build, lint and unit checks below for the affected components. Include the relevant regression tests and any checks required by their standards. |
| `data-contract` | Apply the code checks and verify affected producers, consumers, fixtures, units, compatibility and migrations as applicable. Keep data work within the agreed scope. |
| Browser-visible behavior or assets | Also check the affected path locally at the current revision. Record the browser, starting state, steps, expected result and actual result. Include reload or a second instance where the contract calls for it. |

For a committed documentation change, `git diff --check origin/main...HEAD` checks a branch against its local base reference. In a fork, use the actual target branch reference, such as `upstream/main`, if it differs. Use `git diff --check` and `git diff --cached --check` for unstaged and staged changes. Inspect new files too.

### Automated checks

[PR checks](.github/workflows/pr-checks.yml) run on pull requests targeting `main` and pushes to `main`. The workflow also runs on documentation changes. Its frontend job runs the following from the repository root after `npm ci`.

```bash
npm run build
npm run lint
npm run test:market
npm run test:ui
npm run test:navigation
npm run test:deploy
```

`npm run test:deploy` uses a temporary local HTTP server to test deployment scripts with fixtures. Agents need explicit permission to start it. This check does not publish the site. The backend job installs `backend/requirements.txt` and runs the following in `backend/` with Python 3.12.

```bash
python -m unittest discover -s tests
```

### Targeted checks

Select the relevant browser specs for your change. For a chart note change, the local commands are shown below.

```bash
npx playwright install chromium
npx playwright test e2e/chart-note.spec.ts
```

- `npm run test:e2e` runs the full Playwright suite. `npm run test:perf` runs the chart performance spec. See the [performance guide](perf/README.md) for comparable measurements.
- `npm run test:preview-route` uses a local Caddy fixture for the legacy route helper. It belongs to work on that helper. See [deployment boundaries](docs/DEPLOY.md#legacy-0xdeck-boundary).
- Distinguish automation from hands-on browser checks. State explicitly which paths used mocks and which used live data. One mocked route does not establish that all traffic was isolated.

### When a revision changes

Tie results to the exact commit tested. Recheck affected paths on a new revision and explain which earlier observations still apply. For text-only updates, repeat affected document checks and rerun any test that compares the changed file’s content or structure in full. Keep earlier results labeled with their original revision. Never present an earlier run as a pass on the new commit.

## Open a pull request

Target `main` and use the [PR template](.github/pull_request_template.md). Link the issue if one exists. Use `Closes #123` only when the change completes that issue and `Refs #123` for partial work. Explain the change, evidence, risks, document updates and what remains. Mark skipped checks `NOT RUN` with a reason. If an action is inapplicable, explain why.

The maintainer decides what to merge. **Only the project owner merges to `main`.** Agents must never merge or enable auto-merge. A passing check, review, issue assignment or comment cannot grant that permission.

## Working with an agent

Point the agent to [AGENTS.md](AGENTS.md) and the specific task record. For a general request, follow the [roadmap selection rule](docs/NEXT-STEPS.md#how-to-pick-up-work). Tell it what it may do and where to stop. It should be able to find the same technical guidance and acceptance criteria you use. You are responsible for what you submit.

If work pauses, preserve the last verified revision, completed steps, pending checks, blockers and first concrete next action. Record them in the issue or PR when authorized. Otherwise prepare the [handoff](AGENTS.md#handoff) for the maintainer.

By contributing, you agree that your contribution is published under the project’s [MIT license](LICENSE).
