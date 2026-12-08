# E2c handoff — 0.6.2-dev.5

E2c local implementation is complete. All safely captured IMAGE fills and strokes now have ordered usage links and required bytes, including hidden and transparent paints. The first-image compatibility projection remains unchanged. **E2c live Baseline/Edited/Resized exports remain pending**; the single prepared frame is ready for the user. Public SDK admission remains blocked.

## Result and compatibility

Root-node resourceCapture now uses figma-resource-capture-v2. imageUsages preserve node/family/original index, escaped entry-pointer identity, source hash, resource outcome and links to the existing appearance entry and relative bounds. Placement metadata is never copied/interpreted into an independent authority. Mixed/partial families retain explicit coverage paths/reasons. E2a diagnostics remain the warning authority. Repeated usages have distinct source identities while sharing byte identity; compatibilityUsageId identifies which usage contributes the legacy ImageAsset/assets.json placement adapter.

Extraction uses detached appearance evidence only. All existing image/SVG requests run first; additional IMAGE fills/strokes append afterward using the same full-hash cache and SHA-256/byte-comparison registry. Existing first-image visibility behavior, editable fields, appearance/rawFills/appearanceCapture, legacy resource metadata/filenames and SVG/preview bytes compare equal against frozen dev.4 on healthy shared inputs. New distinct resources append; extra paints do not create editable fields. Manifest version/identity/path and production UI are unchanged.

Ordinary failures finish both extraction passes, then block before fonts/preview/publication with actionable usage/family/index/evidence paths. Cancellation/source/deadline guards retain immediate short-circuit behavior. Generated graph validation checks pointers, ordering, resource/source/request links, coverage, compatibility adapters and complete resource closure. Failed usage/request reasons must agree. ZIP validation also rejects resourceCapture divergence from the validated package. Existing INVALID_RESOURCE_CAPTURE, RESOURCE_CAPTURE_FAILED, RESOURCE_IDENTITY_CONFLICT and RESOURCE_SERIALIZATION_FAILED terminal codes/cleanup/retry remain in force.

## Current-run verification

