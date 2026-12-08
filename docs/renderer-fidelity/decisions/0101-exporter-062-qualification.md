# ADR 0101 — Exact exporter 0.6.2 admission and layout evidence

Accepted for local qualification on 2026-11-26. Stable distribution awaits the release gates.

SDK 2.0.1 remains the released comparison for 0.6.1 ZIPs. The candidate accepts source schema 1.0 and exact exporter 0.6.2 under the [ADR 0100 geometry contract](0100-rc2-axis-aligned-geometry-and-png-viewport.md). RC.1 and RC.2 retain their own identities. Invalid capture envelopes and incomplete resource closure block adaptation. Valid unsupported transforms keep whole-design fallback. The normalization record retains the actual producer version. Current canonical geometry owns edits, Reset, resize and restore. Existing bounded paint, layout and PNG owners apply.

On an accepted edit the React layout reader needs the canonical scene values. Profiling Car landscape white found repeated copies of immutable raw source records in its detached diagnostic projection. The private layout projection borrows those records only for its current package and computes the same property values, provenance, revision and eligibility. A new package produces a fresh projection. Public scene inspection continues to return detached data. The private seam introduces no host API, cross-session cache or additional visual owner.

The candidate uses identical canonical JSON schemas. Its Core build shares identical definitions in emitted JavaScript. The build check reconstructs both emitted schemas and compares every serialized property in order with its checked-in source.

The [qualification report](../../../tools/figma-exporter/docs/qualification-062.md) distinguishes real ZIPs, synthetic controller output, automated Chromium evidence and outstanding source review. No approved reference was promoted.
