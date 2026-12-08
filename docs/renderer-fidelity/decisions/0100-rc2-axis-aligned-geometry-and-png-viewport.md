# ADR 0100: RC.2 axis-aligned geometry and fractional PNG viewport

## Status

Accepted for the unpublished candidate under the approved E5b plan. Source/release certification remains NO-GO. No publication, reference promotion or tolerance change is authorized.

## Context

E3a retained local sizes, transforms, hierarchy and page/render observations while deliberately keeping rounded/page-box-first producer projections. E5a admitted RC.1 without changing that authority. Real RC.1 Cover includes 25 FIXED dimensions differing from captured local values; Car includes one. Now Hiring has no FIXED rounding difference in its baseline. These are source/package observations, not source-pixel certification.

Current html-to-image draws its serialized SVG into the requested canvas size. Passing fractional logical sizes directly truncates the raster dimensions; changing only canvas dimensions would scale the image. The existing library applies manual cloned-node styles after viewport width/height, allowing an integer outer SVG/raster while retaining logical content dimensions without a new rasterizer.

## Decision

Stage exporter 0.6.2-rc.2 with unchanged legacy projections, capture schemas, resources and UI. Extend the private exact policy to 0.6.1, RC.1 and RC.2. Only RC.2 receives the new import projection and PNG policy. Earlier producer contracts, canonical outputs and resolved trees remain intact; final/future/development producers still reject.

Use one pure geometry inspector/projector at the source-normalization boundary. Validate finite capture shapes, identity/topology/reference closure and original projection targets before adaptation. Classify the complete package using the existing primitive axis-alignment thresholds, with translation excluded from that classification. Every exported node must qualify. GROUP/BOOLEAN parents are handled through captured absolute transforms, never incorrectly composed as containing parents.

Eligible canonical bounds/sizing/canvas derive from captured local dimensions and transforms, retaining precision and legitimate null/zero states. FIXED values and limits are not rounded/clamped. HUG/FILL modes retain their conventions. Raw bounding/render observations and all existing captures remain unchanged. Valid unsupported transforms/context keep the complete legacy projection with a source warning; malformed capture fails before storage. Strict canonical constraints remain mandatory.

Persist SDK-generated root extensions.geometryNormalization as immutable import history with original/selected geometry and evidence paths. Raw producer input cannot claim this record. Scene candidates/provenance explain the selected import values and losing legacy projection. Current canonical changes, including explicit null limits, remain authoritative; no capture is reapplied at runtime. Raw geometryCapture remains fully retained and is not wholesale relabelled mapped. Existing Core layout and backend capability predicates are unchanged.

For RC.2 PNG, use ceil(logical dimensions) for outer SVG/canvas at pixel ratio 1; retain logical CSS dimensions on the cloned host. The same integer viewport is drawn to the same-size raster at 1:1. Existing result width/height report actual raster dimensions. The supported canvas-only options helper and public declarations remain unchanged; the complete RC.2 capture path uses a private adapter. Bind logical/pixel dimensions into capture revision identity and retain every existing font/media/settlement/warmup/publication guard.

## Boundaries and consequences

This starts roadmap Step 6; it does not complete transformed geometry or background ownership. F08 canvas/root duplication and alpha qualification remain pending. Historical E3a rotated Edited/Resized sizing negatives remain explicit. Image/vector fit algorithms, resources and paint/mask/effect owners remain unchanged; only current canonical slots supply geometry. No new resize API, persistence migration, renderer-time source/network dependency, Canvas backend, fixture-specific route or approved-reference update.

The programme delivery/migration documents contain historical mode/V1 sequencing; current V2 code and ADR 0071 remain factual authority. E5b does not reactivate rollout modes or promote the full observational settled graph. ADRs 0010 and 0012 remain Proposed.

## Evidence and rollback

See [the E5b contract](../../../tools/figma-exporter/docs/e5b-contract.md) and [handoff](../../../tools/figma-exporter/docs/e5b-handoff.md) for frozen inputs, failing-before cases, current checks and limits. Reuse the three RC.1 baselines unchanged; prospective version-converted probes are synthetic, not new real RC.2 exports. No Figma design is changed.

Rollback selects the preserved RC.1 producer/SDK source contract. Saved RC.1 canonical records are not migrated implicitly. New canonical edits are never repaired from imported capture history. Missing Matrix 2 source, exact Carrousel archive and live RC.2 source/lifecycle/PNG review remain release gates.
