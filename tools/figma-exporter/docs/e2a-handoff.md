# E2a handoff — 0.6.2-dev.3

Date: 2026-10-22. E2a is implemented and locally verified. It addresses F06 with actual serialized appearance evidence and truthful diagnostics. Live Figma source certification remains pending; this is a development candidate, not an SDK-admitted 0.6.2 release.

## Implementation and ownership

`src/code.ts` now owns the isolated `extensions.figma.appearanceCapture` producer extension, version `figma-appearance-capture-v1`. Each node has separate fills/strokes/effects records with sourceProperty, conceptual sourcePath and captured/partial/mixed/not-exposed/unavailable status. Captured and partial arrays preserve every original index, hidden/transparent entries and a detached value. Entries distinguish true omissions from safely retained unrecognized data and carry producer projection provenance. Empty exposed arrays differ from absent and mixed properties.

The pinned adapter inventory covers all nine Paint discriminants and eight Effect discriminants, including four gradient families, image/video/pattern/shader paints, both shadow types, normal/progressive blur variants, three noise variants, texture/glass/shader effects. A TypeScript-checker regression compares every inventory field against the actual 1.142.0 declarations. The generic value copier retains nested colors/colorSpace, transforms/stops/filter/placement parameters, optional absence, precision and inline aliases/references without resolving them. Appearance records are observational data; they grant no renderer or resource authority.

Each family is read once per node per source traversal, before resource awaits. Detached values feed existing normalization, first-image selection, conditional gradient-only rawFills and root background. No extra Figma scan, API binding lookup or resource extraction was added. The complete extension and projection evidence participate in the current publication fingerprint; newly preserved filter metadata changed during an await cancels the job. Existing event, operation, deadline, preview and retry guards remain in force.

Safe copying never invokes custom toJSON/functions/unexpected accessors or traverses live node references. Cycles, nonfinite numbers, unsupported values, symbol keys, array holes and depth beyond 32 have explicit paths/reasons. Unsafe primitive array elements cause an explicit omission of their containing array rather than shifted indices or JSON null. Unknown variants/extra fields retain safe metadata and remain partial/unrecognized. A present non-array/unreadable family blocks; malformed family-array properties also block. Projection-critical omissions block rather than invent defaults. This conservative rule also blocks explicitly unsafe values in optional legacy inputs; genuine optional absence keeps existing defaults.

The producer validator checks statuses, aggregate completeness, typed inventory/required-field evidence, JSON safety/depth, contiguous source indices, source paths, escaped pointers and projection provenance before source serialization/fingerprinting and final package assembly. Corrupted exporter-generated evidence fails INVALID_SOURCE_CAPTURE before custom serialization can run. This validator does not replace canonical validation.

## Diagnostics and projection compatibility

UNSUPPORTED_PAINT_PRESERVED / UNSUPPORTED_EFFECT_PRESERVED now identify a fully captured serialized metadata value, its exact extension pointer and its separate producer projection path. Partial entries use warning codes UNSUPPORTED_PAINT_PARTIALLY_CAPTURED / UNSUPPORTED_EFFECT_PARTIALLY_CAPTURED. SOURCE_APPEARANCE_CAPTURE_PARTIAL and SOURCE_APPEARANCE_CAPTURE_MIXED warn explicitly; unavailable reads produce SOURCE_APPEARANCE_CAPTURE_UNAVAILABLE and terminal SOURCE_CAPTURE_FAILED.

When a safely read family cannot feed the existing projection, SOURCE_APPEARANCE_PROJECTION_UNAVAILABLE retains its actual capture status in the failed diagnostic, with terminal-only projection disposition unavailable. It does not falsely classify a successful read as unreadable. Pinned effects do not expose mixed; an unexpected mixed effects value is recorded as mixed in the failed diagnostic and blocks because the old effect projection cannot be constructed. Error details may retain safely copied evidence, but no failed artifact is published.

Projection changes are separate from capture completeness. Per-entry changes identify defaults, derived values, approximations and omissions against their raw paths. Examples include SOLID alpha/default fields, rounded shadow channels, omitted progressive blur parameters and unsupported gradient-stroke transforms/stops. The existing projections remain intact. A captured video hash is metadata only; video bytes are not exported. Image filters/placement evidence likewise does not add image extraction or visual support.

