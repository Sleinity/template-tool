# E3a — Precise geometry capture and coordinate provenance

Status: proposed implementation plan, 2026-10-23. Target producer: **0.6.2-dev.6**. This document authorizes no code, schema, renderer, admission or Figma changes by itself.

## Context and objective

Continue the [audit roadmap](../../../docs/architecture/exporter-source-audit.md), next bounded step **E3a / F04**. E2c's [Baseline → Edited → Resized ledger](evidence/e2c-live/SUMMARY.md) now verifies the single five-sample source/package fixture. Earlier handoff/guidance statements that these exports were pending are historical. E2a effects and broader template/failure/race certification remain open; they do not become implied successes through E2c.

Current code still derives bounds by subtracting page bounding-box origins, chooses page-box dimensions ahead of local dimensions for fixed sizing, and rounds fixed/min/max/canvas sizes. Raw relativeTransform and rotation survive, but full local dimensions, absoluteTransform, render bounds and the transform's actual reference parent are missing. Successful strict validation does not repair these competing geometry observations.

**Objective:** retain detached, full-precision geometry and explicit coordinate references before changing geometry authority. Make every existing geometry conversion traceable. This milestone completes the preservation foundation for F04; it deliberately leaves its legacy projection inaccuracies in place for a later source-led consumer migration.

## Scope, non-goals and invariants

Scope: typed geometry capture, coordinate-reference provenance, legacy geometry conversion records, publication guards, producer validation, focused tests, and one compact real Figma fixture.

Non-goals: changing bounds/sizing/canvas values or renderer pixels; new canonical/public SDK types or schemas; SDK admission; GRID/advanced Auto Layout (E3b); background-role changes (E3c); rich text/fonts/fields; primitive paths/arcs/boolean rendering; masks/compositing/effects; optional imageTransform cleanup; extraction redesign, broad modularization or performance optimization.

Preserve stable 0.6.1, every development snapshot/archive/live receipt, approved references, dependencies and existing worktree changes. Keep E2a appearanceCapture/rawFills, E2b exact byte identity/integrity and E2c resourceCapture v2 unchanged. Keep existing first-image/resource-placement adapters, preview requirements, UI protocol, cancellation/deadline/cleanup/retry and exactly two successful source traversals. Newly preserved metadata remains observational and unmapped; it gains no visual authority. Strict canonical validation remains unchanged.

## 1. Freeze and reproduce before implementation

1. Snapshot current dev.5 source/build/tests/contracts/evidence, including all three E2c exports; exclude dependencies and the new snapshot directory. Record source/build/member hashes and tracked/untracked state. Preserve the original modular-build reconstruction limit.
2. Trace current readBounds/getDim/readSizing/getCanvasDim, raw extension reads, asset rendered-size adapters, image-field aspect ratios, source capture/fingerprint, normalizer and scene provenance. Record exact locations in the implementation evidence.
3. Convert F04 into focused regressions using the existing harness: local 100.25×50.75 versus a rotated page box; fractional fixed/min/max/canvas values; a child beneath GROUP/BOOLEAN_OPERATION; a selected root with an external containing frame.
4. Establish failing preservation assertions on frozen dev.5. Separately pin the existing rounded/page-box projections as compatibility expectations; do not make the old producer fail a new rendering assertion it was never meant to satisfy.
5. Verify official API assumptions against pinned Figma typings 1.142.0. Record discrepancies and unsupported container kinds explicitly rather than inventing coordinate semantics.

## 2. Proposed isolated producer contract

Add per-node `extensions.figma.geometryCapture`, schemaVersion **figma-geometry-capture-v1**. Do not change any existing package field's meaning.

| Part | Required evidence |
| --- | --- |
| Source identity | Source node ID/type and actual Figma direct parent ID/type; distinguish this from the exported parentId, especially for selected roots |
| Local values | width, height, x, y, rotation at source precision |
| Transforms | Exact 2×3 relativeTransform and absoluteTransform, with explicit coordinate labels |
| Page observations | absoluteBoundingBox and absoluteRenderBounds as separate nullable records |
| Limits | minWidth/maxWidth/minHeight/maxHeight, preserving null versus absent |
| Transform reference | Resolved/unresolved status, containing-parent ID/type, exported/external scope, skipped GROUP/BOOLEAN_OPERATION ancestry, reason when unresolved |
| Legacy projection | Ordered conversion records linking source evidence paths to existing bounds/sizing/canvas/raw-extension targets and the operation used |

Use a fixed property map rather than copying a live node. Each source property records sourcePath plus:

- `captured` with its detached value, including legitimate null;
- `not-exposed` with no invented value;
- `unavailable` with a safe reason when an exposed property cannot be read or represented.

width/height and min/max are node-local; x/y and relativeTransform use the named containing-parent coordinates; absoluteTransform/page bounds/render bounds use page coordinates. Nullable page/render bounds do not mean zero geometry. Zero-height LINEs are valid. Preserve finite singular/skew/reflection matrices as evidence; do not reject them merely because a future renderer cannot use them.

