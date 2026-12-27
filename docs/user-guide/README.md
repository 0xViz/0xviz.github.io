# 0xViz User Guide

0xViz is a browser-first workspace for crypto market data. Everything runs in the browser: the
browser connects directly to exchanges and independent data sources, exchange access is read-only,
and no mandatory 0xViz account or application server is involved.

## Supported distribution paths

| Path | Status | How it runs and updates |
| --- | --- | --- |
| [Official Web App](#official-web-app) | Live at <https://0xviz.github.io> | Open the site in a browser without installation; updates deploy automatically after merges to `main`. |
| [Local Installation](installation.md) | Available now | Run from a local checkout; the owner manages updates. |
| [Self-Hosted](hosting.md#self-hosting) | Available now | Serve the production build from the owner's server and address. |

All three paths run in the browser without a mandatory 0xViz account or application server.
### Official Web App

The official web app is live at <https://0xviz.github.io>. Merging a pull request to `main`
automatically builds and deploys it through GitHub Pages, then verifies the live entry and generated
assets over HTTPS. A build or deploy-step failure leaves the previous site served. A post-deploy
live-verification failure fails the run while the newly deployed artifact is already live, so
rollback is manual. Either failure retains the merged PR's isolated preview. See
[GitHub Pages deployment](../development/deployment/README.md).

## Installation and updates

- [Local installation](installation.md) covers requirements, installing from a clean checkout,
  running the app and updating a local copy.
- [Hosting and self-hosting](hosting.md) covers the production build, static hosting, self-hosting
  and updating a hosted copy.

## Using the app

The current build provides:

- a Canvas where Containers can be placed and resized, with the layout saved in the browser;
- a top toolbar with the 0xViz brand;
- a Capabilities panel listing registered modules from static metadata (for example the KPI Card
  Tool and the Binance USD-M Connector).

Settings are stored only in the browser's `localStorage` under the `0xviz-layout` key. There is no
account, server-side storage or device sync: clearing site data resets the saved layout, and a
different origin (scheme, host or port) starts with its own empty state.

Connectors are designed to fetch public market data directly from the browser; the current codebase
includes the Binance USD-M connector module. Exchange access is read-only and requires no API keys.
AI is an optional planned boundary, documented in the
[AI integration boundary](../extensions/ai-boundary.md); no AI chatbox, provider integration or
key flow exists in the current build.

## Related documentation

- [Development guide](../development/README.md)
- [Architecture](../architecture/README.md)
- [Extension SDK](../extensions/README.md)
- [Contributing](../../CONTRIBUTING.md)
