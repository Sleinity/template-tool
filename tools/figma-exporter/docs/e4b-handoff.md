# E4b handoff — 0.6.2-dev.10

**Local implementation complete; live rich-text/font certification pending for the user's real-template campaign.** F05's preservation/diagnostic portion is addressed, with no rich-text rendering/edit inheritance authority. No Figma frame/file changes or new source fixture collection. SDK/public API/canonical schema/renderer/admission/reference/tolerance changes are excluded. Candidate remains `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`, same manifest identity and production HTML.

## Result and contract

Per-TEXT textCapture v1 retains node identity, an exact content reference/UTF-16 length, once-read node properties, links to existing font/fill evidence, the original legacy query's raw seven-field intervals, and a separate full query containing every one of the 26 fields in pinned StyledTextSegment. Runs keep original indices, exact offsets/characters, optional alias absence, raw precision/null/false values, ordered hidden/transparent fills and inline style IDs, links, feature flags, variation settings and override metadata. Unknown safe fields/variants are partial with notes; no metadata is silently dropped.

The original query still owns text.styleRanges, textStyleSegments and fontCapture/requirements. Color-only/paragraph/link boundaries in the full query do not create new legacy face boundaries or mixedStyle changes. Node properties feed existing text adapters through a detached cache. Readable dev.9 node/field/font/canvas/resource/previous-evidence projections remain exact after removing only the new extension/version/documented diagnostics. No canonical AUTO line-height or geometry sizing correction occurred.

Both queries must cover the exact UTF-16 content and agree on shared properties across overlapping intervals. Dictionary key order is not a source-value difference; array order and optional absence are preserved. Empty text has explicit not-applicable/empty-text runs and no segment calls or invented insertion styles. Legacy exception/empty-response uniform fallback survives only when a successful full query confirms its complete font identity. Unreadable/unsafe/incomplete or inconsistent full capture blocks instead of selecting the other observation. The source guard is still endpoint/event evidence, not an atomic Figma snapshot.

Property/metadata copying rejects cycles, non-finite numbers, malformed required structures, unexpected nested accessors/custom serialization and depth over 32. Required absent fields fail; boundVariables absence is valid. Published property states are captured/partial/mixed/not-exposed; unavailable is emitted only in safe failure diagnostics. Source failures use SOURCE_CAPTURE_FAILED plus SOURCE_TEXT_CAPTURE_UNAVAILABLE; invalid generated evidence INVALID_SOURCE_CAPTURE; JSON/ZIP drift RESOURCE_SERIALIZATION_FAILED. All have one terminal outcome/no failed artifact/cleanup/corrected retry.

SOURCE_TEXT_CAPTURE_PARTIAL links unrecognized metadata paths. SOURCE_TEXT_PROJECTION_LIMITATION distinguishes preserved rich/node settings, mixed whole-node fills, legacy coercions/fallback and run paint resources not extracted. The old mixed-text preservation message now points to actual textCapture evidence. No style/variable/link resolution, font loading/downloads or run image extraction. Font style/axes/links/paints are source evidence, not binary identity, available resources or SDK rendering support.

Capture examples: color-only text retains two rich runs while one legacy face range remains; nullable decoration/hyperlink/max-lines differs from absent properties; LIGA:false survives; paragraphIndent -1.125 and high-precision decoration/filter values survive; run image hashes/transforms are retained while assets stays empty. text-rich-example.json retains the complete typed synthetic example with ordered paints, variation settings, aliases and limitations. UTF-16 half-surrogate cases are explicitly synthetic preservation probes, not real Figma fixture certification.

## Current-run verification

- Strict typecheck and **391 exporter tests**, zero failures/skips: all 324 prior cases plus **67 focused E4b cases**. Three F05 regressions failed on frozen dev.9 first. Parameterized coverage includes all fields, color-only boundaries, paragraph/list/link/feature/alias metadata, hidden/image paints without extraction, nullable/optional/mixed/empty states, signed precision, surrogate/newline content, source reads/detachment, unsafe inputs, query disagreement/fallback, generated corruption, late source changes, serialization failure and corrected retry.
- All 28 E1.1 interruption outcomes preserve zero subsequent calls/cleanup/retry; 24 current waits and four historical removed ZIP-size awaits remain clearly labeled. Existing GRID blocking still stops before assets/fonts/preview.
- **15 actual headless Chromium production-HTML checks**, zero page errors, using current controller messages over synthetic transport. Rich-text limitations display; failed full capture clears output/blocks download/enables retry; a corrected actual synthetic ZIP downloads and every member matches controller bytes. No production HTML edits or approval rejection. This is browser-verified UI, not Figma-host/text shaping/source pixels.
- **16 current SDK samples: 11 strict V1/V2 successes and five unchanged negatives**, plus four exact historical 0.6.1 packages. Text capture survives normalization unchanged and valid scene provenance retains it as unmapped, without authority. Public dev.10 import rejects SOURCE_EXPORTER_VERSION_UNSUPPORTED with zero asset writes. All consumer source hashes remain unchanged.
- The first new multiline SDK mock used a single-line text marker; V1 passed but existing V2 field-v2.text-line-break correctly rejected it. The final supported multiline sample uses the existing textarea marker in both before/after inputs. sdk-debug.log retains that negative observation. This changes test scoping only; descriptor rules, AUTO line-height failures and E3a sizing negatives stay unchanged.
- Portable direct-equivalent runner passes from repository root (four registered tests plus preceding checks). Strict realistic-ZIP still stops before lifecycle because exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is unavailable. No substitution or golden update.
- **18416-file dev.9 snapshot** frozen before changes, excluding dependencies. Original archive/stable build/earlier snapshots/receipts, dependencies/lock, manifest/UI, protected renderer/audit sources and tracked HEAD preserved. Current verifier rebuilds deterministically and records all current source/evidence hashes. Original modular-build reproducibility remains unavailable; this is the documented reconstructed concatenated source.

