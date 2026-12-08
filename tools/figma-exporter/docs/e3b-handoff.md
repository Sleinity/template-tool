# E3b handoff — 0.6.2-dev.7

**Local implementation complete; live advanced-layout certification pending by user choice.** F09 preservation and GRID publication blocking are implemented. No Figma frame was created/modified, public SDK admitted version changed, canonical/renderer behavior changed or reference/tolerance promoted. Candidate manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`.

## Result and compatibility

layoutCapture v1 retains 36 typed container/participation/GRID properties with captured/not-exposed/not-applicable statuses, exact values, safe external direct-parent mode context, geometry references and named projection limitations. Unreadable/unsafe/malformed source blocks SOURCE_CAPTURE_FAILED with SOURCE_LAYOUT_CAPTURE_UNAVAILABLE; invalid generated evidence blocks INVALID_SOURCE_CAPTURE. Inactive new getters are not invoked; existing raw source fields retain population rules. Counter-axis spacing nullable type and pinned SPACE_EVENLY/SPACE_AROUND values were checked explicitly. No inference, guide-grid capture or binding lookup was added.

The layout reader/cache supplies layout normalization, sizing participation, positioning, raw extensions, diagnostics and appearance clipping. The read-count regression caught the previous second clipsContent read and the current path reuses capture. Source metadata/actual-parent changes and GRID introduced during awaits cannot publish stale results. Two successful traversals; initial GRID failure uses one.

Every exported GRID/unrecognized layout container, including hidden ones, blocks JSON/ZIP before extraction/fonts/preview with UNSUPPORTED_SOURCE_LAYOUT and per-container SOURCE_LAYOUT_UNSUPPORTED diagnostics containing safe capture evidence. All GRID containers are collected; source capture errors remain fail-fast. External GRID alone does not block a standalone selected root. Policy repeats at assembly, independently from capture validation. Existing UI handles failed status/cleared output/retry without new product workflow.

Non-GRID layout/positioning/sizing/bounds/canvas/fields, appearanceCapture/rawFills, geometryCapture, resourceCapture, exact assets/preview bytes and manifest/UI identity remain equivalent to dev.6. Only producer version, layoutCapture and documented warnings differ. New evidence has no semantic authority. Current SDK normalization retains it unchanged and valid scenes retain it as unmapped provenance. GRID is inspected as failed-job evidence, not admitted as a downloadable package.

## Current-run checks and limits

- **230 tests pass**, zero failures/skips; 45 focused E3b cases added to the retained 185 checks. Five F09 assertions fail on frozen dev.6 first. Strict typecheck passes. Deterministic candidate builds and preservation checks pass.
- Focused coverage includes track order/types/optional values, cell anchors/spans/alignment, inactive/absent/nullable states, signed precision, wrapping/stacking/stroke metadata, unsupported modes, hidden/nested/multiple GRID failures, zero extraction work, one terminal failure/no artifact/cleanup/corrected retry, safe copy/getters/cycles/depth, generated corruption, assembly gate bypass, JSON/ZIP equality, serialization drift, detachment/read counts and metadata/parent/GRID changes during image/preview awaits.
- All 28 E1.1 interrupted outcomes retain zero subsequent calls and successful retry/cleanup. 24 exercise current waits; four removed ZIP-size-await cases remain historical against dev.3. Historical baseline checks remain explicitly labeled.
- **12 real headless Chromium checks** run against unchanged production HTML with synthetic transport/current controller messages: warnings, GRID/capture failure, stale output clearing, no blocked downloads, retry and one successful actual dev.7 ZIP download with every member checked against controller bytes. Zero page errors. Normal process permission was needed for Chromium; no approval rejection occurred. This is not a Figma-host or renderer pixel run.
- **12 current SDK sample packages** preserve layout/geometry/appearance/resource evidence: seven strict V1/V2 successes and five explicit negatives. Valid scenes retain layoutCapture unmapped. The three E3a geometry snapshot replays are mock-host inputs, not new live exports; Edited/Resized still reject layout.value-outside-constraints for fixed heights 113/131 versus max 92. Four exact historical 0.6.1 source/strict examples remain valid. Public dev.7 import blocks SOURCE_EXPORTER_VERSION_UNSUPPORTED with **zero asset writes**.
- Portable suite passes via direct equivalent. Strict realistic-ZIP cannot start because `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is missing. No similar fixture was substituted.
- Frozen dev.6 contains **2259 exact files**, including all E3a live receipts and historical snapshots. Existing dependencies/lock, stable/original build, protected renderer/audit files and tracked HEAD remain unchanged. Historical E3a verifiers assume their original project state; do not falsely claim fresh replay against modified dev.7 or rewrite old receipts.

Initial logs remain retained: a root-directory test command could not resolve project typings and was rerun correctly from the plugin directory; early focused retry mocks needed real parent links after replacing their children; instrumentation found the clipping reread. Final logs supersede these attempts. Static API review added nullable spacing and both newer primary-alignment enums before the final build/test/browser/SDK/performance evidence.

