# ADR 0099: Unpublished exporter 0.6.2 RC admission

## Status

Accepted for the local, unpublished SDK candidate only. Source certification is **NO-GO**. Publication, tags, final 0.6.2 admission and reference promotion are not authorized by this decision.

## Context

Exporter milestones E1–E4d retained source evidence and tightened export integrity while deliberately preserving legacy projections. ADR 0097 admits only exporter 0.6.1. The loader, native canonical SOLID provenance and opaque source-compositing recognizer each encode that producer assumption. Widening only the loader would produce inconsistent downstream interpretation.

## Decision

One private, exact producer policy admits source-schema 1.0 Figma packages from `0.6.1` and `0.6.2-rc.1`. Development versions, final `0.6.2`, future versions and malformed identities remain blocked before persistent asset writes or font linking. Existing 0.6.1 contracts remain intact. No public policy override is exposed.

The RC requires the known versioned appearance, geometry, layout, background, resource, font, text and field capture envelopes in their applicable locations. Validate JSON safety, source identities, required property/status envelopes, ordered indices and resource/evidence references before adaptation. This is a consumer envelope check, not a second implementation of Figma's capture/projection algorithms. Producer validation and strict canonical validation remain separate and mandatory. Valid mixed, partial, unexposed, inapplicable and nullable evidence stays distinguishable.

RC resource closure also checks the indexed ZIP: a manifest is present, each resource resolves to one unique asset member, indexed byte sizes agree, and there are no extra asset members. This adds no payload reread or decoded-media authority. It is not cryptographic payload authentication; the read-only intake tool additionally checks extracted resource SHA-256 values.

The native canonical SOLID and opaque source-compositing recognizers consult the same policy while retaining every existing property predicate and visual owner. Native resolved provenance records the actual producer version. Preserve all original 0.6.1 revision inputs and complete resolved trees. The additive capture extensions remain unmapped scene provenance; none becomes paint, layout, font, field or canvas authority.

Stage the unchanged dev.12 producer as `0.6.2-rc.1` at the existing candidate manifest. No published SDK archive is modified. SDK package versions remain unchanged in the worktree; built output is an uncertified local candidate, not a new registry release.

## Invariants and non-goals

No canonical/public type or schema changes, new visual capability, new fixture design, rendering correction, persistence migration, new backend, relaxed tolerance or approved-reference change. Preserve original archives, stable exporter, development snapshots, source receipts and user changes. Keep all capture, GRID, resource, stale-source, cancellation, timeout, cleanup and retry guarantees.

## Evidence and remaining gates

See [the E5a contract](../../../tools/figma-exporter/docs/e5a-contract.md) and [handoff](../../../tools/figma-exporter/docs/e5a-handoff.md). Unit/controller, native SDK, headless browser and real Figma evidence are reported separately.

The existing Now Hiring, Cover and SOLID source frames are accessible, but fresh RC exports and source-led lifecycle/visual review remain pending. Matrix 2 root `1099:218` is absent and the user confirms its original source no longer exists. Its archived ZIP remains regression evidence only; reconstructing or replacing it requires separate scope and cannot retroactively certify that source. The exact hash-gated Carrousel archive is also unavailable, so the complete historical SDK gate cannot currently pass. Do not narrow that gate or label the RC certified.