Compatibility comparisons strip only the new extension, existing protocol identities/producer labels, and the documented changed message/details of the two preserved-metadata codes and root-background fallback diagnostic. Five valid-input scenarios compare dev.2/dev.3 JSON and ZIP, projection/resource/preview content and host-call sequences. Unsupported projections are intentionally retained for strict consumers to reject. New terminal codes and partial/mixed warnings are deliberate changes. Production UI bytes and manifest identity are unchanged.

## Current evidence

See [the evidence index](evidence/e2a/README.md), [capture examples](evidence/e2a/capture-examples.json), [consumer report](evidence/e2a/sdk.json), [browser report](evidence/e2a/browser.json), [performance samples](evidence/e2a/performance.json) and [integrity report](evidence/e2a/verification.json).

- Both F06 tests failed against dev.2 first: ordinary/unsupported fill/effect payloads and gradient-stroke data lacked complete source evidence.
- Strict TypeScript 5.9.3 + Figma typings 1.142.0 checking passes. Complete exporter suite: **82 passed, zero failed**, including 81 regular tests and one paired performance observation. All 28 E1.1 timeout/cancel/late-result cases remain, with no subsequent calls, correct cleanup and successful retry. Six healthy E1.1 compatibility cases remain.
- Capture tests cover typed fields/variants, SOLID-only/IMAGE-only evidence, hidden/transparent multiple paints, gradient strokes, high precision, aliases, all statuses, unsafe/custom values, depth/cycles/getters/live-node rejection, invalid generated evidence, escaped paths, detachment, one family read per traversal, await mutation rejection and JSON/ZIP identity. Every unreadable family yields one failure, no artifact, cleanup and corrected retry. These are mocks, not source fidelity certification.
- Seven production-HTML headless Chromium checks pass with zero page errors and one real ZIP download. Current-controller partial/mixed/failure payloads are forwarded through synthetic transport. Existing diagnostics display and failure/retry UI suffice; production HTML is unchanged. This is neither a live Figma run nor renderer pixel evidence.
- Using current SDK source, all five synthetic packages retain the new extension unchanged under direct normalization. Ordinary and supported image/linear-paint samples pass strict V1 and V2 canonical validation. Four node records retain the extension in rawFigmaExtension and unmappedProperties, without semantic mapping. Full text, missing-resource and newer unsupported appearance projections keep their existing strict failures; deleting only the new extension produces identical V1 diagnostics. Rich-text source projection and resource failures remain separate work.
- Public SDK source loading and import still reject actual dev.3 with SOURCE_EXPORTER_VERSION_UNSUPPORTED and zero persistent asset writes. No version spoofing or admission relaxation is used. Four exact historical 0.6.1 fixtures still pass source and canonical validation; existing Now Hiring/Cover ASSET_REF_UNRESOLVED warnings remain. These are historical consumer checks, not current producer source captures.
- The root portable suite passes using its direct Node equivalent. The strict realistic-ZIP suite fails at its hash-gated fixture lookup: `/Users/niels/Documents/Templates/V2 Tests/template-package-carrousel-v0.6.1.zip` is unavailable. It did not run the strict lifecycle. No substitute, golden promotion or tolerance change was made.
- Deterministic candidate rebuild, archive/four original members, stable build, dev.1/dev.2 snapshots, historical evidence and 285 protected renderer files/seven audit files are checked by `scripts/verify-e2a.mjs`. Tracked HEAD diff remains empty; changes remain within the pre-existing untracked exporter project. No dependency installation or change was needed.

The pnpm sandbox/store mismatch documented in the README was avoided with equivalent direct Node commands; exact commands are retained in the evidence index. Optional browser/SDK checks use existing root test dependencies, outside the plugin build graph. Source/build/test/document/evidence hashes are retained in build-identity.json and verification.json. The original modular build remains unavailable.

## API basis and assumptions

