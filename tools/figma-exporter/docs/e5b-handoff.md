# E5b handoff — 0.6.2-rc.2

Current candidate implements the approved axis-aligned source-geometry migration and fractional PNG viewport policy in an unpublished SDK build. Release/source certification remains **NO-GO**. Read [the contract](e5b-contract.md), [ADR 0100](../../../docs/renderer-fidelity/decisions/0100-rc2-axis-aligned-geometry-and-png-viewport.md) and [current evidence](evidence/e5b/README.md). The final generated verification ledger records current-run acceptance and hashes.

Import manifest remains `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`. Relaunch the existing development plugin. RC.1 source/build, original archives, stable 0.6.1, SDK distributions and all historical/source receipts remain frozen or hash-referenced. The three supplied real RC.1 baselines remain exact originals; this milestone has not received real RC.2 exports or changed any Figma node.

## Authority and failure behavior

The producer changes only its version; raw geometry fields remain legacy projections and precise geometryCapture v1 remains intact. Exact RC.2 source normalization validates capture shape/hierarchy and original target consistency, then chooses one package-wide axis-aligned-local projection or retains complete legacy geometry. No per-node hybrid. Unsupported rotations/reflections/scales/skews/singular/unresolved contexts warn SOURCE_GEOMETRY_LEGACY_FALLBACK. Malformed/unsafe capture blocks SOURCE_PRODUCER_CONTRACT_INVALID before asset writes. Existing strict canonical negatives are never clamped or bypassed.

Eligible canonical boxes derive from local rectangles and captured absolute transforms. Direct-parent origins use inverse exported-parent absolute transform × child absolute transform, so GROUP/BOOLEAN parents are not composed as Figma containers. Exact FIXED dimensions, limits, nullable constraints and root logical dimensions survive. HUG/FILL modes remain unchanged. Source bounding/render boxes and original producer conversions are retained as separate evidence.

Root extensions.geometryNormalization (`figma-geometry-normalization-v1`) records immutable import history, selected projections, source paths and fallback reasons. Scene properties retain normalized, original and current-canonical candidates. Canonical edits/reset/reload win over imported history; explicit null clears RC.2 limits in scene/resolved/live consumers. No runtime source reprojection or extra visual owner. Other capture families remain observational; geometryCapture is not wholesale marked mapped.

RC.2 PNG separates exact logical CSS content from ceil-sized integer SVG/raster viewports at ratio 1. The html-to-image clone receives logical CSS width/height after viewport options, avoiding content scaling. Public result dimensions reflect actual pixels. The existing canvas-only helper declaration/output and older-version capture behavior remain unchanged. Font/media decode, revision-bound raster warmup, settlement and post-capture publication checks remain mandatory. F08 background ownership/alpha behavior is deliberately unchanged.

## Evidence boundaries

Current logs distinguish unit/native tests, synthetic actual-controller packages, actual browser rendering and retained real source packages. Prospective RC.2 probes derived from RC.1 data are explicitly synthetic. Seven exact 0.6.1/RC.1 packages are compared against frozen SDK source, including canonical packages, scene graphs and complete resolved trees. Public API/schema/persistence contracts, source IDs/order, field semantics, resource bytes and existing rendering capabilities remain intact.

The browser harness exercises a fractional canvas, one-pixel marker, native SOLID owner, real decoded PNG bytes, replacement/reset, save/reload, canonical resize, stale capture and Family persistence with external HTTP blocked. It does not certify source fonts/Figma pixels. Its initial missing-imageTransform paint hit the known strict optional-transform incompatibility; supported test input supplies the matrix. The production incompatibility remains explicit and unfixed.

Historical E3a rotated Baseline/Edited/Resized captures stay on legacy geometry in geometry-only probes, including the two strict sizing negatives. E3a’s two retained render-bound discrepancies also remain unresolved. Real-template source/visual/edit/resize/PNG qualification, transformed geometry, background ownership, effects, optional-transform compatibility, and remaining release hardening remain separate. Missing original Matrix 2 and exact historical Carrousel are not silently replaced by Car or mocks.

## Current-run results

The producer suite passes **586 tests**, including **48 focused E5b cases**; three preservation/admission/PNG regressions fail against the frozen SDK first. Producer and Core/Browser/React type checks, deterministic producer builds, sequential SDK builds, API declaration, package boundary/release and archive checks pass. Current production HTML passes 16 synthetic-message browser checks; the actual SDK passes 10 browser lifecycle checks with 10 PNG downloads and no page errors/external HTTP. Direct SDK samples remain 14/22 strict V1 and 12/22 strict V2 successes; retained unsupported/text/sizing cases remain explicit negatives. Seven old packages have exact canonical, scene, complete resolved-tree and source diagnostic parity with the frozen SDK.

Portable tests pass using the direct installed Node command. Strict realistic-ZIP and full historical fidelity/appearance comparison are blocked by the exact missing Carrousel archive; scene/settlement comparisons consequently lack a current capture run. Historical exact-font, core routing, vertical text trim, layout scenarios and primitive browser regressions pass. Two older harnesses remain failed: media replacement selects two `Top image` inputs, and mask scenarios time out waiting for `package-editor-panel`. These failures are retained as open historical harness gates, not passed or source-certified scenarios. The initial sandbox-only localhost failures are retained separately from the retried browser results.

No current source certification or all-surface golden equivalence is inferred from these checks. Full hashes, command outcomes and precise limitations are retained in the generated verification ledger and logs.

## Acceptance and next source work

The evidence ledger records exact commands, current type/full/focused/browser checks, deterministic builds, source/build hashes, package API/boundary/archive checks, compatibility and timing observations. Portable/strict ZIP and guarded renderer/scene/settlement failures are recorded precisely; missing exact dependencies are not passed gates. No reference promotion or publication is authorized.

Later source acceptance should reuse an existing template, including a fractional root resize, retaining fresh RC.2 Baseline → Edited → Resized exports before progressing. Do not relabel the RC.1 ZIPs. No new fixture corpus or new source mutation is requested by this local implementation handoff. Roadmap Step 6 remains open for background ownership and transformed geometry.

## Performance observations

Seven exact older-package import medians remain within 10 percent of frozen SDK source (candidate/baseline ratios 0.839–1.093). This is a bounded regression observation, not a general speedup claim. The producer source is version-only; all nine paired scaling/resource actions retain two source traversals, unchanged resource/font/preview/segment calls, no scans/bindings and identical package sizes. Detailed capture/validation/digest/serialization/heap samples remain in the ledger.

| Nodes | Source load RC.1 → RC.2 | Scene projection RC.1 → RC.2 | JSON growth |
| --- | --- | --- | --- |
| 101 | 37.2 → 46.7 ms | 21.6 → 36.8 ms | 10.8% |
| 1001 | 412.2 → 491.7 ms | 242.3 → 368.2 ms | 10.8% |

These explicitly version-converted axis-aligned scaling inputs retain complete evidence. New RC.2 geometry validation/history/provenance has material source/scene cost; broader optimization remains a release-hardening gate. Timings are separate, overlapping operations, not additive latency. Heap is GC-sensitive/process-wide and not peak Figma memory. Producer time is synthetic, not Figma-host responsiveness.