Read only the listed host properties through typed adapters, once per node per source traversal. Reject unexpected nested accessors/custom serialization/functions, malformed matrices/rectangles, non-finite numbers and unsafe metadata; never round, clamp, stringify invalid numbers or synthesize identity/zero transforms inside captured evidence. Existing safe value-copy helpers may be reused without broadening them into arbitrary node serialization.

### Coordinate-reference rules

Record direct hierarchy separately from the matrix reference hierarchy. Figma documents that relativeTransform bypasses GROUP and BOOLEAN_OPERATION parents; it also documents local dimensions separately from transforms. See [relativeTransform](https://developers.figma.com/docs/plugins/api/properties/nodes-relativetransform/) and [shared node properties](https://developers.figma.com/docs/plugins/api/node-properties/).

Resolve only documented, pinned container cases. Step over GROUP/BOOLEAN_OPERATION and retain their IDs/types in order; retain the resulting container identity. Do not blindly multiply all direct-parent matrices, invert/decompose matrices, derive missing dimensions from page boxes, or claim unverified container types are resolved. Unsupported parent semantics retain an explicit unresolved record and warning while safely captured values survive.

For nodes whose transform parent is exported, reference its captured evidence. For a selected root whose source container is outside the exported subtree, retain a small detached external context: ancestor identity/topology needed to find the container and that container's source absoluteTransform when exposed. PAGE context is identified as page coordinates; do not manufacture a host matrix for it. External references are explicitly external, not missing package nodes. Keep this context inside the geometryCapture contract, not a new canonical ancestor graph.

Cache ancestor reads/resolution within each traversal, or pass the captured ancestor context down the traversal. Walk only required parent chains. No loadAllPagesAsync, document searches, ancestor subtree export, binding queries, asynchronous source lookups or renderer-time Figma dependencies. Include external context/topology in the endpoint fingerprint so reparenting or ancestor changes invalidate publication.

## 3. Capture once; retain existing projections

Capture geometry before resource/font/preview awaits. Feed the detached values into readBounds, sizing/canvas dimension adapters, raw rotation/relativeTransform/min/max extensions and downstream rendered-size/aspect-ratio adapters. Do not let these consumers re-read the same geometry property from Figma.

Preserve the precise dev.5 fallback order and output: page bounding box before local size where currently used; current parent-page-box origin subtraction; current Math.round calls; null behavior; selected-root relative origin; existing asset/field compatibility calculations. Keep layout-mode/constraint interpretation unchanged. This is a family-sized refactor, not a general snapshot-engine rewrite.

Each existing approximation/default/fallback gets a conversion record with source evidence paths, package projection paths and operation/reason, including page-box-as-size, parent-page-origin subtraction, fixed/min/max/canvas rounding and current null/absence fallback. Do not present legacy bounds.relative as true transform-parent coordinates or page-box dimensions as local size. Capture records explain discrepancies without correcting them.

Reuse the existing diagnostic display. Add:

- SOURCE_GEOMETRY_CAPTURE_UNAVAILABLE error details for exposed unreadable/invalid properties;
- SOURCE_GEOMETRY_CONTEXT_UNRESOLVED warning with retained ancestor/evidence paths;
- an aggregated per-node informational projection-difference diagnostic when rounding or page-box/local-size choice changes the value, with exact evidence/projection paths.

A present unreadable/unsafe geometry property blocks through **SOURCE_CAPTURE_FAILED**. Legitimate captured null, unexposed properties and safe unresolved context remain distinguishable and may export with the stated diagnostics. If a missing input prevents constructing the existing projection, fail instead of inventing a substitute. Retain one terminal outcome, no artifact, cleanup and corrected retry. This uses the existing protocol, not a new technical product workflow.

## 4. Producer validation and compatibility

Extend producer source validation for schema/version, property statuses/shapes/JSON safety, pointer paths, IDs, ancestor order/reference scope, external context and conversion targets. Recompute/check legacy conversion facts against captured values. Invalid generated evidence fails **INVALID_SOURCE_CAPTURE**, with geometry identified in diagnostic details. Preserve raw values even when matrix composition relationships are numerically awkward; offline relationship checks are evidence, not a new runtime correction or tolerance policy.

geometryCapture participates in both successful source traversals and the publication fingerprint. Metadata changes, external-container transform/topology changes and reparenting during any existing await must reject publication. Keep cancellation/timeout short-circuit guards and prior E1/E1.1 race coverage intact.

JSON and ZIP must retain identical geometry records. All existing resource/appearance evidence, IDs, payloads and previews remain equivalent to dev.5 for the same source. Compatibility comparisons remove only the new extension, actual version and documented geometry diagnostic differences. Do not silently update unrelated expectations or historical evidence.

Keep candidate manifest identity and `dist-next/manifest.json`; snapshot dev.5 before rebuilding as dev.6. No public SDK API/schema/type, renderer, approved reference or tolerance change is permitted. Current SDK normalization must retain the extension unchanged; scene provenance must preserve it as unmapped evidence. Supported examples remain strict-valid; existing text/effect/optional-transform projection failures remain explicit. Public dev.6 import must still reject with zero asset writes. Exact 0.6.1 admission and native SOLID/compositing gates are untouched.

## 5. Focused automated and browser acceptance

Reuse existing scene/resource/SDK/browser helpers and add parameterized cases, not a new mock-template corpus. Cover:

1. Fractional local dimensions/min/max and rotated page boxes remain distinct; legacy projections stay byte-equivalent to dev.5 after the documented differences.
2. Correct direct versus transform-parent identities across GROUP/BOOLEAN_OPERATION, nested selected roots, page context, external context and explicitly unresolved container kinds.
3. Null/unexposed/unreadable states, zero-height lines, exact matrices/rotation, render bounds distinct from geometric bounds, detachment and invalid numeric/shape/custom-serialization handling.
4. Corrupt generated records, getter failures and source/context changes during existing resource/preview waits: one terminal result, no artifact, cleanup and corrected retry.
5. JSON/ZIP equivalence, unchanged E2 resource/appearance evidence and exact bytes, SDK preservation/strict validation/unmapped provenance, and explicit negative admission.

Preserve existing current race/capture/resource tests. Label frozen comparisons historical; change compatibility assertions only for the agreed additive differences. Run strict typecheck, full exporter suite and deterministic builds. Reuse the browser diagnostic/failure/retry/download harness with actual current-controller geometry messages and package bytes; keep host/browser/mock claims distinct.

Run pnpm test:portable and pnpm test:realistic-zip or retained direct equivalents. Record the missing exact Carrousel fixture if still unavailable. No renderer behavior or scene contract changes are planned, so do not register fixtures, generate renderer candidates, run reference-promotion commands or pretend these checks certify pixels. Any proposed consumer authority migration becomes a separate milestone requiring its applicable programme/ADR/harness gates.

## 6. One compact real Figma fixture

Prepare **one separate E3a frame**, leaving E2a/E2b/E2c fixtures unchanged. Aim for four small cases and at most roughly twelve nodes:

- fractional rectangle, including an outside stroke to distinguish page geometry from render bounds;
- rotated Auto Layout parent with a fractional child and applicable fractional min/max;
- grouped BooleanOperation with simple rectangle children to establish skipped transform parents;
- hidden zero-height LINE to exercise valid zero size and nullable render bounds.

Use ordinary solids, no new image/font/effect assets or additional fixture matrix. The Boolean SVG stays on the current extraction path; no boolean rendering fix is implied.

Reuse this frame for only **Baseline → Edited → Resized**. Make the edit change fractional local size/min/max and an ancestor/root rotation; then resize the same root/child with fractional values. Choose and retain exact source IDs/values during preparation. Include selection of a nested case in existing automated context checks; do not request an additional live export series solely for external-parent coverage unless a concrete implementation blocker requires it.

Retain each original ZIP and matching source readback before advancing stages, including external reference context. Compare raw geometry and unchanged legacy projections against the source facts; do not judge success by an embedded preview alone. Mock coverage cannot certify unrepresented live cases. Local implementation may complete with these exports pending; bounded source verification closes only when actual exports are supplied. Broad real-template testing remains the user's later campaign.

## 7. Performance and reporting

Reuse existing scaling/resource probes, adding fractional geometry and a bounded nested-ancestor case through the same helpers. Compare paired dev.5/dev.6 capture/validation/serialization/total time, compact JSON/ZIP growth and heap observations. Count geometry getter/ancestor reads. Assert two successful source traversals, no document scans/binding lookups, no added image/SVG/font API calls and no ZIP dimension rereads. Cache resolution rather than repeatedly walking the same ancestors; report chain/evidence growth honestly. No metadata omission, fixed sleep or relaxed validation to improve numbers.

Deliver the geometry contract, frozen dev.5 identities, failing-before/passing-after regressions, conversion examples, exact source/build hashes, compatibility comparisons, browser/SDK evidence, performance observations and protected-file checks. Update current README/local guidance/handoff and a roadmap status pointer without overwriting historical receipts or hash-gated evidence. Report local implementation separately from live-source verification; provide the dev.6 manifest path and pending gates. Do not claim F04's consumer geometry defect is repaired merely because evidence is now present.

## Acceptance and subsequent sequencing

E3a is locally complete when capture/status/reference/projection contracts validate, all required checks pass or precise unavailable dependencies are recorded, old outputs remain equivalent, and source changes cannot publish stale geometry. Its bounded source gate additionally needs the single retained fixture sequence. No renderer-fidelity claim follows.

Continue with **E3b** advanced layout preservation, then **E3c** independent canvas/root/page backgrounds, each separately scoped. Typography/field milestones remain E4. A later geometry-authority migration and coordinated producer admission must consume reviewed source evidence, audit all version gates and preserve strict validation. E2a effects, optional imageTransform compatibility and capture/resource performance remain tracked independent work; do not absorb them into E3a.
