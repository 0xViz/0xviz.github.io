# Contributing to 0xViz

Bug reports, ideas and code are welcome. The maintainer reads every pull request and decides what is merged.

## Report a bug or suggest something

[Open an issue](https://github.com/0xViz/0xviz.github.io/issues/new). For a bug, say what you did, what you expected and what happened, plus your browser and a screenshot if it helps. Leave out wallet addresses and notes you do not want to be public.

Found a security problem? Do not open an issue; see [SECURITY.md](SECURITY.md).

## Set up

You need [Node.js](https://nodejs.org) 24, the version our checks use, and Git.

```bash
git clone https://github.com/0xViz/0xviz.github.io.git 0xViz
cd 0xViz
npm ci
npm run dev
```

Open [http://localhost:57341](http://localhost:57341). The charts read live data from the exchanges; you need no backend, account or key. Only work on `backend/` needs Python 3.12, see [backend/README.md](backend/README.md).

## Make a change

1. For anything larger than a small fix, open an issue first, so you do not build something that will not be merged.
2. Fork the repository and create a branch from `main`.
3. Keep the change to one topic and follow the code around it. The rules for each area:
   - Widgets: [docs/WIDGET-GUIDE.md](docs/WIDGET-GUIDE.md) and [docs/WIDGET-STANDARD.md](docs/WIDGET-STANDARD.md)
   - Chart indicators and tools: [docs/CHART-OBJECT-STANDARD.md](docs/CHART-OBJECT-STANDARD.md)
   - Themes: [docs/THEME-GUIDE.md](docs/THEME-GUIDE.md)
4. Add or update a test when behavior changes, and the documentation when it describes what you changed.

## Check it

```bash
npm run build
npm run lint
npm run test:market
npm run test:ui
npm run test:navigation
```

GitHub runs these on every pull request. If you changed something visible, also try it in the browser. The browser tests are optional and slower; run the files that cover your change:

```bash
npx playwright install chromium
npx playwright test e2e/chart-note.spec.ts
```

## Open the pull request

Open it against `main`. In the template, fill in **Summary**, **Verification** and **Risk / limitations**, and say honestly what you did not test. The other sections are for the maintainer.

By contributing you agree that your work is published under the project's [MIT license](LICENSE).

## Working with an AI agent

That is fine; you are responsible for what you submit. Point the agent to [AGENTS.md](AGENTS.md). The process in [.agents/WORKFLOW.md](.agents/WORKFLOW.md) is how the maintainer's own agents work; you do not have to follow it.
