# E3c handoff — 0.6.2-dev.8

**Local implementation complete; live background/transparency verification pending by user choice.** F08 roles and diagnostic provenance are retained; duplicate background painting is deliberately unchanged. No Figma frame was created/changed. No public SDK/canonical/renderer/admission/reference/tolerance changes. Candidate remains `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`.

## Result and compatibility

One root-owned backgroundCapture v1 links existing root paint evidence, captures page backgrounds in order, records exact legacy selection/conversions and distinguishes the ZIP PNG request policy from unresolved template-canvas intent. It does not duplicate root paints across nodes or claim transparency. Page canvas is context, not automatic template-content authority. Safe unrecognized metadata is partial; no page paint resources are extracted.

Page backgrounds are read once per source traversal even when the legacy root SOLID wins. Unsafe/read failures block SOURCE_CAPTURE_FAILED with actionable SOURCE_BACKGROUND_CAPTURE_UNAVAILABLE and corrected retry. Invalid generated evidence blocks INVALID_SOURCE_CAPTURE. New evidence joins the publication fingerprint, so previously invisible page-background changes during resource/preview awaits reject stale publication. GRID blocking, terminal cleanup and all prior guards remain intact.

The historical root-SOLID → page-SOLID → null order, hidden-paint behavior, zero-opacity eligibility, three-decimal rounding, root appearance and every other projection stay unchanged. New root warnings identify root paint reuse, page-context fallback, collapsed stacks and rounding/opacity limitations; they do not fix F08 or certify compositing. Existing non-SOLID canvas info remains unchanged. The exact PNG SCALE 1 request now consumes its recorded policy; JSON still requests no preview and omitted options remain absent.

## Current-run verification

- Strict typecheck, **278 tests**, zero failures/skips: 48 focused E3c cases plus all 230 previous tests. Three preservation regressions failed on frozen dev.7 first; the translucent duplicate representation is retained as mechanism evidence, not a source-certified pixel result.
- Focused tests cover opaque/translucent/transparent/hidden/empty/mixed-root/multiple paints, page order/indices/precision, absent versus empty/unreadable, safe partial metadata, unsafe source/getters/serialization/cycles/depth, failure before extraction and corrected retry, corrupt schema/status/source/index/notes/role/value/conversion/policy records, non-root duplication, source changes during image/preview waits, detachment/read counts, exact preview settings, JSON no-preview, exact dev.7 projection/payload compatibility, JSON/ZIP equality and blocked serialization drift.
- All 28 retained E1.1 interruption records have zero subsequent calls, cleanup and successful retry. 24 cover current waits; four removed ZIP-size-await cases remain explicitly historical against dev.3. No old race coverage was discarded.
- **13 real headless Chromium production-HTML checks**, zero page errors, with current-controller messages over synthetic transport. Background warnings display, unreadable page capture clears stale output/blocks download/enables retry, then one actual dev.8 ZIP downloads with every member checked against controller bytes. Production HTML is unchanged. Chromium needed normal process permission; no approval rejection occurred. This is not a Figma-host, source-alpha or renderer pixel run.
- **13 current SDK samples** preserve background/layout/geometry/appearance/resource evidence: eight strict V1/V2 successes, five explicit unchanged negatives. Valid canonical scenes preserve root backgroundCapture as unmapped evidence. Invalid packages do not enter scene construction. Three E3a readback replays remain mock-host inputs; Edited/Resized still fail layout.value-outside-constraints. Four exact historical 0.6.1 source/strict packages remain valid. Public dev.8 admission blocks with SOURCE_EXPORTER_VERSION_UNSUPPORTED and **zero asset writes**.
- Portable direct-equivalent tests pass (four tests). Strict realistic-ZIP cannot start because exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is unavailable. No substitute or reference promotion occurred.
- The entire **4566-file dev.7 project/evidence snapshot** is frozen before changes, excluding dependencies. Original/stable builds, earlier snapshots/source receipts, dependencies/lock, protected renderer/audit hashes and tracked HEAD remain preserved. Original modular-build reproducibility remains unverified; this is the documented concatenated-source reconstruction.

Examples/commands/source locations/typing hashes and official API basis are retained in the evidence index. Defensive multiple/non-SOLID page cases exceed PageNode's currently documented single-SOLID background support and are synthetic coverage. Initial suite/focused logs retain intermediate checks; final tests.log is the full current result.

## Paired performance

