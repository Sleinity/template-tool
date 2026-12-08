# E4d handoff — 0.6.2-dev.12

**Local implementation and performance acceptance complete; live Figma/real-template certification remains pending.** Package content, capture schemas, projections, resources, fields and diagnostics remain dev.11-equivalent. No SDK/public API/canonical schema/renderer/admission/reference/tolerance changes. No Figma mutations or new source fixture corpus. Candidate remains `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`, same identity and production HTML.

## Execution and ownership

The old controller repeatedly validated the same detached data while capturing, serializing its fingerprint, cloning for assembly and checking the package. Current preparation validates the source once in original first-error order, serializes its complete values once, performs the existing JSON detachment round-trip and recursively freezes only parsed data. A frozen internal envelope stores that capture/fingerprint and is registered in a job-owned Set. Lower-level capture DTOs remain unprepared; plain clones, replaced records/fingerprints and records from other jobs do not acquire trust.

Assembly verifies initial record/capture/fingerprint/root/page agreement, parses the retained serialization once and uses the resulting independent mutable working capture. Source and package objects never share mutable ownership. Complete assembled-package checks remain mandatory in their original order. Publication prepares a fresh full source observation after existing waits and compares exact complete serialized values, preserving diagnostics, page/external context and every capture family. Guards remain before/after comparison; no digest shortcut, omitted family, event-only proof or fixed delay.

The source safety/generated checks, GRID policy, resource closure, font availability/requirements, preview requirements, package checker and both ZIP integrity checkpoints remain. **Fourteen validator/guard function bodies are byte-identical** to dev.11; execution-audit.json records their hashes/locations and validation order. Only invocation boundaries, immutable ownership/cloning, actual producer identity and job-reference cleanup changed. Existing failure codes/diagnostics remain, including validated safe field evidence on existing field-bearing errors. Failure-only evidence can revalidate independently of the healthy three-boundary budget.

Cleanup clears registered records, initial source/proof/fingerprint references and all existing timer/listener/active state. Host promises are not cancelled; late results still stop at current-job guards. No cross-job cache, loading/network dependency or live-host object freezing. Synchronous capture remains uninterruptible by the existing asynchronous deadline; this milestone does not add chunking or alter timeout semantics.

## Current-run verification

