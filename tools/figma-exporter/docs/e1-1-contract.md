# E1.1 implementation contract

Context: the E1 review reproduced successful ZIP preparation without a preview when PNG returned empty bytes, and additional image reads after a timed-out job's first call completed. Objective: stage 0.6.2-dev.2 with bounded follow-up work and truthful preview failure.

Scope: required internal current-job checkpoints at resource boundaries, empty-preview failure, regression tests and retained evidence. Non-goals: resource identity/failure policy, raw capture, paints, geometry, typography, concurrency, SDK admission, schemas, renderer behavior or publication.

Invariants: one existing job authority; no expired artifact, relaunch write or second terminal outcome; unchanged healthy ordering/bytes/API counts; no new scans, polling or readiness sleeps; preserved 0.6.1 build, dev.1 snapshot, original archive and protected references.

Audit and implementation: trace every export-path await, including image bytes/size, SVG lookup/export, fonts, ZIP dimension queries and preview. Pass a required internal guard from the existing ExportJob through extraction. Check before starting calls and immediately after success or failure, outside catch paths that normalize ordinary resource failures. Stop before subsequent calls, conversion, cache/DTO updates and publication. The underlying already-started API promise is not cancellable. Cancellation may wait for its completion or the existing deadline; do not add another cancellation authority. Missing/empty preview bytes and preview exceptions use PREVIEW_CAPTURE_FAILED. Nonempty bytes are not visual or format certification.

Compatibility: bump source/package producer identity to 0.6.2-dev.2 and retain the candidate manifest ID/path. No public message, SDK API or package shape changes. Preserve current warning/fallback semantics for active jobs; the broader missing-resource policy remains E2. Current exact SDK/visual gates remain 0.6.1. Never disguise the producer version or weaken canonical validation.

Acceptance and automated tests: first reproduce both review gaps against dev.1. Exercise timeout and cancellation at every listed phase, late resolution/rejection, retry while older work remains pending, no further API/conversion/cache work, no duplicate terminal/relaunch writes and listener/timer cleanup. Preserve all previous controller/UI, draft, Unicode and JSON/ZIP tests. Compare healthy dev.1/dev.2 semantics and resource bytes, normalizing only the declared version/protocol differences. Test empty/absent/rejected preview failure and nonempty success. Run strict type checking, complete tests and deterministic builds; verify SDK rejection using current consumer source.

Browser checks: run production HTML with synthetic controller messages, including preview failure followed by retry/download. Live Figma page/style/race/relaunch and generated-ZIP checks need a retained source design; report unavailable scenarios precisely. No mocked/browser interaction test certifies source fidelity or atomic document snapshots.

Performance: compare paired healthy dev.1/dev.2 scaling probes and exact host API/source traversal counts. Expired queues must start zero subsequent calls after the in-flight operation settles. Retain timings as development observations; introduce no latency/support claim.

Reporting: retain source/build/test hashes, commands, results, sizes, performance/call observations, stable/protected hash checks and browser/live status under docs/evidence/e1-1. Preserve earlier logs. Update README, current contract and handoff with the candidate manifest path and remaining E2/SDK gates.