- Strict typecheck passes. **151 tests pass, zero fail/skip**: prior 128 tests plus 23 focused E2c checks using existing helpers. Two F03 reproductions failed on frozen dev.4 before implementation. The obsolete first-image-only extraction assertion stays historical against dev.4; the four removed ZIP-size awaits stay historical against dev.3. All 28 retained interruptions have zero subsequent API/conversion calls; 24 exercise current waits.
- Focused checks cover original indices and pointer escaping, distinct additional bytes, hidden/transparent paints, IMAGE strokes without invented node.image, content deduplication/shared placements, mixed/partial/empty/absent evidence, missing hashes/handles and rejected/empty additional bytes, corrupted usage graphs, source metadata edits during additional extraction, single failure/no artifact/cleanup/corrected retry, exact JSON/ZIP evidence and legacy dev.4 equality.
- Nine production-HTML Chromium checks pass with zero page errors. Actual current-controller additional-paint failure clears stale output, blocks download and enables retry. Corrected retry downloads one actual dev.5 package; every ZIP member matches controller bytes. Transport is synthetic; no live Figma-plugin or renderer test is claimed. Chromium used normal process permissions outside the filesystem sandbox; no automatic approval rejection occurred.
- Current SDK normalization retains all seven example captures unchanged. Four supported examples, including ordered image fills/strokes with explicit transforms, pass strict canonical V1/V2 validation. Valid scenes retain resourceCapture as unmapped raw provenance, without semantic authority. Resource/manifest aliases resolve. Four exact historical 0.6.1 packages remain valid.
- Three examples remain explicit strict negatives: existing flat text, unsupported effects, and optional imageTransform absence projected to legacy null. The last issue is reproduced by unchanged dev.4 adapter behavior; it is not repaired or hidden here. Raw appearance preserves absence; future coordinated projection/consumer work must resolve strict canonical expectations without weakening schemas. Mock images without optional transforms are not source fidelity fixtures.
- Public source loading/import rejects actual dev.5 with SOURCE_EXPORTER_VERSION_UNSUPPORTED and zero persistent asset writes. No SDK/public API/canonical/renderer source changed. No reference registration, candidate promotion, golden or tolerance update occurred.
- Repository portable tests pass with the direct Node equivalent. Strict realistic-ZIP testing is blocked before lifecycle execution by missing exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip`; no substitution is made.
- Dev.4's complete 488-file source/build/tests/docs/evidence snapshot is preserved. Original archive/members, stable 0.6.1, older snapshots/live receipts, dependencies and protected renderer/audit files are hash checked by verify-e2c.mjs. Candidate build is deterministic and reports its actual producer version. Existing untracked work stays preserved; tracked HEAD diff remains empty.

Exact commands, logs, examples, browser/SDK evidence, hashes and limitations are in [the evidence index](evidence/e2c/README.md). Earlier E2a/E2b pending statements are historical; their later live ledgers record the three retained stages. E2a effects remain pending.

## Paired development observations

| Input / action | Total ms dev.4 → dev.5 | Compact JSON bytes dev.4 → dev.5 | ZIP bytes dev.4 → dev.5 |
| --- | --- | --- | --- |
| ordinary-10 / generate | 5.75 → 5.82 | 22,197 → 22,259 | — → — |
| ordinary-100 / generate | 44.33 → 43.78 | 195,717 → 195,779 | — → — |
| ordinary-1000 / generate | 409.21 → 408.94 | 1,939,017 → 1,939,079 | — → — |
| appearance-heavy-10 / generate | 117.05 → 117.21 | 401,449 → 407,461 | — → — |
| appearance-heavy-100 / generate | 1109.03 → 1117.47 | 3,988,579 → 4,047,871 | — → — |
| repeated-resources / generate | 44.32 → 46.69 | 283,442 → 342,734 | — → — |
| repeated-resources / generate-zip | 46.55 → 48.83 | 277,989 → 337,281 | 529362 → 611958 |
| repeated-paint-usages / generate | 105.71 → 124.10 | 462,012 → 886,974 | — → — |
| repeated-paint-usages / generate-zip | 107.90 → 131.59 | 456,559 → 865,021 | 947032 → 1551898 |
| distinct-resources / generate | 17.22 → 18.72 | 118,933 → 139,444 | — → — |
| distinct-resources / generate-zip | 18.97 → 20.24 | 117,618 → 138,129 | 231443 → 259540 |
| large-resource-2MiB / generate | 421.58 → 439.87 | 2,803,373 → 2,804,111 | — → — |
| large-resource-2MiB / generate-zip | 589.48 → 595.93 | 7,176 → 7,914 | 2111062 → 2112136 |
| large-svg-200KiB / generate | 47.91 → 46.48 | 211,129 → 211,191 | — → — |
| large-svg-200KiB / generate-zip | 56.59 → 58.42 | 6,324 → 6,386 | 217524 → 217659 |

Alternating paired Node-vm jobs exclude compiler/runtime initialization, discard one warm-up pair and retain five samples per producer/input/action. Capture sums both traversals; digest includes registration and producer validation. performance.json separately records capture/digest/JSON serialization/stored-ZIP writer timings and process heap before/after/delta. These observations include GC/JIT/system contention; they are not peak-memory or Figma-host latency guarantees. Initial measurements before final validator tightening remain explicitly historical in performance-initial.*.

All 15 paired rows assert two source traversals, one font enumeration, zero binding lookups/document scans, unchanged SVG calls and equal image byte/size calls on matching source hashes. The repeated-paint case has four IMAGE usages per node across 100 nodes but reads one bitmap/size in each producer; dev.5 retains 400 links instead of the old 100 requests. Extra distinct source hashes legitimately add byte/size extraction and package payloads. The focused tests cover that required increase.

Metadata adds substantial JSON/ZIP overhead on repeated usages; it is not hidden by omitting evidence. Synchronous capture/hashing/validation and repeated linear searches can still delay large exports. The existing 30-second asynchronous deadline cannot interrupt synchronous work. No optimization, parallel extraction or capture redesign is attempted in this milestone. Broader real-template/large-document performance and peak memory remain for later testing.

## One live fixture and remaining gates

[Open E2c Ordered Image Usages](https://www.figma.com/design/Tb4DXmBGjBDkJ9eoBQwFYO/Niels-s-AI-Playground?node-id=1307-29), root 1307:29, page 1278:2. Five samples reuse the existing landscape/portrait images: multiple hidden/transparent fills, shared FIT, CROP+filters, TILE+90-degree rotation/scale, and IMAGE stroke. Source readback and one inspected screenshot are retained. E2a/E2b fixtures were untouched. Seven usages should link two resources; baseline export remains pending. See [the three-stage instructions](evidence/e2c/figma-preparation/README.md). Preserve each original export before later source edits. Broad real-template testing is intentionally deferred to the user rather than creating more fixtures now.

Next user action: reload the development plugin and export this frame's **Baseline ZIP**. Further edit/resize mutations are proposed only; they have not occurred. Source capture/bytes, render correctness and SDK admission are independent gates. E2a effects, legacy null-transform projection handling, other audited geometry/text/font work, resource/capture performance and coordinated admission remain open. This is not a fidelity-certified release.

Candidate manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`.

Current source SHA-256: `b0752455dabf7bf4501903ed64a93ee3af0b5308e95653a2dd3041a603e25f99`.
Candidate code.js SHA-256: `cde07f06bb003a6af9a1ef947df6f941671452988dc6172f54aa88ce5b5921a6` (141188 bytes).
