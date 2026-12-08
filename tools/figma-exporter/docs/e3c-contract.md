# E3c contract — background roles and transparency provenance

Context: F08 and the accepted E3c plan. Objective: stage **0.6.2-dev.8**, preserving root/page/canvas/preview roles while retaining existing projections. The user chose preservation first, terminal failure for exposed unreadable page backgrounds, and deferred real-template testing. No Figma frames are created or changed.

Scope: one root-owned observational capture, typed safe page-paint copying, legacy selection provenance, exact preview request policy, diagnostics, validation, fingerprints and evidence. Non-goals: fixing duplicate painting, deciding template transparency, changing canonical/public SDK APIs/types/schemas/admission, renderer ownership, references/tolerances, resources, geometry, typography, prototype backgrounds, application UI, inferred semantics or performance optimization. Preserve stable/original 0.6.1 and every earlier snapshot/archive/source receipt/user change; candidate identity and dist-next/manifest.json stay fixed.

## Root extension

`extensions.figma.backgroundCapture`, schemaVersion **figma-background-capture-v1**, appears only on the exported root:

| Field | Meaning |
| --- | --- |
| source | Selected rootNodeId and captured pageId |
| rootPaints | role template-root-paints and capturePath to existing appearanceCapture.fills; no duplicate root payload |
| pageBackgrounds | role figma-page-canvas-context; sourceProperty backgrounds; sourcePath; status and ordered entries |
| legacyCanvas | sourceRole root-fill/page-background/none; original sourceIndex or null; selected evidencePath or null; projectionPath /canvas/background; operation legacy-first-visible-solid-round-3; exact projected value; named notes |
| zipPreviewPolicy | role zip-source-preview-policy, targetRootId, exact PNG/SCALE 1 settings, alphaInterpretation unverified |
| templateCanvasIntent | status unresolved, reason requires-source-led-sdk-authority-migration |

Page statuses captured/partial/not-exposed are successful evidence; unavailable appears only in safe terminal diagnostics. Captured empty entries differ from absent property. Every page entry has original sourceIndex, captured/partial status, detached value and notes. Captured values preserve order, hidden/transparent entries, precision, optional absence and inline alias/reference data. Safe unknown variants/inline fields remain partial with explicit notes, never an unsupported-resource support claim.

Reuse existing pinned PAINT_CAPTURE_VARIANTS and copyAppearanceValue. Exposed undefined/mixed/non-array values, malformed entries/required SOLID color values, holes/extra array properties, unexpected nested accessors/custom serialization, symbols/functions, non-finite numbers, cycles and excessive nesting block capture; no silent omissions, null replacement or clamping. No extra bytes are extracted from page paint metadata. Known host properties are read through explicit adapters; nested getters/toJSON are not invoked.