- **464 full tests pass**, zero failures/skips: all 444 earlier cases plus **20 focused E4d cases**. Strict TS passes. Three PERF regressions failed on frozen dev.11 first (JSON/ZIP repeated family validation, mutable captured baseline).
- Focused existing-helper cases verify recursive freezing/host detachment, independent mutable assembly, unprepared/forged/foreign proof rejection, released job references, source/package corruption, source changes during image/font/preview waits, one failure/no artifact/cleanup/corrected retry, exact package/evidence/diagnostic compatibility and current invocation profiles. Existing source getter, custom serialization, capture-corruption and all earlier assertion/race tests remain intact.
- **28 interruption outcomes** retain zero subsequent calls: 24 current awaits and four historical removed ZIP-size waits. GRID still blocks after one capture before assets/fonts/preview. Healthy jobs keep two traversals, four existing segment calls per nonempty TEXT/job, one enumeration, unchanged source/API reads/resource/font/preview work, no scans/binding/style queries or loading.
- **16 actual headless Chromium production-HTML checks**, zero page errors. Existing diagnostic displays, failed output clearing/blocked download/retry and exact corrected ZIP download pass using current controller messages over synthetic transport. Production UI unchanged. Initial sandbox OS launch failure is retained separately; successful verification ran the existing local check outside that sandbox. This is browser transport/UI evidence, not Figma-host/source pixels.
- **22 SDK direct samples** retain identical extension preservation and V1/V2 strict outcomes: 14 V1 successes/eight negatives, 12 V2 successes/ten negatives. Supported scenes keep producer evidence unmapped. Four exact historical 0.6.1 packages remain source/strict-valid. Public dev.12 import remains blocked with SOURCE_EXPORTER_VERSION_UNSUPPORTED and **zero persistent asset writes**. SDK/renderer/schema sources are unchanged.
- Portable root direct-equivalent checks pass. Strict realistic-ZIP stops before lifecycle on missing exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip`; no substitute, golden or tolerance change.
- Dev.11 freeze includes **715 active copied files** and **73138 historical files hash-referenced in place**. All 73853 original identities are verified; 73844 existing files remain unchanged, with nine documented active source/version/test/guidance/build files changed. Original archive/stable build/earlier snapshots/live receipts/dependencies/lock/manifest/UI, 285 protected renderer files/seven audit files and tracked HEAD remain preserved. Final verification rebuilds twice deterministically and records current input/evidence hashes. Original modular source/build reproducibility remains unavailable; this is the documented reconstruction.

## Measured execution counts

Actual compiled old/current controllers on the existing five-node synthetic scene:

| Healthy boundary/work | dev.11 | dev.12 |
| --- | --- | --- |
| Source traversals | 2 | 2 |
| Text/font family checks | 10 each | 3 each |
| Field/layout/background checks | 6 each | 3 each |
| Geometry family checks | 5 | 3 |
| Appearance checks per node | 5 | 3 |
| Complete source serialization | 4 | 2 |
| JSON.parse, JSON export | 5 | 3 |
| JSON.parse, ZIP export | 6 | 4 |
| ZIP integrity checks | 2 | 2 |

profile.json includes exclusive/inclusive synchronous timings and diagnostic JSON.parse/stringify counts. JSON.stringify calls fall from 5664 to 2676 for JSON and 5807 to 2819 for ZIP on that scene. This counts all internal validation serialization, not just package serialization. The private frozen record/Set are never serialized into exported content.

## Paired performance

| Input / action | Total ms dev.11 → dev.12 | Improvement | Compact JSON bytes (both) | ZIP bytes (both) |
| --- | --- | --- | --- | --- |
| ordinary-10 / generate | 39.17 → 28.36 | 27.6% | 135,872 | — |
| ordinary-1000 / generate | 3226.12 → 2143.08 | 33.6% | 12,272,822 | — |
| text-shared-100 / generate | 803.47 → 427.33 | 46.8% | 2,111,626 | — |
| text-shared-1000 / generate | 7642.70 → 4093.07 | 46.4% | 21,140,326 | — |
| text-mixed-100 / generate | 947.70 → 496.72 | 47.6% | 2,301,167 | — |
| sparse-markers-1000 / generate | 3262.52 → 2135.16 | 34.6% | 12,286,185 | — |
| dense-markers-1000 / generate | 3443.71 → 2286.16 | 33.6% | 13,928,909 | — |
| repeated-resources / generate | 344.84 → 229.45 | 33.5% | 1,378,578 | — |
| repeated-resources / generate-zip | 353.71 → 242.66 | 31.4% | 1,373,125 | 2,413,806 |

**All stated local performance targets pass.** The 1000-text-field case improves **46.4%** (7.64s → 4.09s), exceeding 25%; 1000 ordinary nodes improve **33.6%** (3.23s → 2.14s), exceeding 20%. Every other healthy row improves rather than approaching the 10% slowdown limit. Package JSON/ZIP lengths remain exactly equal; complete JSON text is checked against dev.11 after only producer-version replacement, and all non-template resource/preview/manifest bytes stay exact.

Nine healthy rows reuse existing synthetic probes. One warm-up pair is discarded; five alternating measured pairs are retained. The final run had no concurrent test/build/browser processes. The earlier overlapping run is preserved as performance-initial-concurrent and excluded from acceptance. These are Node-vm synthetic jobs, not Figma query latency, real-template responsiveness or source fidelity.

Raw capture moved to an internal unprepared boundary, so its timing cannot be compared directly across versions. sourcePreparationMs includes the full equivalent source work for both producers. Validation uses exclusive nested timing; source serialization excludes validation. The current assemblyCloneMs measures the actual one-parse helper; old inline cloning is not isolated in paired rows, while actual JSON.parse counts/timings are retained separately in diagnostic profile.json. JSON/ZIP serialization, digest and process-level heap before/after/delta are retained. Timings overlap total and must not be added. Heap readings vary with GC, are not peak memory, and do not support a reliable memory-reduction claim.

All rows assert exactly two traversals, three current source-family validation boundaries, four unchanged segment calls per nonempty TEXT/job, one enumeration, equal API/source reads and no scans/binding queries/loading. GRID blocks after one traversal before resource/font/preview work on both producers. Both ZIP integrity checks remain. Plugin code grows 975 bytes; exported metadata is neither compressed nor omitted, so large-package size remains a release consideration.


## Remaining gates

No real Figma performance, field edit/resize/reset/offline/PNG or source-fidelity certification was performed. The user's real templates remain the source verification campaign. E3a Edited/Resized strict sizing negatives and two later render-bound discrepancies remain explicit. E2a effects, live advanced layout/background/transparency/text/field evidence and optional imageTransform compatibility remain pending; original receipts are unchanged.

Next requires separately scoped coordinated SDK readiness/admission, without weakening strict canonical validation or merely widening version strings. Active descriptor migration, rich-text runtime/edit inheritance/axes, geometry/background authority correction and remaining metadata/real-host performance costs remain separate. Improved local CPU cost does not make this a source-certified or SDK-ready 0.6.2 release.

Source SHA-256: `925f1171c920c8d11c45a3ad232d12c77a5750bacd7e81870b6075baeccbcba7`.
Candidate code SHA-256: `a43488d59a58de3e605eaf95ccc0b1438a0f59b7a1d1cc7d9af7f4bbeafae5e9` (242923 bytes; +975 bytes versus dev.11).

[Contract](e4d-contract.md) · [Evidence/commands](evidence/e4d/README.md)