The implementation was checked against official [Paint](https://developers.figma.com/docs/plugins/api/Paint/) and [Effect](https://developers.figma.com/docs/plugins/api/Effect/) documentation on 2026-10-22 and the pinned typings. Their type inventories agree with the adapters. Pattern/shader availability can depend on beta/API support; typings and mock records do not establish host availability. The copier expects appearance value records and deliberately refuses unexpected accessors or non-data/live objects. Real-host fixtures must confirm the actual exposed records.

## Performance observations

| Descendants / appearance | Capture ms dev.2 → dev.3 | Total ms dev.2 → dev.3 | Serialization ms dev.2 → dev.3 | Compact bytes dev.2 → dev.3 |
| --- | --- | --- | --- | --- |
| 10 / ordinary | 0.40 → 2.71 | 1.08 → 5.60 | 0.046 → 0.078 | 13,404 → 22,104 |
| 100 / ordinary | 2.59 → 21.61 | 6.28 → 43.95 | 0.408 → 0.636 | 115,284 → 195,624 |
| 1000 / ordinary | 23.06 → 197.35 | 64.56 → 414.10 | 3.952 → 6.023 | 1,138,584 → 1,938,924 |
| 10 / heavy | 2.04 → 57.56 | 5.32 → 120.20 | 0.385 → 1.097 | 100,247 → 395,937 |
| 100 / heavy | 14.94 → 529.09 | 40.46 → 1127.11 | 3.228 → 10.529 | 981,977 → 3,939,687 |

Alternating paired Node-vm JSON exports exclude runtime/compiler initialization and discard one warm-up pair, retaining five samples per label. Capture time sums both source captures, including traversal/normalization/detachment/validation/serialization. Total includes final validation/fingerprinting and mocked awaits. Serialization is an isolated compact JSON.stringify of the resulting package. Package sizes are compact template JSON, not compressed ZIP sizes or resource bytes. Appearance-heavy children each contain all nine paint types, three gradient strokes and all effect variants.

The overhead is substantial, especially for appearance-heavy inputs. Metadata/provenance retention increases payload size, and safe copying plus repeated producer validation increases CPU work. This is reported as a development cost, not hidden by dropping evidence. Future optimization should profile and reduce repeated DTO validation/serialization while preserving safe-copy rules, source completeness and fingerprint semantics. Large/deep real documents, peak memory and Figma-host responsiveness remain unmeasured; the current synchronous captures also cannot be interrupted mid-traversal by an event-loop timer.

Paired host-call sequences are exactly equal, with one font enumeration, zero binding lookups, zero extra document scans and two source traversals per successful export. Tests assert these invariants for ordinary scaling and appearance-heavy cases; the regular suite separately checks image/SVG/preview behavior. No concurrency, readiness sleep, font/network lookup or resource extraction expansion was introduced.

## Preservation and remaining gates

The working 0.6.1 `dist/` and its immutable source remain intact. Dev.2 is frozen in `docs/evidence/e2a/before/` (35 source/build/test/document files); its snapshot record also protects 45 prior E1.1 evidence files, including the frozen dev.1 build. Earlier reports remain historical rather than being rewritten as current claims. The audit's F06 describes the earlier producer; E2a addresses appearance capture only, not broader node-level source preservation.

| Pending gate / owner | Required evidence or work |
| --- | --- |
| Live ordinary appearance / producer fixture owner | Figma file key, node IDs, source state/identity, actual dev.3 ZIP and hashes, edit/resize/re-export observations |
| Live hidden/multiple paints / producer fixture owner | Actual order/visibility/alpha, placement/filter/alias evidence across edits/resizing and re-export |
| Live gradient strokes / producer fixture owner | Radial/angular/diamond transform/stop precision in actual exports; no renderer support claim |
| Live mixed text fills / producer fixture owner | Real mixed family status; per-run capture remains outside E2a |
| Live newer effects / source/API owner | Available noise/texture/glass/progressive/shader features; retain availability limits and source identity |
| E2b / producer resources | Collision-safe asset identity, complete failure table and dangling-resource policy; F02 remains open |
| E2c / producer usage | Ordered per-paint resource links and independent placement; additional image extraction remains open under F03 |
| Later producer admission / coordinated SDK owner | Real producer contracts/fixtures with strict canonical validation, edit/resize/export evidence and explicit version admission |
| Capture performance / producer owner | Profile validation/serialization and test deep/large real documents without omitting metadata or weakening safety |
| Other audit milestones / respective producer owners | Node styles/variables/components, geometry precision/layout/background, rich text/font identity and field descriptors remain outside E2a |

Every live scenario above is **pending**: no source designs or file/node identities were supplied for E2a. No unrelated open Figma file, historical ZIP, mock or embedded preview was substituted. There are no current-run source-fidelity, edit/resize/PNG, Studio acceptance or renderer visual-support claims.

Candidate import manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`. Keep its neighboring code.js/ui.html together. Stable 0.6.1 remains at `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist/manifest.json`. Candidate identity and location are unchanged; the package reports its real dev.3 producer version and remains deliberately blocked by SDK/Studio admission.
