# E4c handoff — 0.6.2-dev.11

**Local preservation/diagnostic implementation complete; live editable-field certification remains pending for the user's real templates.** F12's declaration/target/default evidence is retained. Active editableFields and all rendering/resource/font projections remain dev.10-equivalent. No Figma mutations or new source fixture corpus. No public SDK/API/canonical schema/renderer/admission/reference/tolerance changes. Candidate: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`, same manifest identity/production HTML.

## Result and ownership

Root-only `extensions.figma.fieldCapture` (`figma-field-capture-v1`) retains every trimmed case-insensitive `field:` candidate in exported hierarchy order. Each entry retains exact raw name/type/ID tokens, legacy parse or null, node/source identity and escaped declaration pointer, actual emitted/suppressed/rejected/unrecognized decision, selected descriptor/declaration pointers and target/default provenance. Raw trailing whitespace is retained. Groups store recognized IDs/membership/types/default agreement once, without per-node sibling-list duplication. Empty marker input produces an explicit empty root ledger.

The legacy selector remains case-sensitive for the prefix, normalizes recognized type case and trims IDs, checks TEXT compatibility before reserving an ID and selects the first compatible occurrence across types. Invalid first declarations can be skipped; incompatible Images can warn yet emit. Its actual Object.values ordering can differ from hierarchy traversal for integer-like keys: sourceOrder and legacyOrder preserve both rather than inventing a DFS selection rule. Existing INVALID_FIELD_MARKER/DUPLICATE_FIELD_ID diagnostics remain unchanged.

Text/textarea targets link exact captured text; Number/Date retain source display provenance and defer typed parsing to the consumer. Boolean links structural producer visibility, without claiming a new raw Figma capture or substituting opacity. Color links every raw SOLID source index, corresponding projected index, fill-capture status and mask/declared relationship context; hidden/transparent candidates remain included. Image links current first-image projection plus existing E2c fill/stroke usage candidates/final root resource capture. Empty/incompatible slots remain explicit without new slots or extraction. Defaults and resources are referenced instead of copying source text, paints or asynchronous backfill results into the ledger.

The pure legacy field projection is cached during source capture, included with ledger in the endpoint fingerprint, cloned for assembly and validated before source serialization/assembly/package publication. Image backfill is the original behavior; no ID/label/property/default/constraint/font-editability migration occurs. Target/default paths identify producer evidence. SDK normalization may qualify IDs and reconstruct/reorder descriptors, so the ledger is intentionally not canonical field-index authority.

Generated validation recomputes the ledger and projection, verifies root-only ownership and JSON safety, exact ordering/parse/group/target/default/source references and permitted image backfill, and retains existing resource closure. Safe malformed/ambiguous declarations warn/info via SOURCE_FIELD_PROJECTION_LIMITATION/SOURCE_FIELD_DECLARATION_LIMITATION. Unsafe required source values fail SOURCE_CAPTURE_FAILED + SOURCE_FIELD_CAPTURE_UNAVAILABLE; malformed generated evidence INVALID_SOURCE_CAPTURE; JSON/ZIP drift RESOURCE_SERIALIZATION_FAILED. Existing field-bearing errors may carry validated SOURCE_FIELD_DECLARATION_EVIDENCE without resource payloads, preserving the original code. Invalid/partial source capture gets no validated-preservation claim. Cancellation/source-change/timeout/stale guards stop immediately without optional evidence work. One terminal outcome/no failed artifact/cleanup/corrected retry remain intact.

## Current-code audit and SDK consequences

Audit F12's statement that a discarded descriptor is unavailable to current normalization is too broad. Current SDK V2 independently rediscovers exact portable marker names, then merges same-default Boolean visibility targets. This was already implemented before E4c. Compatible repeats can therefore survive the legacy producer's single descriptor. Conflicting Boolean defaults, nonportable IDs and unresolved Color targets still fail their existing strict contracts. Original audit/programme records remain unchanged; api-audit.json records this discrepancy and exact source hashes/locations.

Source Color/Number/Date helpers are called only in integration tests; their heuristics are not copied into the producer. The supported sample proves generic Color resolves to source index 0, `$12.50` becomes 12.5 and the suppressed second Boolean node becomes one additional V2 target. Producer fields and SDK-normalized fields/validation are identical when only fieldCapture is removed. Raw names are a repository authoring convention; the official [Figma name property](https://developers.figma.com/docs/plugins/api/properties/nodes-name/) and pinned typings expose a string, not a Figma field-binding API.

| New SDK scenario | Strict V1 | Strict V2 | Existing behavior |
| --- | --- | --- | --- |
| All seven field types, compatible Boolean repeat | Pass | Pass | Type-qualified IDs, source defaults, exact Color index, merged Boolean targets |
| Conflicting Boolean visibility defaults | Pass | Fail | field-v2.duplicate-id |
| Multiple SOLID Color candidates | Fail | Fail | Generic property unresolved; field-v2.color-binding-ambiguous |
| Certified mask-source Color | Fail | Fail | Generic property unresolved; field-v2.color-binding-mask-source |
| Legacy ID containing a space | Pass | Fail | field-v2.invalid-id |
| Ambiguous Number/Date display strings | Fail | Fail | field.invalid-default-value |

The new ledger survives direct normalization unchanged. Valid scene provenance retains it as unmapped evidence, adding no semantic authority. Public dev.11 ZIP import remains blocked with SOURCE_EXPORTER_VERSION_UNSUPPORTED and **zero asset writes**. Admission changes require a separately scoped coordinated milestone.

## Current-run verification

- **444 exporter tests pass**, zero failures/skips: all 391 prior cases plus **53 E4c cases**. Strict TypeScript passes. Three F12 preservation regressions failed against frozen dev.10 first: suppressed declarations/actual selection, cross-type collision, and paint/visibility/default references.
- Parameterized existing helpers cover all seven types, cased/whitespace/multiline/malformed markers, skipped incompatible first occurrences, numeric-key ordering, Boolean agreement/conflict, hidden/multiple/mixed/mask Color, empty/incompatible/filled Images, ambiguous Number/Date displays, escaped paths/detachment, 14 generated-corruption modes, unsafe/custom serialization, source changes during existing awaits, terminal cleanup/retry and JSON/ZIP drift.
- Frozen compiled dev.10 versus dev.11 compares active fields/fonts/node/canvas/prior evidence exactly after removing only new extension/version/documented diagnostics. Every resource/preview/manifest member and existing API call sequence matches on healthy inputs; existing empty-image failure code/call sequence matches and corrected retry succeeds. Shared resource/text mock helpers are unchanged.
- All **28 interruption cases** retain zero subsequent calls: 24 current awaits and four historical removed ZIP-size waits. GRID still blocks before extraction/fonts/preview. Capture/resource/layout/background/font/text guards stay intact.
- **16 actual headless Chromium production-HTML checks**, zero page errors, use current controller messages over synthetic transport. Safe field evidence displays on unchanged empty-image failure; output/success clears, no failed download, retry enabled; corrected retry downloads an actual synthetic ZIP with every member matching controller bytes. No UI production edits. This is browser-verified transport/UI, not Figma-host or source pixels.
- **22 current SDK samples**: V1 has 14 strict successes/eight negatives; V2 has 12 strict successes/ten negatives. Twelve pass both gates. Four exact historical 0.6.1 packages remain source/strict-valid. Five pre-E4c negatives, including E3a Edited/Resized sizing conflicts, remain unchanged. V1/V2 outcomes are reported separately; no negative is relabeled support.
- Portable direct-equivalent runner passes from repository root. Strict realistic-ZIP stops before lifecycle because exact `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is missing. No substitution or golden update.
- **36896-file dev.10 snapshot** is frozen before implementation. Original archive/stable build, earlier snapshots/live receipts, lock/dependencies, manifest/UI, 285 protected renderer files/seven audit files and tracked HEAD remain exact. The final verifier records deterministic rebuilds and current input/evidence hashes. Original modular build inputs remain unavailable; this is the documented reconstruction.

