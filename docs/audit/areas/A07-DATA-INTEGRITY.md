# A07 · Data integrity

**0xViz Launch Master Audit · v0.6**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Use `src/market/`, `src/lib/binaryRound.ts`, `docs/CHART-OBJECT-STANDARD.md` and provider contracts. Use synthetic examples, fixed UTC times and independent hand calculations. Derive tolerances and rounding direction from the reference. Never use a function under evaluation to generate its own expectation. A07-009 and A07-010 are mandatory for supported launch flows.

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A07-001 · Series identity

*REQUIRED* — Provide distinct exchange prices, switch sources and delay the earlier response.

- **Acceptance** — Label and value match the selection. A late response cannot change the new series.
- **Evidence** — Source, time and displayed value.

### A07-002 · Candle construction

*REQUIRED* — Send 100, 103, 99 and 101 in one minute, then 102 at the next minute boundary.

- **Acceptance** — First OHLC is 100, 103, 99, 101. The next candle receives 102.
- **Evidence** — Expected and actual OHLC.

### A07-003 · Time boundaries

*REQUIRED* — Compare 12:14:59, 12:15:00 and 12:15:01 UTC in two local zones.

- **Acceptance** — The new 15-minute round starts exactly on the boundary. Display zone preserves the instant.
- **Evidence** — Input unit, UTC result and round ID.

### A07-004 · Indicator arithmetic

*REQUIRED* — Use one row per indicator. Tie price field, unit, sampling interval, seed, history, window endpoints and reset rule to A07-009. Separate calculation tolerance from display precision.

1. VWAP with prices 100 and 110 and volumes 2 and 1 gives `(100 × 2 + 110 × 1) / (2 + 1) = 310/3`. For derived prices, construct candles that yield these inputs.
2. Add 120 at volume 1 with only the last two samples inside a rolling window. Expect 115. Evaluate session windows separately at their UTC boundaries.
3. Independently calculate the state before the first valid result, that result and the next update. Source EMA seed and coefficient. Leave unknown seeds open.

- **Acceptance** — Each computable difference meets the predefined tolerance. Short histories and transitions follow the documented behavior. Rounded labels alone cannot prove accuracy.
- **Evidence** — Indicator, formula source, UTC inputs, included records, intermediate steps, expected and observed values, difference with units and display.

### A07-005 · Gaps and corrections

*REQUIRED* — Reset the same valid baseline each time. Record event identity and correction rules.

| Variant | Input | Acceptance |
|---|---|---|
| Zero volume | Valid price 100 at volume 0 | Preserve time with zero weight. An all-zero window produces no apparently valid VWAP. |
| Missing interval | No response between valid candles | Never count gaps as zero or trades. Identify synthetic fills. |
| Duplicate | Repeat identical ID and payload | Count, volume and total stay unchanged. Keep distinct trades at the same price. |
| Late arrival | Supply a missing record after a newer candle | Within the correction window match the ordered reference, including affected calculations. State limits outside it. |

- **Acceptance** — Decide each independently. Users can distinguish gaps, undefined results and true zero.
- **Evidence** — UTC series before and after, event IDs, volume, indicator and visible state. Link A06-002 for reconnects.

### A07-006 · Liquidation coverage

*REQUIRED* — Place two synthetic events on opposite sides of a bucket boundary. Repeat one in history and live data.

- **Acceptance** — Each event counts once in the correct interval. Source and coverage are clear.
- **Evidence** — Buckets, totals and source label.

### A07-007 · Market comparisons

*REQUIRED* — State whether the claim concerns side-by-side display or equivalent settlement. Match underlying, reference and method, UTC window, target, tie rule and payout unit across two synthetic supported markets. Complementary prices of 42 and 55 cents total 97 cents before fees. Show unit conversions. Vary one condition at a time, evaluate equality at target independently and include an unknown reference.

- **Acceptance** — Eligible pairs are selectable. Mismatched or unproven terms exclude pairs from equivalent-payout calculations. Fees, price times and units are clear.
- **Evidence** — Both contract versions, varied field, expected and observed inclusion, sum and label.

### A07-008 · Order book arithmetic

*REQUIRED* — Use two units at 40 cents and one at 46. Request three and four units locally.

- **Acceptance** — Three cost 126 cents at an average of 42. Insufficient depth never appears fully filled.
- **Evidence** — Levels, quantity, cost and fillable amount.

### A07-009 · Source trace and independent verification

*REQUIRED* — From A12-003 public guidance trace one displayed value per stream to its provider record. Separate direct and calculated values and different panel transformations.

| Dimension | Method and acceptance |
|---|---|
| Open Access | Users can find the provider, market or contract, interval, access conditions and history limits. |
| Transparency | Users can trace source field, unit, time zone, grouping, filters, rounding and formulas where applicable. |
| Verifiability | Independent calculation with identical inputs and window matches within predefined tolerance. Users can identify missing or limited coverage. |
| Permissionless Access | Advertised account-free flows require no 0xViz account, provider login, wallet connection, signature or private key. Link A01-001 for each flow. |

- **Acceptance** — Decide each dimension independently. A synthetic calculation needs separate evidence for real provider access. Distinguish user-visible information from source-only knowledge. Route retention and redistribution to A10-005.
- **Evidence** — Stream and user path → provider record and UTC → transformation → independent expectation → display → difference and tolerance. See A07-005 for gaps.

### A07-010 · Wallet trades and chart markers

*REQUIRED* — Use separate synthetic sequences for supported Hyperliquid and Lighter flows. Record provider fields and documented grouping. Distinguish the price venue, tracked account provider and market ID.

| Scenario | Acceptance |
|---|---|
| Direction | From a known initial position test opening, increase, partial close, full close and a change from long to short, for long and short positions. Every buy in a loaded candle is represented by an upward arrow below it, and every sell by a downward arrow above it. Trades of one side in one candle may share an arrow. |
| Position on hover | Where the position before and after a trade is shown, it matches the sequence or is marked as unknown. |
| Wording | The app and its current user documentation call the arrows buys and sells. They do not present an arrow as an entry or a close. |
| Time, price and amount | Independent calculations using provider units and precision match marker and candle, including boundary trades. |
| Grouping and duplicates | Distinguish two group members, one replay and one adjacent trade. Verify count, total amount and displayed price against the rule. |
| Account and market filters | Exclude other markets and accounts. Distinguish unavailable periods from periods without trades. |

- **Acceptance** — Check each scenario independently of the app’s grouping function. Individual fills cannot establish position or P&L accuracy. Link A06-009 for switches and late responses.
- **Evidence** — Provider, synthetic IDs, starting state, UTC, expected and observed markers, price, amount, direction, group members and tolerances.

## Handoff

Identify whether a discrepancy starts in source data, calculation or display. Never use a real wallet or submit a trade.

**Related areas** — [A06 reliability](A06-RELIABILITY.md) · [A08 testing](A08-TESTING.md) · [A12 documentation](A12-DOCUMENTATION.md)
