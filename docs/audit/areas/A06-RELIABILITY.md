# A06 · Reliability

**0xViz Launch Master Audit · v0.6**

[Area index](../README.md) · [Build the checklist](../process/02-CHECKLIST-DEVELOPMENT.md) · [Authority](../foundation/AGENT-RULES.md) · [Evaluation](../foundation/EVALUATION.md)

## Preparation

Use a dedicated profile with synthetic workspaces A and B, notes A-1 and B-1, two tabs and a controllable local stream. Start with `src/market/directKlineStream.ts`, `src/lib/appBackup.ts` and `src/lib/workspaceStorage.ts`. Define status deadlines first. Simulate failures locally. Leave production networking unchanged. A06-009 and A06-010 are mandatory for supported launch paths.

**References** — [MDN Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)

## Checks

Use a separate row for each independently observable condition. Confirm applicability and classification against the approved scope.

### A06-001 · Interrupted stream

*REQUIRED* — Pause the controlled stream after the first price. Watch last event time and panel state.

- **Acceptance** — Stale data becomes distinguishable from live data by the deadline.
- **Evidence** — Elapsed time to status change.

### A06-002 · Reconnect

*REQUIRED* — Define each path’s history guarantee, available window and recovery deadline. Use closed minute candles T0–T3. Disconnect after T0, miss T1 and T2, then replay T0 followed by T3.

- When history supplies T1 and T2 and backfill is promised, require T0 through T3 in order exactly once with reference OHLC and volumes by the deadline. A gap label alone is insufficient.
- Repeat without history. Keep gaps or coverage limits visible when new prices arrive. Never present synthetic replacements as trades.

- **Acceptance** — Decide backfill, gap visibility and deduplication separately. Replaying T0 cannot increase volume. Avoid assuming undefined provider guarantees.
- **Evidence** — Stream and history inputs, disconnect and return times, expected and actual sequence, occurrences and volumes by time, delay and visible state. Link freshness to A06-001.

### A06-003 · Partial outage

*REQUIRED* — Disable historical liquidations in a local mock while candles continue.

- **Acceptance** — The core chart remains usable. Missing history is distinguishable from zero.
- **Evidence** — State by panel.

### A06-004 · Tab isolation

*REQUIRED* — Edit A-1 in tab one while tab two shows B. Reopen both workspaces.

- **Acceptance** — Only A changes. B-1 survives.
- **Evidence** — Synthetic before and after table.

### A06-005 · Rejected storage

*REQUIRED* — Simulate access denial and quota exhaustion separately in a dedicated fixture. Attempt separate saves of a note and layout, then restore access. Never fill or clear real storage.

- **Acceptance** — Failure is visible without false success. Prior records and unsaved text survive. Retry works in the correct workspace after recovery.
- **Evidence** — Error class, warning, preserved record and value read after retry.

### A06-006 · Backup recovery

*REQUIRED* — Restore a sample note, layout and drawing in a second clean profile. Reload.

- **Acceptance** — Included records return to the correct workspaces and panels.
- **Evidence** — Field-level differences.

### A06-007 · Legacy and invalid records

*REQUIRED* — Open a documented legacy format and an unsupported synthetic record in separate profiles.

- **Acceptance** — Valid legacy data migrates once. Unreadable content is never silently destroyed.
- **Evidence** — State after two loads and recovery route.

### A06-008 · Panel failure

*ADVISORY* — Simulate one panel read failure and use an adjacent notes panel.

- **Acceptance** — The neighbor works and users can identify the failed action.
- **Evidence** — Both panel states.

### A06-009 · Wallet switches and isolation

*REQUIRED* — Separate supported Hyperliquid and Lighter paths. Use three synthetic accounts A, B and C with unique trades, two distinct Perp Charts and fixed market data.

1. Select A and C respectively. Delay the next A response. Keep C on panel two throughout.
2. Switch the first to B. Record account and markers during loading, after B and when delayed A arrives.
3. Test removal, invalid address, valid empty account and data failure separately. Repeat across providers where supported.
4. Reopen and compare panel two and documented persistence.

- **Acceptance** — No cross-account attribution or stale response takeover. Removal clears the old markers. Failures differ from empty results. Panel two retains selection and data.
- **Evidence** — Panel and synthetic account IDs, provider, request and response order, marker IDs at each stage and reopen outcome. See A07-010 for numerical accuracy.

### A06-010 · Browser lifecycle and session recovery

*REQUIRED* — For A08-008 conditions prepare a synthetic note, layout, live and time-based panels. Set duration, freshness signal and recovery limit before each case.

| Case | Method | Acceptance |
|---|---|---|
| Background | Cross a time boundary with the stream running in a background tab, then return. | Clock and round catch up. Stale data stays distinguishable until refreshed. |
| Sleep and wake | Use authorized device evidence or observe a permitted wake. | Workspace and selections survive. Stream recovers or signals interruption. Apply A06-002 for missed or repeated events. |
| Long session | Switch panels and observe an interruption and recovery. Compare early, middle and late states. | Notes and layout survive. Stale subscriptions never take over and shared feeds stay unique. |
| Storage pressure | Continue A06-005, restore storage, retry and reopen. | Last successful save returns to the intended workspace and instance. |

- **Acceptance** — Judge each condition separately. A tab switch cannot stand in for device sleep. Leave required rows `UNVERIFIED` when permission, hardware or duration is missing.
- **Evidence** — Device or simulation, browser and OS versions, actual duration, timestamps, first fresh value, duplicate count and before and after state. Reuse A05-007 evidence where appropriate.

## Handoff

Report durations, lost and duplicate records and residual effects separately.

**Related areas** — [A02 privacy and personal exposure](A02-PRIVACY-AND-PERSONAL-EXPOSURE.md) · [A07 data integrity](A07-DATA-INTEGRITY.md) · [A09 usability and accessibility](A09-UI-UX.md)