Mock changes are test-only: shared hosts now provide the declared full-query response separately from legacy fields. Legacy-only API failure still has a successful full query; tests that replace methods during retry reinstall that mock response adapter. Production performs no mock-default filling. Existing assertions/races and frozen helper states remain preserved. Full/focused logs identify final acceptance; initial compiler/suite/performance logs are retained separately and do not count as final passes.

## Paired performance

| Input / action | Total ms dev.9 → dev.10 | Compact JSON bytes dev.9 → dev.10 | ZIP bytes dev.9 → dev.10 |
| --- | --- | --- | --- |
| ordinary-10 / generate | 41.82 → 40.31 | 135,761 → 135,762 | — |
| ordinary-1000 / generate | 3255.71 → 3265.63 | 12,272,711 → 12,272,712 | — |
| text-shared-100 / generate | 402.98 → 780.04 | 1,460,217 → 2,030,188 | — |
| text-shared-1000 / generate | 3802.81 → 7409.66 | 14,567,817 → 20,310,088 | — |
| text-distinct-30 / generate | 129.33 → 241.05 | 474,357 → 645,208 | — |
| text-mixed-100 / generate | 418.87 → 909.00 | 1,547,658 → 2,219,729 | — |
| text-dense-100 / generate | 402.78 → 1828.22 | 1,460,217 → 2,998,288 | — |
| repeated-resources / generate | 347.08 → 342.00 | 1,378,467 → 1,378,468 | — |
| repeated-resources / generate-zip | 358.38 → 358.90 | 1,373,014 → 1,373,015 | 2,413,616 → 2,413,617 |

Nine successful paired rows reuse scaling/resource/text helpers plus one dense color/link-run variant. One warm-up pair discarded, five alternating measured pairs. Capture, explicit validation and digest timings overlap total; do not add them. JSON/ZIP serialization and complete process-level heap observations are retained. Heap deltas are GC-sensitive, not peak Figma memory; mocks omit real host query/paint/layout costs.

The shared 1000-text-node case grows **3.80s → 7.41s** (about **95%**) and **14.57MB → 20.31MB** compact JSON (about **39%**). Dense 100-node text grows about **0.40s → 1.83s** and **1.46MB → 3.00MB**. This is material added preservation/validation/serialization work; it is not release-ready performance reassurance. Broader optimization is a separate release gate. No run limits, metadata omission or weakened checks were used to reduce measured cost. Synchronous capture remains uninterruptible by the asynchronous deadline.

All successful cases assert two traversals, original plus full segment query per nonempty text/traversal (four per job versus two), one enumeration, no font loading/scans/bindings, cached source reads and unchanged image/SVG/size/preview calls. Empty/no-text jobs add no queries or root text record; their one-byte package/ZIP difference is the longer dev.10 version. Both producers' bounded GRID probe blocks after one traversal with zero asset/font/preview calls. The overlap comparison advances through ordered intervals linearly; no per-character query or pairwise cross-product matching.

## Remaining gates

No real Figma text fixture or edit/resize/reset/offline/PNG certification was performed; those remain pending for the user's real-template campaign. Complete means the declared exposed capture contract, not recovered insertion styles for empty text, resolved styles/variables, exported run paint resources or rich-text rendering/edit inheritance. Existing E3a source receipts, later render-bound discrepancies and pending E2a effects/E3b/E3c live evidence stay intact.

Next scoped milestone: **E4c descriptor declarations and target semantics**. Rich-text runtime/edit inheritance, axis matching, current strict text failures, geometry/background authority, effects, optional image-transform compatibility, substantial performance work and coordinated SDK admission remain separate. No source-fidelity-certified or SDK-ready 0.6.2 release is claimed.

Source SHA-256: `4d24ff9e9aa4cc98aebdd9e91cf19f45963f8653c77abb0644a61bda5bf78158`.
Candidate code SHA-256: `a1a987afaca40f9d6677a6d8a79dbef8ca8ca3d98dc25b1b5e3d1eec01a4fb94` (227892 bytes).

[Contract](e4b-contract.md) · [Evidence and commands](evidence/e4b/README.md)
