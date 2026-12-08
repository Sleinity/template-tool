# E2b handoff — 0.6.2-dev.4

E2b is implemented and locally verified. F02's collision and dangling-resource defects are addressed for the existing extraction requests. **Real exporter source certification remains pending**: the separate Figma fixture is prepared, but the user has not yet supplied its Baseline, Edited or Resized ZIPs. Public SDK/Studio admission remains explicitly blocked.

## Result and ownership

The registry now uses full SHA-256 image/SVG byte identities and byte comparison before deduplication. Full Figma hashes remain distinct source evidence/aliases. Different hashes carrying identical bytes share one resource with all contributing source identities preserved. Same-digest/different-byte conflicts fail RESOURCE_IDENTITY_CONFLICT. Short/FNV asset identity helpers and eight-character generated aliases are removed. Exact SVG UTF-8 bytes, including Unicode/BOM, survive JSON/ZIP without browser encoding globals; malformed encodings block.

Only the exported root gains extensions.figma.resourceCapture, figma-resource-capture-v1. It records resource kind/digest/byte size/source identities and ordered extraction request outcomes with projection paths. Successfully read image dimensions remain per-source evidence; unknown reads have explicit warnings. This prevents content deduplication from discarding a later successful size read while preserving the original first-usage compatibility asset. It is not ordered paint or placement authority.

Ordinary unavailable resources complete the sequential extraction pass, then fail RESOURCE_CAPTURE_FAILED before font/preview work. Safe failure evidence includes complete attempted outcomes without payload bytes. Current-job/source/deadline exceptions stop work immediately. Producer validation checks safe success/failure records, identity/content/size/source provenance, aliases, current node/image-field references and ordering; invalid evidence fails INVALID_RESOURCE_CAPTURE. ZIP validates manifest/member closure and exact bytes before preview and publication; serialization failures use RESOURCE_SERIALIZATION_FAILED instead of skipping resources.

Unknown intrinsic dimensions warn and omit optional dimensions. ZIP reuses extraction-time dimensions, removing the second image-size await. Legacy appearance, rawFills, appearanceCapture, first-image choice (including hidden first paints), resource/preview bytes and first-usage placement adapters remain unchanged on healthy comparisons. Additional paint extraction and placement separation remain E2c. Current UI and candidate manifest identity are byte-unchanged.

## Current-run evidence