## Paired performance

| Input / action | Total ms dev.10 → dev.11 | Compact JSON bytes dev.10 → dev.11 | ZIP bytes dev.10 → dev.11 |
| --- | --- | --- | --- |
| ordinary-10 / generate | 42.09 → 42.79 | 135,762 → 135,872 | — |
| ordinary-1000 / generate | 3316.84 → 3292.38 | 12,272,712 → 12,272,822 | — |
| text-shared-100 / generate | 785.30 → 819.98 | 2,030,188 → 2,111,626 | — |
| text-shared-1000 / generate | 7627.66 → 7879.97 | 20,310,088 → 21,140,326 | — |
| text-mixed-100 / generate | 928.39 → 943.74 | 2,219,729 → 2,301,167 | — |
| sparse-markers-1000 / generate | 3329.52 → 3313.06 | 12,274,155 → 12,286,185 | — |
| dense-markers-1000 / generate | 3308.94 → 3520.79 | 12,485,746 → 13,928,909 | — |
| repeated-resources / generate | 350.44 → 348.04 | 1,378,468 → 1,378,578 | — |
| repeated-resources / generate-zip | 363.89 → 360.60 | 1,373,015 → 1,373,125 | 2,413,617 → 2,413,806 |

Nine successful rows reuse existing synthetic scaling/text/resource helpers plus sparse (10 markers/1000 nodes) and dense (1000 repeated Boolean markers) variants. One warm-up pair discarded, five alternating measured pairs. Capture sums both traversals; explicit validation/digest times overlap capture/total and must not be added. JSON serialization and the actual stored-ZIP writer are measured separately. Complete samples include process-wide heap before/after/deltas, affected by GC; these are not peak memory or Figma-host measurements.

