# E1.1 handoff — 0.6.2-dev.2

Date: 2026-10-22. Local implementation and verification are complete. Live Figma/source acceptance remains pending. This task closes the two confirmed E1 review gaps; it does not close the broader exporter audit or release 0.6.2 to Studio.

## Changes and boundaries

The existing ExportJob authority now supplies a required internal current-job guard through image bytes/size, SVG lookup/export, asset registry/traversal, font enumeration, ZIP dimension queries and preview capture. Checkpoints run before calls and after both resolution and rejection. Typed job errors escape ordinary resource fallback handlers. An already-started host call may finish, but expired work stops before more API calls, conversion, cache/DTO updates or publication. The existing deadline, terminal protocol and listener cleanup remain the authorities; explicit cancellation can still wait for the in-flight call or deadline.

Missing or zero-length preview bytes now produce PREVIEW_CAPTURE_FAILED, matching preview exceptions. The job emits no ZIP artifact or success, and a fresh retry can succeed. Nonempty bytes are not PNG-format or visual-fidelity certification.

The main changes are in `src/code.ts`: the internal await/checkpoint helper near line 17, extraction helpers near 458/477/521, registry/traversal near 572/780, fonts/package assembly near 2452/2470, and ZIP preview handling near 3005. The internal callback type is not a public SDK or package interface. Package/source identity is 0.6.2-dev.2. Manifest bytes/ID and production UI bytes are unchanged from dev.1. Candidate output remains `dist-next/`.

No resource identity, missing-resource policy, geometry, paint, typography, canonical schema, SDK admission, renderer, fixture, reference, tolerance, font identity, backend or network behavior changed. Existing resource warnings and fallbacks are deliberately retained for active jobs; F02/F03/F06 and other audit findings remain subsequent milestones. No dependencies were installed or changed in E1.1.

## Retained evidence and current checks

The [evidence directory](evidence/e1-1/README.md) contains before/after identities, logs, structured job observations, performance samples, browser checks and SDK evidence. Its immutable `before/` snapshot retains 30 dev.1 source/build/test/document files. Earlier E0/E1 reports and logs are unchanged. Ignore rules are anchored to root build directories so the frozen dev.1 build is retainable in source control and usable by regression tests.

- **Reproduction first:** both new desired-behavior regression tests failed against dev.1. The timeout case showed subsequent size/SVG/image/conversion work; the empty-preview case incorrectly succeeded. See `regression-before.log`.
- **Strict type check:** exit 0 using TypeScript 5.9.3 and official Figma typings 1.142.0.
- **Tests:** 63 passed, zero failed: 62 regular checks plus one optional paired performance observation. The new matrix covers seven API boundaries × timeout/cancellation × late resolution/rejection (28 cases), including a newer retry held active while timed-out work completes. All cases recorded zero subsequent API/conversion calls, one terminal outcome, no expired artifact/relaunch write, correct listener/timer cleanup and successful retry.
- **Healthy compatibility:** six dev.1/dev.2 JSON/ZIP cases preserve semantic/resource output after normalizing producer identity, exact API/conversion call sequences and two source traversals. Ordinary active-job image/size/SVG/font failures retain dev.1 warning/fallback output. Original 0.6.1, Unicode, drafts and UI checks remain in the suite.
- **Browser:** five production-HTML interaction checks passed in headless Chromium 149.0.7827.55, with zero page errors. Synthetic controller messages exercise preview failure → actionable error → retry → real local ZIP download, plus stale-input and native base64 error handling. This is not a live Figma or visual reference comparison. Chromium ran with normal macOS process permissions.
- **SDK:** an actual compiled-controller/UI-writer ZIP from mock Figma inputs retains its real dev.2 producer identity. Current SDK source loading and the public V2 import pipeline explicitly block it with SOURCE_EXPORTER_VERSION_UNSUPPORTED; persistent asset writes remain zero. Four exact 0.6.1 fixtures still pass current source loading and canonical validation. Now Hiring/Cover continue to report ASSET_REF_UNRESOLVED warnings; these checks do not certify decoded media or render readiness.
- **Build/integrity:** deterministic ES2017 output; preserved working 0.6.1 artifacts, dev.1 snapshot, original archive members, historical audit evidence and protected renderer files are hash-checked by `scripts/verify-e1-1.mjs`. See generated verification for exact counts/hashes. Tracked HEAD diff remains empty; changes stay within the previously untracked exporter project.

The final commands use the direct Node equivalents documented in the README to avoid the earlier pnpm sandbox/store auto-reinstall issue. No install or dependency update was needed. Optional browser/SDK checks use existing root test dependencies and do not enter the plugin build graph.

## Performance observations

Alternating paired dev.1/dev.2 Node-vm JSON exports, excluding initialization, with one warm-up pair discarded and five samples retained per flat scene:

| Descendants | dev.1 median | dev.2 median |
| --- | --- | --- |
| 10 | 1.09 ms | 1.03 ms |
| 100 | 6.18 ms | 6.20 ms |
| 1,000 | 65.74 ms | 66.91 ms |

Healthy API-call sequences and two source traversals remain identical. The probe does not establish Figma latency, deep-tree behavior or peak memory. No concurrency, scan, polling or readiness delay was added. Main output is 89,165 bytes versus dev.1's 87,408; UI remains 69,537 bytes and manifest remains 481 bytes.

## Remaining acceptance and next work

No retained Figma source-design file/node identity was supplied for current candidate race tests. Live page/style notifications, repeated export/relaunch, actual edits/resizing during extraction, source-preview consistency and large/deep documents remain unverified. Do not substitute an unrelated open design or the synthetic ZIP for that evidence. Asynchronous/batched event delivery and omissions in the existing source projection still prevent an atomic-snapshot claim.

Current SDK/Studio admission and native SOLID/compositing certification remain exact 0.6.1; dev.2 is deliberately blocked. Coordinated admission needs a separately scoped producer/consumer contract and real-source fixtures, retaining strict canonical validation. No renderer comparison or reference-promotion command was run for this exporter-only milestone.

Next implementation: E2a truthful raw capture/status/diagnostic evidence, followed by E2b collision-safe complete resource identity and E2c ordered per-paint usage links. These are not included in E1.1.

Candidate import manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`. Preserved working 0.6.1 manifest: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist/manifest.json`.
