# E5b — Axis-aligned geometry and fractional PNG sizing

Context: E3a retains precise source geometry; E5a staged RC.1 without changing its legacy geometry. The approved plan starts roadmap Step 6 with exact RC.2 SDK normalization, preserving existing producer projections and every earlier archive/receipt.

Objective: use captured local geometry for an entirely eligible package and retain legacy geometry with warnings otherwise. Include fractional logical canvases and integer PNG viewports without scaling. Background ownership, transformed geometry, new visual owners, canonical/public schemas/types, persistence migrations, publication and reference/tolerance changes are excluded.

Invariants: immutable source capture/history; strict canonical validation; one canonical geometry consumed by existing owners; canonical edits always win over imported history; no runtime recapture or identity/name routing; unchanged host/resource/font calls and source guards. Preserve current worktree changes and stable 0.6.1, RC.1, three supplied real baselines and historical source evidence.

## Audit and contracts

Freeze at `evidence/e5b/before.json`: active plugin files are copied, history hash-referenced, SDK source/distributions copied and all tracked identities recorded. Establish failing-before RC.2 admission, rounded FIXED values and fractional viewport regressions. Audit bounds/sizing/canvas, GROUP/BOOLEAN containing-parent semantics, image/vector slots, scene candidates and html-to-image viewport/style order against current code, pinned Figma typings 1.142.0 and official transform documentation.

Only exact RC.2 promotes geometry. The SDK validates capture shapes/identities/coordinate references and hierarchy before adaptation. It classifies the whole package with the existing primitive axis-alignment thresholds (1e-7), ignoring translation for classification. Rotations, reflection, scaling, skew, singular matrices, missing required geometry and unresolved context retain legacy projection with SOURCE_GEOMETRY_LEGACY_FALLBACK. Invalid/unsafe capture blocks SOURCE_PRODUCER_CONTRACT_INVALID. No per-node hybrid, clamp or schema relaxation.

For eligible data derive absolute geometric boxes from transformed local rectangles; direct-parent coordinates from inverse exported-parent absolute transform × node absolute transform; root relative origin is zero. Never compose GROUP/BOOLEAN transforms as containers. FIXED values and limits retain exact local precision; HUG/FILL conventions remain. Canvas uses exact positive root dimensions. Preserve raw bounding/render observations and every source capture/conversion record.

Persist SDK-generated root `extensions.geometryNormalization`, schema `figma-geometry-normalization-v1`, with package mode, original geometry, source paths, selected projections and reasons. Normalization is deterministic/idempotent; source input cannot claim SDK-generated normalization. This is imported history, not runtime authority. Scene properties link source/legacy candidates and classify current canonical edits separately. Do not wholesale mark the geometry capture mapped or reapply it during edits/reset/reload.

RC.2 PNG uses ceil(logical width/height) for the SVG/canvas viewport at ratio 1 while its cloned host keeps exact logical CSS dimensions. Existing html-to-image remains the backend; font/decode/settlement/warmup/publication guards remain. Revision identity includes pixel/logical dimensions. Existing PNG result fields report actual integer pixel dimensions. Generic canvas-only capture options and older producer behavior remain unchanged. Background/alpha policy is unchanged.

## Compatibility, acceptance and reporting

Private admission accepts exactly 0.6.1/RC.1/RC.2; development/final/future versions reject before storage. Existing old-version canonical packages, complete resolved trees and captures/PNG behavior remain equivalent. Historical E3a transformed sizing negatives remain explicit. Candidate manifest identity/location stay `dist-next/manifest.json`; runtime source changes only the producer version. No extra Figma fixture corpus or source mutation.

Require source validation, package-level fallback, precise normalization/provenance, strict negatives, zero-write failures, canonical-edit/reset/save/reload behavior, current single/Family browser exports, 1:1 fractional raster output and stale capture rejection. Run full exporter suite and plugin/Core/Browser/React type checks, deterministic builds, sequential SDK builds/API/boundary/archive checks, portable/strict ZIP checks and relevant guarded renderer/scene/settlement/appearance/media/font/mask regressions. Missing exact dependencies remain failed gates, not substitutes.

Measure paired old-version imports (investigate repeatable >10% regressions), RC.2 scaling/metadata/serialization and capture timings. Keep two Figma traversals and unchanged API calls. Deliver source/build hashes, differences, commands, regression/browser evidence and protected-file verification with guidance, ADR and handoff updates. Local completion and live source/PNG qualification are separate; fresh RC.2 baseline/edit/resize exports remain pending. Release certification stays NO-GO.