## Paired performance

| Input / action | Total ms dev.6 → dev.7 | Compact JSON bytes dev.6 → dev.7 | ZIP bytes dev.6 → dev.7 |
| --- | --- | --- | --- |
| wrapped-layout-100 / generate | 189.12 → 366.27 | 771,380 → 1,424,535 | — → — |
| geometry-fractional / generate | 210.55 → 356.34 | 866,100 → 1,330,265 | — → — |
| geometry-nested-depth24 / generate | 58.72 → 96.40 | 230,251 → 345,096 | — → — |
| ordinary-10 / generate | 23.31 → 38.51 | 83,320 → 133,395 | — → — |
| ordinary-100 / generate | 182.00 → 326.92 | 764,980 → 1,229,145 | — → — |
| ordinary-1000 / generate | 1750.59 → 3149.80 | 7,631,080 → 12,270,345 | — → — |
| appearance-heavy-10 / generate | 138.39 → 156.05 | 468,523 → 518,598 | — → — |
| appearance-heavy-100 / generate | 1277.66 → 1419.99 | 4,617,073 → 5,081,238 | — → — |
| repeated-resources / generate | 187.17 → 333.61 | 911,936 → 1,376,101 | — → — |
| repeated-resources / generate-zip | 199.28 → 346.38 | 906,483 → 1,370,648 | 1638959 → 2409609 |
| repeated-paint-usages / generate | 263.41 → 407.94 | 1,456,176 → 1,920,341 | — → — |
| repeated-paint-usages / generate-zip | 288.77 → 437.90 | 1,434,223 → 1,898,388 | 2578899 → 3349549 |
| distinct-resources / generate | 63.15 → 108.05 | 313,426 → 455,521 | — → — |
| distinct-resources / generate-zip | 66.00 → 113.67 | 312,111 → 454,206 | 574081 → 810281 |
| large-resource-2MiB / generate | 445.72 → 449.26 | 2,814,773 → 2,823,781 | — → — |
| large-resource-2MiB / generate-zip | 594.59 → 595.81 | 18,576 → 27,584 | 2131929 → 2147056 |
| large-svg-200KiB / generate | 53.20 → 55.41 | 221,850 → 230,855 | — → — |
| large-svg-200KiB / generate-zip | 62.37 → 66.27 | 17,045 → 26,050 | 237449 → 252573 |

Eighteen successful cases reuse prior scaling/resource/fractional/nested probes and add wrapped layout. Alternating pairs exclude VM/compiler initialization, discard one warm-up pair and retain five samples per producer/input/action. All assert two traversals, no scans/bindings, equal resource/font calls and at most two reads per captured property per job. The separate GRID case intentionally changes old successful export to new failure: median about 3.56ms → 1.64ms, traversals 2 → 1, font calls 1 → 0, no resource/preview calls for dev.7.

Overhead remains material: ordinary 1000-node JSON grows **7,631,080 → 12,270,345 bytes**, total about **1.75s → 3.15s**. Wrapped-100 grows about 189ms → 366ms and 0.77MB → 1.42MB. Repeated-resource ZIP grows 1,638,959 → 2,409,609 bytes despite unchanged payload/API calls. Large binary resource cases change little compared with metadata-heavy cases. No metadata/checks were removed or concurrency introduced to improve the figures.

performance.json includes capture, explicit validation, JSON/stored-ZIP serialization, digest cost and process heap before/after/delta. These timings overlap total; do not add them together. Heap observations are GC/JIT/process-sensitive, not peak memory or Figma-host guarantees. The synchronous phase cannot be interrupted by the asynchronous deadline. Capture/validation/representation optimization and real-host responsiveness remain release follow-up work.

## Source status, hashes and next step

Live E3b advanced-layout and GRID failure/retry evidence is **pending**, deferred to the user's real-template campaign. No fixture collection is added. E3a's actual Baseline/Edited/Resized ledger remains preserved: two later Resized render-bound mismatches and the canonical sizing conflicts remain explicit; this milestone certifies no geometry authority or universal source fidelity.

Next scoped milestone: **E3c background roles**. Later geometry-authority/admission work must correct the page-box/local-limit contradiction without clamping or weakening canonical validation. E2a effects, optional image-transform compatibility, typography/fields and material performance overhead remain independent gates.

Source SHA-256: `5a65b358d5d6487bdfe13320ab6927416d402139b509a07e4fb1e99fbd4bfeb1`.
Candidate code.js SHA-256: `f1aa0f365ea7b50847dc0477023dc4730ce7409c4bec1496e49940bbf3c8ce9c` (175096 bytes).

See [contract](e3b-contract.md), [evidence/commands](evidence/e3b/README.md), api-audit.json and verification.json for exact source/build/SDK/protected identities and current-run results.