API basis: pinned Figma typings **1.142.0**, [PageNode](https://developers.figma.com/docs/plugins/api/PageNode/), [Paint](https://developers.figma.com/docs/plugins/api/Paint/) and [ExportSettings](https://developers.figma.com/docs/plugins/api/ExportSettings/). PageNode backgrounds are canvas context, documented currently as a single SOLID; synthetic multiple/non-SOLID tests are defensive preservation coverage, not live-host support certification. Prototype/application backgrounds are excluded.

## Capture/projection lifecycle

After node traversal, capture current page backgrounds exactly once, even when a root SOLID supplies the canvas projection. Link root paints from the already detached appearance capture. Read no page subtree, document scan, binding API or asynchronous context lookup. Add background evidence/page identity to both endpoint fingerprints. Retain two successful traversals and conservative event/page/input cancellation; safe source changes during image/preview awaits cancel publication. Unsafe later capture fails without publishing an artifact.

Selection remains **first visible root SOLID → first visible page SOLID → null**. Visibility false is skipped; zero opacity is still eligible. Preserve original source indices, existing RGB/paint-opacity rounding to three decimals, root appearance, current fallback/null behavior, all other projections and existing CANVAS_BACKGROUND_UNSUPPORTED_FILL diagnostics. No node opacity, stage color, page canvas or raw paint is promoted to new template background authority.

Legacy notes identify root-fill reuse as potential duplicate-content authority, page context used as legacy canvas, collapse of multiple active paints, color/paint-opacity rounding, and root node opacity omitted by this legacy projection when applicable. Notes carry exact evidence/projection paths, including when a producer projection is the only node-opacity observation. They explain current behavior; they do not certify source pixels, alpha composition or fix F08.

The PNG settings factory is the sole request definition. Both JSON and ZIP retain its policy, but **JSON performs no PNG request**. ZIP passes that recorded settings object to the existing root exportAsync call: format PNG, constraint SCALE 1; contentsOnly/useAbsoluteBounds and other omitted options remain absent. Policy is not an execution outcome or transparency verification. Preview requirements, bytes and retry protocol remain unchanged.

## Errors, validation and SDK compatibility

- SOURCE_CAPTURE_FAILED plus SOURCE_BACKGROUND_CAPTURE_UNAVAILABLE: exposed page getter/unsafe values or unavailable legacy background projection. Failure includes safe unavailable reason, source/evidence paths and root/page context, never raw unsafe data. This applies even when a root paint could otherwise provide a canvas color.
- SOURCE_BACKGROUND_CAPTURE_PARTIAL: warning for retained safe unrecognized metadata, explicitly separate from exporting resource bytes.
- SOURCE_BACKGROUND_PROJECTION_LIMITATION: one aggregated root warning naming legacy role/selection limitations and evidence paths.
- INVALID_SOURCE_CAPTURE: malformed generated schema/status/identity/index/notes/pointers/selection/conversion/preview policy or background value; validation also rejects backgroundCapture on non-root nodes.
- RESOURCE_SERIALIZATION_FAILED: JSON/ZIP background evidence drift.

The producer validator recomputes legacy selection/notes/value, verifies page and root identities, exact root evidence reference, page statuses/index order/value safety, fixed policy/unresolved intent and canvas target equality. It does not replace canonical validation or establish simultaneous source truth. Reuse existing diagnostics and one terminal outcome/no failed artifact/cleanup/corrected retry. Preserve exported GRID/unrecognized mode blocking before resource/font/preview work.

Healthy dev.7/dev.8 differences are limited to backgroundCapture, actual producer version and documented source diagnostics. All existing node/geometry/layout/appearance/resource/field/canvas/font projections, manifest/UI and resource/preview bytes remain equivalent. Current SDK normalization retains the extension unchanged and valid scenes retain it as unmapped provenance. Public dev.8 is rejected with zero asset writes. Existing canonical negatives, including E3a 113/131-height versus 92-max conflicts, remain unchanged with new evidence removed. No scene is constructed from invalid canonical input.

## Acceptance, testing, performance and reporting

Freeze dev.7 first (4566 files excluding dependencies), establish three failing F08 preservation regressions and pin readable-input compatibility. Add focused parameterized cases through existing helpers: roles/selection/precision/empty/absent/mixed roots, safe partial metadata, unsafe source/read failures, detachment/read counts, initial failure before extraction/cleanup/retry, generated corruption, publication races, exact PNG settings/JSON no-preview, JSON/ZIP equality/serialization failure and dev.7 projections/payload comparisons. Create no source fixture corpus.

Run strict typecheck, full exporter suite, deterministic builds, current production-HTML browser diagnostics/failure/retry/download checks, current SDK retention/strict/unmapped/negative-admission checks, portable and strict realistic-ZIP/direct equivalents. Record the missing exact Carrousel dependency rather than substituting it. Browser/mocked/source-readback evidence is distinct from live transparency or renderer certification. Preserve every prior race, appearance/resource, geometry/layout and source receipt record.

Pair existing scaling/resource probes plus bounded translucent-root/page-fallback/ordered-page variants. Assert two successful traversals, one page read per traversal, one root-owned record, no scans/bindings and no extra image/SVG/font/preview calls. Measure capture, explicit validation, serialization, total, sizes and GC-sensitive process heap; timings overlap and must not be added together. No metadata/checks are dropped for performance. Earlier material capture costs remain release work.

Deliver exact source/build/SDK/evidence/protected hashes, commands, failure/role/conversion examples and compatibility/performance reports; update README, AGENTS, job guidance and handoff without rewriting historical receipts. Local completion is separate from **pending live background/transparency certification**. Next scoped work is E4a font requirements, followed by the other typography/descriptor milestones. F08 visual correction, F04 geometry authority, effects, optional image-transform compatibility, performance and coordinated SDK admission remain separate gates.