The 1000-text-field case grows **7.63s → 7.88s** (about **3.3%**) and **20.31MB → 21.14MB** compact JSON (about **4.1%**). Dense 1000 repeated Boolean markers grow **3.31s → 3.52s** (about **6.4%**) and **12.49MB → 13.93MB** (about **11.6%**), including retained suppression diagnostics and group evidence. Marker-free compact output grows 110 bytes for one explicit empty root ledger. Small negative timings are measurement noise, not an optimization claim. Earlier E4b's substantial text capture/query/validation costs remain; no metadata was dropped or checks weakened to hide them.

Every healthy row asserts two traversals, one enumeration, four existing segment calls per nonempty TEXT/job, unchanged image/SVG/size/preview calls, zero scans/binding queries or loading, and bounded cached source reads. Name getter counts are unchanged and reported separately: legacy traversal already reads names repeatedly, whereas the new ledger uses detached producer names. Root ledger occurs once; dense group membership is stored once and collection/grouping is linear in nodes/evidence size, with at most seven types per group. Both producers' GRID case blocks after one traversal with zero font/resource/preview calls. Synchronous capture remains uninterruptible by the asynchronous deadline.


## Remaining release gates

No real Figma field edit/resize/reset/offline/PNG certification was performed. Real-template testing later must validate marker ownership, repeated bindings, Color/Image edits, typed source defaults, fonts/rich text and the existing layout/background limits. Source-certified effects and optional image-transform compatibility remain pending; E3a's strict sizing negatives and two later render-bound discrepancies remain explicit. All source receipts are preserved.

Performance work and coordinated SDK admission are separate next milestones, not implicit changes authorized here. Active descriptor migration, rich-text runtime/edit inheritance/axis matching and source-led F04 geometry/F08 background authority correction also need explicit scope. The candidate is not a source-fidelity-certified or SDK-ready 0.6.2 release.

Source SHA-256: `f26a18c31f795a39a7de308349081ccb4356336a8030356f1935ae3e2faca640`.
Candidate code SHA-256: `8c7d8d969a77ab6b3c4b8c85177fba45c338ccad70babc12a3940bb2cb12749a` (241948 bytes).

[Contract](e4c-contract.md) · [Evidence/commands](evidence/e4c/README.md)
