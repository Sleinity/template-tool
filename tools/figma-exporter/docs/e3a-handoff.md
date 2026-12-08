# E3a handoff — 0.6.2-dev.6

E3a local implementation is complete. Full-precision geometry and explicit coordinate-parent evidence now survive under per-node geometryCapture, with named conversions explaining unchanged legacy geometry. **Existing bounds/sizing/canvas/resource/field projections remain unchanged. E3a live exports remain pending.** Public SDK admission remains blocked. This is F04 preservation, not a downstream geometry fix.

## Result and compatibility

geometryCapture v1 separates local size/position/rotation, relative/absolute transforms, page bounding box, render bounds, fractional limits, source hierarchy and transform-parent context. Typed property records distinguish captured null, not-exposed and unavailable values. Safe copying does not execute nested getters/toJSON/functions; malformed/non-finite/unsafe source blocks SOURCE_CAPTURE_FAILED with actionable safe evidence. Zero-height lines and finite singular/skew/reflection matrices remain valid observations.

The reader caches known property/ancestor reads by source ID per traversal. GROUP/BOOLEAN_OPERATION ancestors are skipped for matrix references but retained as hierarchy evidence. PAGE/FRAME/COMPONENT/INSTANCE references are resolved; other container kinds explicitly warn as unverified. Selected roots retain their actual external container identity/topology and exposed absolute transform without exporting ancestor subtrees or synthesizing matrices. No matrix algebra or new geometry authority is introduced.

Existing geometry adapters consume detached values and retain page-box-first dimensions, origin subtraction, rounding and null fallback. Legacy conversion records link source observations to bounds/sizing/canvas/raw metadata; aggregated informational notes identify changed numeric projections. Source/ancestor/reparent changes participate in the fingerprint. Producer validation checks contract safety/reference closure/legacy conversions and actual targets; invalid generated evidence uses INVALID_SOURCE_CAPTURE. ZIP geometry drift fails RESOURCE_SERIALIZATION_FAILED. Existing terminal cleanup/retry, resource validation and preview guards remain intact.

Only producer version, geometryCapture and documented geometry diagnostics differ on healthy dev.5 comparisons. E2a appearanceCapture/rawFills, E2c resourceCapture, every existing node/field/resource projection and exact resource/preview bytes compare equal. Candidate manifest identity/path and production UI bytes stay unchanged. Source code is still the documented reconstructed concatenated producer, not recovered original modules.

## Current-run evidence

- Strict typecheck passes. **185 tests pass, zero fail/skip**, including 34 focused E3a tests and all 151 previous checks. Four F04 preservation regressions failed on frozen dev.5 first. Existing comparisons remove only the new extension; superseded historical wait/extraction assertions remain labeled.
- Geometry checks cover fractional local/page/render values and min/max; skipped/external/unverified context; zero/null/absent and singular/skew/reflection data; getters/non-finite/shape/accessor/toJSON/cycle inputs; corrupt values/status/paths/ancestry/scope/conversions/targets/canvas; metadata/external-transform/reparent changes during image and preview waits; detachment and exact read counts; JSON/actual ZIP equality; failure/no artifact/cleanup/retry; and dev.5 legacy/resource/preview equivalence.
- All 28 retained E1.1 interruptions have zero subsequent API/conversion calls and corrected retry. 24 exercise current waits; four removed ZIP-dimension awaits remain historical against dev.3. The old first-image-only assertion stays frozen dev.4 evidence.
- Ten real Chromium production-HTML checks pass with zero page errors. Actual current-controller geometry diagnostics display; unreadable geometry clears output, blocks download and enables retry. A corrected actual dev.6 ZIP download has every member compared against controller bytes. Transport/source inputs are synthetic; this is not a live Figma-plugin or renderer pixel run. Chromium required normal process permissions outside the filesystem sandbox; no approval rejection occurred. The initial browser attempt had no projection note because its source was integral; the retained final run uses an actual fractional geometry note.
- Current SDK normalization preserves geometryCapture/appearanceCapture/resourceCapture for eight current-controller packages. Five supported samples pass strict canonical V1/V2, including the geometry/resource example; scenes retain geometryCapture as unmapped provenance without authority. Three existing text/effect/optional-transform negatives remain identical with appearance/geometry captures removed. Resource/manifest/usage references resolve. Four exact historical 0.6.1 examples remain valid.
- Public loading/import rejects actual dev.6 with SOURCE_EXPORTER_VERSION_UNSUPPORTED and zero asset writes. No production SDK/canonical/renderer source, admitted version or visual owner changed.
- Portable tests pass using the direct Node equivalent. Strict realistic-ZIP lifecycle cannot start because the exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is missing. No substitute, reference registration/promotion or tolerance change occurred.
- Build is deterministic; original archive/members, stable build, all 1078 frozen dev.5 files, unchanged historical/live evidence, dependencies and protected renderer/audit identities are verified. Current actual Node version is recorded in verification.json/performance.json; TypeScript 5.9.3 and Figma typings 1.142.0 remain pinned.

Commands, examples, failure/browser/SDK/performance logs and hashes are in [the evidence index](evidence/e3a/README.md). Earlier pending source statements are historical; the preserved E2c live ledger closes its bounded three-stage source/package sequence. Its old replay scripts assume the original producer-project state, now preserved in before/, and are not rewritten or falsely reported as freshly passing against the changed dev.6 working tree.

