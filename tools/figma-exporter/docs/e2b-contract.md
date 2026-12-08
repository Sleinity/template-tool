# E2b contract — resource identity and export integrity

Context: F02 in the source audit; E2a dev.3 is preserved with its three paint fixture stages. Objective: stage **0.6.2-dev.4** with complete, collision-safe resources and no successful dangling references. Scope: existing first-image and vector/boolean SVG extraction, producer evidence, JSON/ZIP integrity and failure diagnostics. Non-goals: additional paint extraction, per-paint usage/placement ownership (E2c), appearance/geometry/text/font projection fixes, capture optimization, renderer/canonical-schema/API changes, SDK admission or publication.

## Identity and extraction

Resource IDs are `asset:image:<SHA-256>` or `asset:svg:<SHA-256>` over exact detached payload bytes. A self-contained SHA-256 implementation requires no browser/Node crypto or network. Compare bytes before deduplicating; a digest collision with differing bytes fails RESOURCE_IDENTITY_CONFLICT. Identical bytes under different full Figma image hashes share an image resource; every contributing source remains evidence. No XML normalization or structural SVG equivalence is assumed.

Image extraction caches successful and unavailable outcomes by full source hash for this job. SVG extraction retains exact exported bytes via strict UTF-8 decoding/encoding, including BOM, without TextDecoder/TextEncoder dependencies. Invalid UTF-8 blocks. Empty/unavailable bytes never become deferred published assets. Full IDs and full Figma image hashes are aliases; eight-character IDs/aliases are gone. Producer validation rejects ambiguous aliases.

Intrinsic image size is read during extraction, checked finite/positive, and reused for ZIP. Unavailable/invalid size warns RESOURCE_DIMENSIONS_UNAVAILABLE; optional width/height and ZIP file dimensions are omitted, not null or fabricated. Request metadataWarnings retain intrinsic-dimensions-unavailable. Successful size values remain detached request evidence, including when content deduplication keeps a different first-usage compatibility asset record. Existing rendered sizes, image placement/first-source hash fields and SVG viewBox/rendered-bounds fallbacks remain compatibility projections. Content deduplication does not make those first-usage fields a general usage authority.

## Producer evidence

Only the root node gains `extensions.figma.resourceCapture`:

- schemaVersion: figma-resource-capture-v1.
- resources: dictionary keyed by full resource ID; each entry records kind (image/svg), digest (64 lowercase hex), byteSize and ordered sourceIdentities containing nodeId and full sourceHash for images.
- requests: ordered existing extraction requests, each with nodeId, kind, escaped JSON Pointer projectionPath to node.image/node.vector, sourceHash when available, status ready/unavailable, resourceId for ready, reason for unavailable optional metadataWarnings, and intrinsicDimensions for a successfully read image size.

Unavailable reasons are missing-source-hash, image-bytes-unavailable, svg-node-unavailable, svg-lookup-failed, svg-export-not-exposed, svg-bytes-empty, svg-export-failed or svg-invalid-utf8. No payload bytes, data URLs or SVG content enter failed-job evidence. The requests audit extraction; they are not ordered paint usage or placement contracts.

Ordinary failures finish the existing sequential extraction pass, then fail RESOURCE_CAPTURE_FAILED before fonts/preview/publication. Every otherwise attempted request is represented. Cancellation, source changes and deadline failures escape ordinary fallbacks immediately; their interrupted jobs do not claim a complete extraction table. No artifact publishes after failure. Existing cleanup/retry and operation-identity protocol is retained.

## Validation and serialization

Validate JSON safety, resource identity/content/size, source identities, aliases, request statuses/order/paths and all current node/image-field refs. Failed-job evidence is validated with unavailable outcomes allowed before terminal serialization. Successful evidence allows only ready outcomes and no deferred resource/reference. Malformed evidence or closure fails INVALID_RESOURCE_CAPTURE. Validation is producer-only and does not replace strict canonical checks.

ZIP serializers retain readable filenames and manifest version 1, emitting unambiguous full aliases. Validate manifest/member counts, paths, aliases, actual member bytes and their embedded source payloads before preview and again before publication. Invalid/missing serialization blocks RESOURCE_SERIALIZATION_FAILED instead of skipping a member. JSON and ZIP retain identical resourceCapture. No extra image-size host lookup occurs during serialization. Source captures remain exactly two successful traversals; the derived resource record does not replace or weaken the existing source fingerprint.

## Compatibility and acceptance

Preserve stable 0.6.1, all prior snapshots/evidence, E2a appearanceCapture/rawFills, projections and resource/preview bytes. Current first-image choice (including a hidden first image) remains unchanged. Document new IDs/aliases/evidence/version/diagnostics, unknown-dimension omission, byte-based deduplication and fail-closed behavior as deliberate differences. Strict UTF-8 prevents former fallback corruption; malformed SVGs now fail explicitly. Manifest identity/path and UI remain unchanged. SDK admission still rejects actual dev.4 with zero asset writes; do not spoof it.

Tests must establish three failing F02 regressions on frozen dev.3, exercise SHA vectors/collisions/dedup/order, metadata failures, unavailable/empty/rejected resources, UTF-8, detachment, malformed success/failure records, JSON/actual ZIP closure, failure/cleanup/retry and healthy dev.3 projection/byte comparisons. Preserve E2a and E1/E1.1 tests: 24 interruption cases exercise current APIs; the four obsolete ZIP-size-await cases remain against frozen dev.3 and are explicitly historical. New dev.4 serialization failures cover that removed boundary. No current ZIP-size await is invented for testing.

Current source normalization must retain the record unchanged; supported V1/V2 samples stay strict-valid and scene provenance retains it as unmapped evidence. Known text and unsupported effect projection failures stay explicit. Test resource aliases/manifest resolution directly without changing public version admission. Run typecheck, complete tests, deterministic builds, browser diagnostics/failure/retry/download checks, portable and realistic-ZIP suites (or recorded direct equivalents), and paired dev.3/dev.4 performance probes. Report API counts, two traversals, zero binding lookups/scans, CPU/size/serialization/heap observations and limitations. Do not omit evidence to hide overhead.

Real Figma source certification requires the separate prepared resource fixture, original ZIPs/source identity and baseline/edit/resize/re-export observations. The local plugin must be run by the user; those exports remain pending until supplied. Effects certification remains an E2a gate, ordered resources remain E2c and SDK admission remains a later coordinated milestone. Mocks, connector screenshots and historical packages cannot close those gates.

API basis (checked against pinned @figma/plugin-typings 1.142.0): https://developers.figma.com/docs/plugins/api/Image/ and https://developers.figma.com/docs/plugins/api/properties/nodes-exportasync/. Image.hash is documented as a unique content hash; it is preserved separately from the exporter-computed SHA-256. Original build reconstruction limits remain unchanged.
