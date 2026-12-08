# E4d — exporter performance without contract changes

Approved internal execution milestone: stage 0.6.2-dev.12 after dev.11. Reduce repeated validation/serialization/copying, retaining package evidence/projections/diagnostics/resources, public SDK/canonical schemas/rendering/admission/references/tolerances and all publication guarantees. Same candidate identity at dist-next/manifest.json. No source fixture corpus or Figma mutations. Live real-template certification stays pending.

## Audit and scope

Freeze active source/build/tests/contracts/current evidence before editing. Existing before trees are hash-referenced in place rather than recursively recopied. Retain all previous archives/receipts/dependencies/worktree changes. Current dev.11 calls text/font validators ten times per successful job, source serialization four times, and JSON.parse five times (JSON) or six times (ZIP) on the existing five-node synthetic host. Capture remains two traversals. Current code, not roadmap assumptions, defines the baseline.

Only phase consolidation, immutable ownership and reuse of existing serialized data are authorized. No metadata compression/omission, segment-query reduction, chunked capture, changed deadline/cancellation semantics, general modularization, field/default migrations, SDK or renderer changes. Existing validation conditions and failure codes remain.

## Prepared source ownership

captureExportSource reads detached source values and derives the existing source DTO. It is an internal unprepared capture boundary; callers cannot treat its return as validated. serializeCapturedSource always runs the complete source-family aggregate in original first-error order (field, text, font, geometry, layout, background, appearance), omitting only the duplicate text/font calls, then emits the existing JSON representation.

prepareExportSource consumes that serialized form, parses it once, deeply freezes only parsed data, freezes a private capture/fingerprint envelope and registers it in the current job's Set. No host objects enter freezing. The initial prepared record, capture and full fingerprint must match job references, root/page and registration before assembly/publication. A plain clone, forged record, replaced fingerprint or foreign job record cannot acquire trust by object identity alone. Unprepared/invalid proof fails INVALID_SOURCE_CAPTURE. No cross-job cache or externally supplied proof exists.

Assembly parses the retained exact fingerprint once to obtain an independent mutable working capture. Never mutate/share the frozen baseline with resource backfill or package derivation. Source evidence remains unchanged; existing assembly defaults/diagnostics/extraction/font/field/mask/token adapters remain exact. Complete package validation remains independent and keeps original order: appearance, geometry, layout, background, GRID policy, resources, fields, font requirements (including font capture), text and package checker.

Publication obtains a fresh prepared source after the last existing await and compares complete serialized values with the initial record. Keep source identity, all captured metadata, diagnostics and external context in the comparison. No digest/abbreviated fingerprint, omitted family or fixed delay. Preserve guards before/after source comparison. Healthy jobs run full source-family checks once at initial capture, once on assembled package and once at final source capture. Both existing ZIP integrity checkpoints remain mandatory. Failure-only safe field evidence may independently revalidate; it is not subject to the healthy three-pass budget.

Cleanup clears registered prepared records, initial record/capture/fingerprint and existing listeners/timer/active state. Late underlying API promises still cannot publish or continue after current-job guards; no cancellation of the host API is claimed. Unsafe source, invalid generated evidence, GRID/missing resources/font enumeration/preview/serialization failures retain one terminal/no artifact/cleanup/corrected retry.

## Acceptance and compatibility

Preserve all 444 prior cases; focused parameterized additions cover three-boundary counts, recursive freezing, independent assembly, plain/forged/foreign proof, cleanup/no cross-job reuse, source/package corruption, source changes during existing awaits and exact dev.11 package/diagnostic/JSON/ZIP/resource/preview equivalence except actual producer version/build identity. Keep corruption assertions at actual mutable validation boundaries; never weaken them for freezing.

Run strict typecheck/full suite/deterministic builds and production-HTML browser diagnostics/failure/retry/download. Reuse current SDK samples: unchanged extension retention/unmapped provenance, identical V1/V2 outcomes and historical checks, explicit dev.12 rejection with zero writes. Run portable/strict realistic ZIP/direct equivalents; identify missing exact Carrousel without substitution. No source/pixel certification follows from mocks/browser transport.

## Performance and delivery

Reuse ordinary/text/mixed/sparse/dense/repeated-resource JSON/ZIP plus blocked-GRID probes. One discarded warm-up and five alternating measured pairs. Separate exclusive validation from inclusive timing; retain serialization/actual clone timings, output size, process heap observations, API/source-read counts, environment and hashes. Diagnostic JSON instrumentation profiles are distinct from paired acceptance timing. Run final pairs without concurrent test/build/browser processes.

Acceptance: at least 25% lower median total time on 1000 text-field nodes, 20% lower on 1000 ordinary nodes, no repeatable slowdown above 10% elsewhere. Package bytes remain equal after version accounting. Exactly two healthy traversals, four existing segment calls per nonempty TEXT/job, one enumeration, unchanged extraction/preview calls, no scans/binding/style queries or loading. GRID blocks after one traversal with no resource/font/preview work. Retain all metadata and checks; if targets are missed, report incomplete acceptance rather than silently broadening scope. Synchronous capture remains uninterruptible by the asynchronous deadline. Heap readings are GC-sensitive/process-wide, not peak Figma memory or live responsiveness.

Deliver contract/handoff/guidance, before/after profiles, commands, regressions/compatibility/browser/SDK results, source/build/evidence/protected hashes and explicit remaining gates. Performance work does not admit dev.12 to the SDK or close live field/text/layout/background/effects/geometry certification.