## Performance observations and limits

| Input / action | Total ms dev.5 → dev.6 | Compact JSON bytes dev.5 → dev.6 | ZIP bytes dev.5 → dev.6 |
| --- | --- | --- | --- |
| geometry-fractional / generate | 45.54 → 216.46 | 199,179 → 866,100 | — → — |
| geometry-nested-depth24 / generate | 14.05 → 60.06 | 56,569 → 230,251 | — → — |
| ordinary-10 / generate | 6.00 → 22.93 | 22,259 → 83,320 | — → — |
| ordinary-100 / generate | 44.82 → 185.66 | 195,779 → 764,980 | — → — |
| ordinary-1000 / generate | 428.73 → 1783.62 | 1,939,079 → 7,631,080 | — → — |
| appearance-heavy-10 / generate | 119.32 → 137.31 | 407,461 → 468,523 | — → — |
| appearance-heavy-100 / generate | 1129.27 → 1299.31 | 4,047,871 → 4,617,073 | — → — |
| repeated-resources / generate | 47.05 → 183.74 | 342,734 → 911,936 | — → — |
| repeated-resources / generate-zip | 49.78 → 192.66 | 337,281 → 906,483 | 611958 → 1638959 |
| repeated-paint-usages / generate | 124.10 → 263.10 | 886,974 → 1,456,176 | — → — |
| repeated-paint-usages / generate-zip | 132.03 → 272.95 | 865,021 → 1,434,223 | 1551898 → 2578899 |
| distinct-resources / generate | 18.66 → 61.07 | 139,444 → 313,426 | — → — |
| distinct-resources / generate-zip | 20.63 → 66.09 | 138,129 → 312,111 | 259540 → 574081 |
| large-resource-2MiB / generate | 420.75 → 430.27 | 2,804,111 → 2,814,773 | — → — |
| large-resource-2MiB / generate-zip | 582.19 → 583.51 | 7,914 → 18,576 | 2112136 → 2131929 |
| large-svg-200KiB / generate | 47.10 → 50.66 | 211,191 → 221,850 | — → — |
| large-svg-200KiB / generate-zip | 58.00 → 61.16 | 6,386 → 17,045 | 217659 → 237449 |

Alternating paired Node-vm runs exclude compiler/runtime initialization, discard one warm-up pair and retain five samples per producer/input/action. All 17 rows assert two source traversals, no binding/document scans, equal image-byte/size/SVG/font API calls and at most two reads per captured property/ancestor per job. Source getter instrumentation is active only inside captureExportSource: the existing post-job UI selection refresh separately reads width/height and is intentionally excluded, not removed.

Geometry property wrappers, source/reference paths, conversion records and repeated strict validation have substantial CPU/payload costs. At 1000 nodes the mock total rises from about 0.43s to 1.78s and compact JSON from 1.94MB to 7.63MB. The repeated-resource ZIP also grows substantially even though payload/API calls do not. No metadata or validation was dropped to improve the numbers. The fractional and nested-ancestor cases retain per-property read/call evidence; nested ancestry lists incur representation growth even with cached host reads.

performance.json retains capture/digest/JSON serialization/stored-ZIP timings and process heap before/after/deltas. These are affected by JIT, GC and system contention, not peak memory or Figma-host guarantees. Synchronous work can delay timers; the existing asynchronous deadline cannot interrupt it. Performance optimization, large real-template/main-thread responsiveness and isolated peak memory remain explicit follow-up work. No hidden concurrency, readiness sleep or tolerance change was introduced.

## Single Figma fixture and remaining gates

[Open E3a Precise Geometry](https://www.figma.com/design/Tb4DXmBGjBDkJ9eoBQwFYO/Niels-s-AI-Playground?node-id=1315-29), root **1315:29**, page 1278:2 in file Tb4DXmBGjBDkJ9eoBQwFYO. Nine nodes cover fractional OUTSIDE stroke bounds, rotated Auto Layout/fractional min/max, grouped Boolean source children and a hidden zero-height line. Source readback and one inspected screenshot are retained. All earlier fixtures remain unchanged; no image/font/effect assets or extra fixture corpus were added.

Next user action: reload dev.6 and export **Baseline** from this selected frame. Retain it before the [documented edits/resizing](evidence/e3a/figma-preparation/README.md). No Edited/Resized mutation or real dev.6 export has occurred. The source readback already shows local 100.25×50.75 versus rotated page-box dimensions, but connector preparation cannot certify the plugin's capture or renderer behavior.

E3b advanced layout, E3c background roles, E2a effects, optional-transform compatibility, capture/resource performance, typography/other audited families and coordinated geometry-authority/SDK admission remain separate. F04's legacy consumer geometry inaccuracies are intentionally retained and diagnosed; no fidelity-certified release is claimed.

Candidate manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`.
Source SHA-256: `3b9208f4b4930964141e3777b0a748d7021e68c5fbdf50e23607b5f910330ccc`.
Candidate code.js SHA-256: `9a4deb62dc59c8b09ecf81af48d0c7b4622506b2fba03b087139415e5490127d` (159189 bytes).