- Strict type checking passes. **128 tests pass, zero fail/skip**. Three F02 regressions failed against frozen dev.3 before implementation and now pass.
- SHA-256 matches Node across standard, binary, million-byte and block-boundary vectors. Tests cover forced full digest collisions, duplicate bytes/different source hashes, extraction order, source caching, exact Unicode/BOM SVG bytes, detachment before awaits, missing/rejected/empty resources, failed SVG lookup, invalid UTF-8 and unknown dimensions.
- Successful and failed generated-record corruption, missing refs, alias conflicts, source identities, request paths/order/status and custom serialization are rejected. ZIP member removal/duplication/corruption and manifest mismatches produce one terminal failure, no artifact, cleanup and corrected retry. Failed jobs retain all ordinary extraction outcomes and stop before fonts/preview.
- E2a capture tests remain current, including the optional-absence/null-image source capture test; E2b correctly prevents that null-image source from publishing. Current appearance/placement/resource/preview equality is checked against dev.3 for three healthy inputs. Resource bytes and source metadata are not normalized away in that comparison.
- All 28 retained E1.1 interruption cases pass with zero subsequent calls/conversions and successful retry. **24 run against dev.4; four obsolete ZIP-size-await cases run against frozen dev.3 and are explicitly historical.** Current ZIP has no such await. Other historical pre-E2b equivalence/fallback tests remain explicitly labeled; deliberate E2b fail-closed behavior is covered by current tests rather than treated as legacy equality.
- Nine headless Chromium production-HTML checks pass with zero page errors and one real browser ZIP download. Actual current-controller appearance/resource warnings and failure payloads are forwarded through synthetic transport. Resource failure clears stale output, blocks download and permits retry. Chromium required normal process permissions outside the filesystem sandbox; there was no approval rejection. This is not a live Figma-plugin run or renderer pixel test.
- Five current-controller packages pass extension preservation checks under current SDK normalization. Three supported samples (empty, supported appearance/image, unknown image dimensions) pass strict canonical V1/V2 validation. Full text and unsupported effect projections retain explicit strict failures identical with appearanceCapture removed. Valid scenes retain resourceCapture as unmapped root provenance, without semantic authority. Direct SDK manifest/alias/reference closure passes.
- Public SDK source loading/import rejects actual dev.4 with SOURCE_EXPORTER_VERSION_UNSUPPORTED and zero asset writes. Four exact historical 0.6.1 SDK fixtures remain valid. No admission, public API/type/schema, renderer, reference or tolerance was changed.
- Portable tests pass using the documented direct Node equivalent. The realistic-ZIP strict command fails before lifecycle execution because `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is missing. No substitute or reference promotion was made.
- Build is deterministic; original archive/member, stable build, full 191-file dev.3 snapshot, earlier evidence and protected renderer/audit hashes are checked by verify-e2b.mjs. No dependency install/update was needed. Current tracked HEAD diff remains empty; exporter/audit files were already untracked and remain preserved.
- The new receipt inspector was smoke-tested with explicitly derived mock source values. That proves inspector self-consistency only, not Figma source agreement.

Evidence files and exact commands are in docs/evidence/e2b/README.md. build-identity.json and verification.json retain source/build/test/document/evidence hashes. Historical reports remain unchanged; their earlier pending statements are read with the current E2a live ledger.

## Performance and limits

| Input / action | Total ms dev.3 → dev.4 | Digest ms dev.4 | Compact bytes dev.3 → dev.4 | ZIP bytes dev.3 → dev.4 |
| --- | --- | --- | --- | --- |
| ordinary-10 / generate | 5.90 → 5.75 | 0.00 | 22,104 → 22,197 | — |
| ordinary-100 / generate | 46.32 → 44.54 | 0.00 | 195,624 → 195,717 | — |
| ordinary-1000 / generate | 437.92 → 433.28 | 0.00 | 1,938,924 → 1,939,017 | — |
| appearance-heavy-10 / generate | 117.49 → 117.81 | 0.19 | 395,937 → 401,449 | — |
| appearance-heavy-100 / generate | 1118.49 → 1126.99 | 0.18 | 3,939,687 → 3,988,579 | — |
| repeated-resources / generate | 42.37 → 45.23 | 0.14 | 234,550 → 283,442 | — |
| repeated-resources / generate-zip | 42.43 → 45.57 | 0.14 | 234,694 → 277,989 | 456,007 → 529,362 |
| distinct-resources / generate | 14.16 → 17.07 | 1.03 | 85,482 → 118,933 | — |
| distinct-resources / generate-zip | 15.10 → 18.90 | 1.00 | 85,757 → 117,618 | 176,571 → 231,443 |
| large-resource-2MiB / generate | 291.07 → 433.18 | 96.30 | 2,802,124 → 2,803,373 | — |
| large-resource-2MiB / generate-zip | 308.61 → 589.24 | 96.23 | 5,982 → 7,176 | 2,109,013 → 2,111,062 |
| large-svg-200KiB / generate | 25.43 → 46.59 | 18.68 | 210,185 → 211,129 | — |
| large-svg-200KiB / generate-zip | 25.49 → 57.00 | 18.84 | 5,436 → 6,324 | 216,030 → 217,524 |

Alternating paired Node-vm jobs exclude runtime/compiler initialization, discard one warm-up pair and retain five samples per producer/case. Capture time sums both source traversals; digest time includes registration and producer validation. JSON serialization and actual stored-ZIP writer times are separately retained in performance.json. Compact JSON and ZIP sizes are different measurements; the UI writer stores rather than compresses entries. Resource probes use the same payloads for both producers and noncolliding source prefixes in the distinct-resource benchmark.

Hashing, byte decoding/comparison, producer validation and evidence increase work. In particular, the 2 MiB ZIP case takes roughly twice dev.3's preparation time; the exact current medians above are development observations, not host responsiveness guarantees. Request evidence adds payload overhead even when resources deduplicate. No metadata or validation was dropped to improve numbers. E2a's larger appearance-heavy capture/serialization cost remains in both producers and is not optimized here.

Process-wide heap values before/after each job and their deltas are retained. They are affected by GC and test ordering and do not establish peak memory or isolated resource memory. Main-thread responsiveness, very deep/large real documents, host latency and peak memory remain unmeasured. Synchronous hashing/capture can delay event-loop timers; existing asynchronous deadline/source guards do not interrupt those synchronous sections. Optimizing repeated validation/serialization or chunking work needs separate measured follow-up without weakening preservation/publication guards.

All successful probes assert two source traversals, one font enumeration, zero binding lookups, zero document scans and no increase in resource byte/SVG/font API calls. ZIP size lookups decrease from two to one per distinct image hash on ordinary healthy inputs. Initial performance observations are preserved as performance-initial.*; their distinct-resource case accidentally exercised old prefix collisions and is not used for final overhead claims. Final performance.json fixes those prefixes and includes a large SVG case.

## Figma fixture and remaining gates

The Figma skill created the separate **E2b Resource Integrity** root `1289:29` on page `1278:2` in file `Tb4DXmBGjBDkJ9eoBQwFYO`. Nine nodes contain two placements sharing a landscape bitmap, a distinct portrait bitmap, duplicated triangle vectors and a distinct diamond vector. The connector source readback and 0.7x screenshot are retained and personally inspected; the composition has no overlapping/clipped samples. E2a's original frame/reference nodes were not modified.

Next user action: reload the dev.4 plugin, select the prepared root and export **Baseline**. Retain it before the documented image/vector edits, then retain Edited before resizing. The fixture-preparation README records exact IDs and proposed edits/sizes. No current exporter Baseline/Edited/Resized bytes exist for E2b yet; those gates remain pending. Duplicated vectors may share only when actual exported bytes match. Connector screenshots are not approved renderer references.

E2a's three paint source stages remain verified in its live ledger; ordinary/newer effects and other unrepresented appearance evidence remain pending. E2c ordered per-paint resources/placement, coordinated SDK admission, geometry/text/font preservation and capture/resource performance optimization remain separate milestones. Do not describe dev.4 as Studio-admitted, source-certified or a fidelity-certified 0.6.2 release.

Candidate import manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`. Stable 0.6.1 remains in dist; dev.3 is frozen under docs/evidence/e2b/before. Keep the candidate code.js and ui.html beside its manifest.

Current source SHA-256: `82d2d2d8fb01d2505434e739b14e5a7176784bdca686c6074197ef67561e6294`.
Candidate code.js SHA-256: `afe0b301d3477e9e9ea2f7ae8b28af46ef0e19169355aa097883d0b14e502f8f`.
