# A05 · Performance

**0xViz Launch Master Audit · v0.7**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Take budgets from `docs/CHART-PERFORMANCE-AUDIT.md`, the chart standard, `perf/README.md` and `e2e/chart-perf.spec.ts`. Use local browser performance and memory records. Fix device, visible candles, loaded history, panels, network conditions, warm-up and repetitions before measuring. Prefer one warm-up and five measurements. Report raw results without a pass when no threshold exists.

**References** — [Web Vitals](https://web.dev/articles/vitals)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A05-001 · First load

*ADVISORY* — Separate cold and warm starts. Time the first UI, usable panel and price independently.

- **Acceptance** — Each stage meets its approved budget.
- **Evidence** — Timeline, bytes and request count.

### A05-002 · Interaction

*REQUIRED* — Move, drop and resize the same panel ten times. Compare with the project benchmark.

- **Acceptance** — Input remains responsive within approved budgets.
- **Evidence** — Repetitions, median, slowest sample and reference budget.

### A05-003 · Visible window

*REQUIRED* — Hold the viewport constant across short and long histories. Record paint costs with an indicator off and on.

- **Acceptance** — The chart standard’s viewport and active object rules hold.
- **Evidence** — Visible and loaded counts, paint trace.

### A05-004 · Idle chart

*REQUIRED* — Choose an object covered by “Series primitive redraw lifecycle” in the target `docs/CHART-OBJECT-STANDARD.md`. Use fixed synthetic data, define the observation window and baseline the counter after attachment and layout.

| Stimulus | New redraw requests initiated by the object |
|---|---|
| Library calls `updateAllViews()` | 0 per call |
| One valid external data, style or visibility change | 1 per isolated change |
| Quiet period after processing, with no input or changes | 0 additional |
| Late event or timer after disposal | 0 and no work rescheduled |

- **Acceptance** — Meet each limit separately. Distinguish requested updates from rendered frames. Verify actual library frames when a visible change is expected. These are object counts, independent of page frame rate.
- **Evidence** — Object and version, stimulus sequence, counter before and after each step, idle duration, disposal trace and frame evidence where needed. Video alone cannot prove counts.

### A05-005 · Memory

*ADVISORY* — Repeat three equal series of opening and closing the same panel. Apply the same settling condition after each.

- **Acceptance** — Subscriptions return to baseline and memory stays within predefined tolerance.
- **Evidence** — Listener and connection counts and memory curve per series.

### A05-006 · Shared requests

*REQUIRED* — Compare one and three panels sharing a key on a local mock. Apply a predefined shutdown condition after the final consumer leaves.

- **Acceptance** — Evaluate per-key resource counts and final state separately against the sharing contract. Reference A04-002 `feed` for the remaining consumer.
- **Evidence** — Requests, consumers and connections per key, last departure time, waiting condition and resulting state.

### A05-007 · Long session

*ADVISORY* — Sample prices and interactions at a fixed event rate for the authorized duration. Compare start, middle and end.

- **Acceptance** — Stay within time and resource budgets. Never extrapolate a short run to 48 hours.
- **Evidence** — Actual duration, sampling interval, trend and interruptions.

## Handoff

Separate local measurements from visitor data. Leave incomparable duration or hardware rows open.

**Related areas** — [A04 architecture](A04-ARCHITECTURE.md) · [A06 reliability](A06-RELIABILITY.md) · [A08 testing](A08-TESTING.md)
