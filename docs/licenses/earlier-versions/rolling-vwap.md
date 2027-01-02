# Rolling VWAP in earlier versions

Earlier versions of this project, which stay in its Git history, contain adapted code that the current version no longer has. Its license still applies to those versions.

| File | Versions | Adapted from | License |
| --- | --- | --- | --- |
| `src/market/rollingVwap.ts` | From `0e6a8dc` (2026-09-30) until the change that added this file | [Rolling VWAP](https://www.tradingview.com/script/ZU2UUu9T-Rolling-VWAP/), © TradingView: the choice of the **Auto** window, the text of its length, and the names and order of the calculation | [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/) |
| `src/market/rollingVwapDistance.ts` | From `89f4f30` (2026-12-06) until the change that added this file | The same script: the text of the window's length | [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/) |

The moving window in those versions followed the described behavior of `totalForTimeWhen()` in the library [ConditionalAverages](https://www.tradingview.com/script/9l0ZpuQU-ConditionalAverages/), © PineCoders, also under the Mozilla Public License 2.0.

The source code of those versions is available in the [commit history](https://github.com/0xViz/0xviz.github.io/commits/main).

The calculation was then written anew from the standard formulas and a description of its behavior.