| Input / action | Total ms dev.7 → dev.8 | Compact JSON bytes dev.7 → dev.8 | ZIP bytes dev.7 → dev.8 |
| --- | --- | --- | --- |
| background-translucent-root / generate | 61.08 → 46.21 | 133,421 → 135,722 | — → — |
| background-page-fallback / generate | 42.75 → 45.78 | 132,897 → 135,202 | — → — |
| background-metadata-ordered / generate | 40.88 → 40.83 | 133,421 → 136,051 | — → — |
| wrapped-layout-100 / generate | 369.62 → 366.60 | 1,424,535 → 1,426,669 | — → — |
| geometry-fractional / generate | 355.27 → 357.12 | 1,330,265 → 1,332,399 | — → — |
| geometry-nested-depth24 / generate | 95.95 → 97.39 | 345,096 → 347,230 | — → — |
| ordinary-10 / generate | 40.02 → 40.33 | 133,395 → 135,529 | — → — |
| ordinary-100 / generate | 328.30 → 328.14 | 1,229,145 → 1,231,279 | — → — |
| ordinary-1000 / generate | 3125.50 → 3155.88 | 12,270,345 → 12,272,479 | — → — |
| appearance-heavy-10 / generate | 157.57 → 156.44 | 518,598 → 520,732 | — → — |
| appearance-heavy-100 / generate | 1468.89 → 1465.97 | 5,081,238 → 5,083,372 | — → — |
| repeated-resources / generate | 332.82 → 334.04 | 1,376,101 → 1,378,235 | — → — |
| repeated-resources / generate-zip | 346.89 → 350.37 | 1,370,648 → 1,372,782 | 2409609 → 2413242 |
| repeated-paint-usages / generate | 409.63 → 411.88 | 1,920,341 → 1,922,475 | — → — |
| repeated-paint-usages / generate-zip | 430.47 → 433.26 | 1,898,388 → 1,900,522 | 3349549 → 3353182 |
| distinct-resources / generate | 108.18 → 109.85 | 455,521 → 457,655 | — → — |
| distinct-resources / generate-zip | 112.10 → 115.24 | 454,206 → 456,340 | 810281 → 813914 |
| large-resource-2MiB / generate | 435.45 → 436.40 | 2,823,781 → 2,825,915 | — → — |
| large-resource-2MiB / generate-zip | 597.53 → 591.71 | 27,584 → 29,718 | 2147056 → 2150689 |
| large-svg-200KiB / generate | 57.07 → 57.01 | 230,855 → 232,989 | — → — |
| large-svg-200KiB / generate-zip | 65.57 → 66.42 | 26,050 → 28,184 | 252573 → 256206 |

Twenty-one successful cases reuse existing scaling/resources/wrapping/fractional/nested cases plus three bounded background cases. Each producer/input/action uses alternating pairs, one warm-up discarded and five measured samples. Capture sums two traversals; explicit validation/digest/capture timings overlap total and must not be added. Heap values are process-wide/GC-sensitive, not peak Figma memory or real-host guarantees.

All successful cases assert two traversals, one root background record, no document scans/bindings, and unchanged image/SVG/font/preview calls. dev.8 page-background reads are exactly two; old dev.7 reads are zero when a root SOLID supplies canvas and two for page fallback. Both versions' GRID policy probe blocks after one traversal, with zero font/resource/preview work.

For the 1000-node mock, dev.7 → dev.8 is about **3.13s → 3.16s** and **12,270,345 → 12,272,479 compact JSON bytes**. The ordinary background extension/diagnostics add 2,134 bytes independent of node count. Repeated-resource ZIP grows 2,409,609 → 2,413,242 bytes with unchanged payloads. These observations do not erase earlier material capture/validation overhead or establish a speed guarantee. No broad optimization, dropped metadata, weakened validation or new concurrency was introduced. The asynchronous deadline still cannot interrupt synchronous capture work.

## Source status and next step

Live background/transparency/default PNG behavior and Figma-host page-failure/retry evidence remain **pending** for the user's real-template campaign. No new export series or fixture is requested. E3a's actual three-stage source ledger remains retained with its two later render-bound discrepancies and strict sizing negatives; E3b live layout/GRID checks are also pending. Do not rewrite old receipts or claim their version-specific replay verifiers freshly passed against dev.8; their exact historical states remain frozen.

Next scoped milestone: **E4a — consistent font requirements and explicit availability failures**. F08 painting correction and F04 geometry authority require separately reviewed source-led producer/SDK integration. E2a effects, optional imageTransform compatibility, typography/fields, material performance work and coordinated SDK admission remain independent gates. No SDK-ready/fidelity-certified 0.6.2 release is claimed.

Source SHA-256: `dc5befbbe9f1c7a268e393fc8750ac28d88ff1b03263b4d0ef934860e55179d6`.
Candidate code.js SHA-256: `fdcdb045c0961a17a40404851012d86782139abf7d3f6d699ceca1dc4a4c7482` (185716 bytes).

[Contract](e3c-contract.md) · [Evidence and commands](evidence/e3c/README.md)
