# Adaptive Layout — AL1–AL7

Status: user approved the in-chat Adaptive Layout Lab and architecture. AL1 initial source audit / AL2a pure candidate. Baseline preview.219, b73688ebb472fdd4a6a471f5fbb1a3fcc94d001b. Zen 1.24.2b / Sine 2.3.3. No installed runtime changes.

## Contract and ownership

Keep central Home, at most two physical tab rows, measured width rather than a four-tab or orientation limit. Preserve native identity, atomic Split groups, existing preferences and logical side provenance. Automatic keeps its single plus; Manual keeps both plus controls. In Manual the row containing Home holds a center-out prefix, the other row an outer suffix with plus at the logical outer end even when above Home. This is an extension of the approved mirror contract, not an activation of Manual. Automatic shared lower lane retains native order when Home is above; Manual uses separate lower lanes if both sides overflow, full-width if one does. When Home is below, lower lanes flank Home and top shares the measured interval. OP-023: no Automatic orphan plus-only row; try single-row icon or meaningful Home row, otherwise fail closed. Manual plus-only remains valid under ML1.

- geometry.js.part centerToolbar reads native controls and atomic widths, calls restingToolbarBudget / planAdaptiveTabRows, reclaims address width, calls applyStripPartition, sets dimensions, schedules height/contour and scroll. Compact allocation caps two ordinary slots per side, skips groups, can set hasSecondRow for plus alone. This is a source possibility for OP-023, not proof of the exact laptop cause.
- strip-order.js.part normalizes Auto to three fixed regions, publishes verified committed projection; flat recovery/invalidation remain authoritative. CSS places plus outside lane DOM; Home is not currently a movable projection region. Pure arithmetic alone cannot implement Home transfer.
- Manual ML1–ML3 staged, not installed; coordinate with [Manual Mirror Layout](manual-mirror-layout.md). No side persistence or native search edits. Preserve Elastic Chain single-row acceptance; multi-row is a separate gate.
- Reject a new independent observer/controller, and reject deleting only the four-slot limit while retaining the address reservation and fixed topology. Extend the existing renderer/coordinator and pure contract. Candidate isolated from parallel owner edits; integrate at cutover and remove superseded path.

## AL2a

src/algorithms/responsive-tab-rows.mjs receives measured top/bottom intervals, center, widths, explicit sides, Home/control sizes, gap and previous committed Home row. Output: exact unit/control membership, visual order, row/side, capacity/used width, scrollability, Home row/width, reason and counts, or unavailable. Top uses independent measured halves; bottom enumerates outer suffix sizes using prefix sums and monotone right limit. No DOM, native write, timer or observer. Hysteresis candidate: enter lower Home at two additional fully visible tabs, remain at one, except infeasible upper geometry. Prefer full island; icon only when avoiding unnecessary row or fallback. Actual selection reveal, clipping, address budget and CSS placement are later gates. Thresholds experimental.

Nine fixture bodies PASS in isolated JS before publication; matrix, conservation, side provenance, atomic groups, plus uniqueness, capacity, impossible geometry. Canonical Node/CI and real Zen are separate gates. No runtime/build/version change.

| Stage | Exit |
|---|---|
| AL1 | Source path and contract pinned; complete cross-consumer audit before cutover |
| AL2 | Pure common plan, independent challenge, address budgeting and structural signature integration |
| AL3 | Existing committed projection and renderer, original Home, CSS, controls, height/contour and focus |
| AL4 | Existing Center Motion/Elastic Chain/Workspace/Startup handoff; no animation backlog |
| AL5 | Bunny, Split, hover, address and scroll use committed physical regions; existing gesture leases and replay |
| AL6 | Bounded diagnostics, build/parser/Node CI, adversarial tests and matched performance |
| AL7 | Real Zen resize, portrait/mixed DPI, few/many tabs, OP-023, Home, drag, startup/workspace, reload/disable |

Next: AL2a independent review, address budget and placement signature. No user test before runtime candidate.

## AL2b — independent challenge and joint address budget

AL2a canonical [CI](https://github.com/NoctHarborStudio/zen-oneplane-horizontal-tabs/actions/runs/46122560901) PASS. Baseline preview.220 f77f58ddb04ba9c71a4694682d7b61241d6f8d78; retain parallel span instrumentation, bookmark provenance and Manual logical gap placement. Geometry still reserves two cards per side and the installed CSS still uses fixed Home/plus placement; do not claim runtime cutover.

- Review identified a scroll admission gap: a viewport could admit a narrow first unit but never expose the wider trailing plus. Require a plus-sized viewport whenever it owns a plus, without splitting oversized groups. Clamp the split of the lower interval to measured bounds; no phantom capacity. Automatic merged overflow uses a native-index linear pass, not a sort. Add a non-vacuous exact hysteresis witness (21 right-side units, 748 CSS px; 12 vs 13 visible).
- Extend the same source-only planner with a joint address candidate. Top interval excludes fixed controls, drag/hover reserves and lane padding, but includes collapsed address extent; actual margins are separate. Compare preferred width and 70% compact width; retain preferred unless compaction removes a row, restores full Home without losing visible tabs, or gains at least two visible tabs without degrading Home/control visibility. Minimum width is fallback only. Hidden address has zero extent. The selected plan is produced from the same input; no fixed four-slot budget, binary-search monotonicity assumption or feedback loop. Percent and gain remain provisional UX parameters, not preferences or native evidence.
- Structural equality includes mode, Home row/width, side provenance, ordered region/slot identities (including both plus tokens), second-row flag and scroll admission, not spare capacity/center coordinates. At runtime re-read measured address CSS width and actual margins after writes; replan with that measurement and validate current order/phase before publishing. Do not reuse speculative plan on mismatch or freeze the UI in an endless retry. Existing geometry coordinator and diagnostics own reconciliation. Address expand/cascade and flat/native fallback remain existing owners. Manual drop must consume logical center-out gaps, never physical row position as side authority.
- 18 source-backed fixture bodies passed in isolated JS, including previous matrix and new address, exact hysteresis, bounds and scroll admission tests. Canonical CI and native testing separate. No installed runtime or version change. Next AL2c: explicit physical regions/coordinate contract and consumer audit (CSS/strip placement/hover/drag/Center Motion); only then AL3 renderer cutover.
