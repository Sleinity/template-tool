# E4a handoff — 0.6.2-dev.9

**Local implementation complete; live font/text certification pending for the user's real-template campaign.** F10's numeric requirement inconsistency and swallowed enumeration failure are addressed. No Figma file/frame changes or new source fixture corpus. No SDK/canonical/public API/renderer/admission/reference/tolerance changes. Candidate identity/path and production HTML remain unchanged: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`.

## Result and bounded compatibility

Requested numeric weights now survive consistently through node, existing face ranges and requirements. Book 350 stays 350; no style-name default 400 replaces a captured value. Node source values are read once per traversal; existing segment calls provide detached range names/weights with UTF-16 coverage. Empty uniform text declares its face. A complete uniform-node fallback after a segment API exception stays explicit; unresolved mixed/unsafe face data blocks. Only absent numeric properties may use style inference/default 400; affected requirements use source figma-inferred.

Per-text fontCapture v1 retains node source property states/paths, range FontName records and exact weight decisions. Pinned typings 1.142.0 declare inline variationSettings; they survive as observational metadata and participate in stale-source checks. They do not become canonical axes or binary-matching authority. Different unmapped axes can still aggregate under one numeric/name tuple; explicit projection warnings and raw source records retain that limitation for E4b/source-led integration. CSS posture remains the existing style-label inference. postScriptName stays null. No fonts are loaded, downloaded or exported.

Requirement IDs now use full SHA-256 of exact family/style/CSS-posture/numeric-weight tuples. Case/whitespace/punctuation do not collapse through old slugs, and one named face with multiple numeric weights produces multiple requests. Identical tuples aggregate usedBy/characters deterministically. Forced equal digest with unequal tuples fails instead of overwriting. Existing field flags/Unicode character slicing remain.

Availability enumeration happens once per healthy job, including no-text jobs as before. Required family/style picker-list presence is retained under root-only fontRequirementsCapture with exact usage paths; unrelated installed faces are not serialized. Confirmed absence warns and exports false. API rejection/malformed list blocks FONT_AVAILABILITY_FAILED with unknown status, one terminal outcome, no preview/artifact, cleanup and corrected retry. hasMissingFont remains independent source evidence. Presence is not numeric weight verification, exact binary identity, loading or glyph coverage.

Unsafe source fails SOURCE_CAPTURE_FAILED; malformed generated source/requirement evidence fails INVALID_SOURCE_CAPTURE; tuple conflicts fail FONT_REQUIREMENT_IDENTITY_CONFLICT; JSON/ZIP drift fails RESOURCE_SERIALIZATION_FAILED. Prior GRID/resource/background gates and E1/E1.1 guards remain intact. New source values join the two-endpoint fingerprint; availability remains one bounded observation, not an atomic installed-font snapshot.

Allowed dev.8 differences: producer version, new font records/diagnostics, actual numeric node/requirement weights, inferred source labels and requirement IDs/cardinality. Existing non-font projections, all earlier captures, resource/preview/manifest member bytes, canvas selection and PNG policy are unchanged. F08 duplicate painting, F04 geometry authority and other canonical negatives remain explicit.

## Current-run verification

- Strict typecheck and **324 exporter tests**, zero failures/skips: all 278 previous cases plus 46 focused font cases. Three F10 regressions failed on frozen dev.8 before production changes. Tests cover custom/fractional/edge weights, distinct names/weights, deterministic identity, surrogate characters/ranges, empty/mixed/fallback states, unsafe/getter failures, malformed enumeration, absent faces, detached metadata/read counts, generated corruption, forced collisions, stale-source/inline-axis changes, serialization failure and corrected retry.
- All 28 E1.1 interruption records retain zero subsequent calls and cleanup/retry. 24 are current waits; four removed ZIP-size-await cases remain labeled historical. No prior coverage was discarded.
- **14 headless Chromium production-HTML checks**, zero page errors. Current controller messages over synthetic transport verify missing-font diagnostics, unknown-enumeration failure clearing output/blocking download, enabled retry, and one actual corrected ZIP download whose members exactly match controller bytes. No production UI edits. Process permission succeeded; no automatic approval rejection. This is browser-verified UI, not live Figma or source/font pixels.
- **15 direct SDK samples: 10 strict V1/V2 successes, five unchanged negatives.** New font records survive normalization unchanged and valid scene provenance keeps them unmapped. The current semantic request adapter receives Book/350 unchanged. Four exact historical 0.6.1 packages remain valid. Public dev.9 import rejects SOURCE_EXPORTER_VERSION_UNSUPPORTED with zero asset writes. No matcher/private-family/binary/glyph-readiness code changed.
- Existing AUTO line-height canonical failures remain unchanged. An initial SDK check exposed that known limitation in the first font-only mock; supported font samples now use explicit PIXELS line height in both before/after inputs. This is test scoping, not a production fallback or schema relaxation. Prior strict negatives remain in the suite/report.
- Portable tests pass using the direct Node equivalent from repository root (four registered Node tests plus the runner's earlier checks). An initial plugin-directory invocation could not resolve the repository-relative font path; the corrected root command passed. Strict realistic-ZIP still stops before lifecycle: exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is unavailable. No substitution.
- Deterministic candidate rebuild, immutable original/stable source/builds and full **9179-file dev.8 snapshot** checked by verify-e4a. Dependencies/lock, protected renderer/audit files, source receipts, previous snapshots and existing tracked HEAD remain unchanged. Original modular build reproducibility is still unavailable; this is the documented concatenated-source reconstruction.

## Paired performance

| Input / action | Total ms dev.8 → dev.9 | Compact JSON bytes dev.8 → dev.9 | ZIP bytes dev.8 → dev.9 |
| --- | --- | --- | --- |
| ordinary-10 / generate | 40.34 → 40.44 | 135,529 → 135,761 | — |
| ordinary-1000 / generate | 3148.58 → 3156.75 | 12,272,479 → 12,272,711 | — |
| text-shared-100 / generate | 338.10 → 388.60 | 1,323,471 → 1,460,217 | — |
| text-shared-1000 / generate | 3198.01 → 3714.78 | 13,196,271 → 14,567,817 | — |
| text-distinct-30 / generate | 107.32 → 125.97 | 414,007 → 474,357 | — |
| text-mixed-100 / generate | 342.80 → 420.59 | 1,355,570 → 1,547,658 | — |
| repeated-resources / generate | 332.16 → 332.89 | 1,378,235 → 1,378,467 | — |
| repeated-resources / generate-zip | 347.33 → 347.07 | 1,372,782 → 1,373,014 | 2,413,242 → 2,413,616 |

Eight successful rows reuse bounded existing scaling/resource helpers and parameterized text variants (shared/distinct/mixed faces). Alternating pairs, one discarded warm-up and five measured samples per version/case. Capture sums both traversals; validation/digest timings overlap total/capture and must not be added. Complete serialization/digest/heap samples remain in performance.json. Process-wide before/after heap is GC-sensitive, not peak Figma memory or a real-host responsiveness guarantee. Initial performance logs are retained separately; final producer hashes identify the acceptance run.

The 1000-text-node probe grows about **3.20s → 3.71s** and **13.20MB → 14.57MB compact JSON**. This roughly 16% time/10% payload growth is material; earlier capture overhead also remains a release concern. No-text metadata adds 232 bytes at the root. Resource-only ZIP grows 374 bytes with unchanged payloads. No metadata/checks were dropped to hide overhead, and no broad optimization/concurrency change was attempted. Synchronous capture cannot be interrupted by the asynchronous deadline.

All successful pairs assert two traversals, exactly one enumeration, no scans/bindings/loading, two existing segment calls per nonempty text node and unchanged image/SVG/size/preview calls. New captured source properties read at most twice across the two traversals. Both versions' bounded GRID case blocks after one capture with zero font/resource/preview work.

## Remaining gates

Live font availability, source font identity, editing/resizing/reset/offline/export and real-template evidence remain pending. No new fixture or export campaign is requested here. E3a's received three-stage ledger (strict sizing negatives and two later render-bound discrepancies), E3b/E3c pending live checks and E2a effects remain intact.

Next: separately scoped **E4b full text-run preservation**, then E4c descriptors. Variable-axis projection/matching, CSS posture inference limits, F04/F08 visual authority corrections, effects, optional imageTransform compatibility, material performance work and coordinated SDK admission remain separate. No SDK-ready or source-fidelity-certified 0.6.2 release is claimed.

Source SHA-256: `d68be8aa203a57a539f2220d078346ea24df1b7950240469afb601c24f9dc212`.
Candidate code SHA-256: `3522ad8f75d67032a874babcb16a139b4367fd6c6a45f29a594abf475e5a5fba` (201139 bytes).

[Contract](e4a-contract.md) · [Evidence and commands](evidence/e4a/README.md)
