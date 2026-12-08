# E0 development build verification — 2026-10-22

Context: [exporter source audit](../../../docs/architecture/exporter-source-audit.md). Objective: a deterministic Figma-import package built locally from supplied source, preserving baseline export behavior.

## Scope and compatibility

Added only `tools/figma-exporter/`: immutable archive members and hashes, working source/UI, standalone package/dependency lock, TypeScript checking, deterministic build/watch tools and baseline tests. No original modules were recovered. The original brief's build/deploy instructions were not executed.

The current producer version remains 0.6.1. Source code differs from the supplied bundle in two header comment lines only; compiled main code equals the baseline compiled with the same pinned compiler. UI bytes remain exact. The development manifest explicitly denies external network access, adds a development name suffix and omits source `isTool`; its original ID, API, private-API flag, document access and relaunch commands remain. Those packaging adaptations are not verified in the live Figma importer.

Renderer, source normalization, schema, release scripts, workspace membership, root lockfile and approved evidence remain unchanged. Prior untracked audit files are preserved. No publication, reference promotion, new backend, renderer capability or source-fidelity claim is included.

## Automated verification

`pnpm check` passes in this standalone project:

1. Strict source type check with TypeScript 5.9.3 and official `@figma/plugin-typings` 1.142.0. Declaration checking uses `skipLibCheck` for the installed host/DOM declarations; no source errors are suppressed.
2. Nine passing tests: complete/repeat-identical artifacts and plain-script syntax; immutable source hashes/compiled equivalence/UI identity; actual startup/controller JSON and ZIP equivalence for empty, full and failed-media mock fixtures; actual UI STORE ZIP Unicode/resource/sidecar round trip with CRC checks; JSON/ZIP semantic and resource-byte equivalence after explicit transport normalization; draft persistence/restoration equivalence; polling watcher detection of atomic source-file replacement.
3. Deterministic `dist/manifest.json`, `code.js`, `ui.html` and `build-identity.json`. The identity records compiler/source/lock/output hashes without volatile timestamps or machine paths.

Mocks include text/font ranges, image crop transform and raw bytes, SVG strokes, mixed SOLID/linear paints, fields, sidecars and failed image extraction. Their initial fixture data is synthetic; neither those tests nor the supplied legacy 0.6.1 fixtures certify live Figma semantics for this build. An initial test harness comparison treated objects from separate VM realms as unequal; plain JSON capture at the mocked host boundary corrected the test harness without modifying exporter behavior.

Dependency installation fetched only the two pinned development dependencies from the package registry with lifecycle scripts disabled. Builds/tests require no network after installation. No root dependencies or lockfiles changed. The native file-watcher smoke initially hit this environment’s `EMFILE` limit. The four-input watcher now uses `fs.watchFile` polling; its regression test and a real `pnpm dev` source-touch/rebuild smoke pass. The watcher was then intentionally stopped. Node v24.19.0/pnpm 11.25.0 were used. Build duration/output sizes in `verification.json` are development observations, not comparative renderer performance results.

## Live evidence and remaining work

Figma desktop was observed available, but this task has not imported, run or published the local plugin. No user design was edited. Real-host startup, codec availability, manifest acceptance, theme appearance, file downloads and a real new ZIP→renderer import remain unverified. The existing source assumes `btoa` and optionally uses `TextDecoder`; type declarations and mocks do not certify their sandbox availability. Record actual Figma errors before proposing a separate host adaptation.

Import `../dist/manifest.json` using the [project instructions](../README.md). Use a disposable source file for startup/export checks because the existing controller writes relaunch metadata. Capture source/design/ZIP identity, compare initial and edited content, image replacement/reset, resize and PNG, then confirm offline reimport before any source-fidelity claim.

This closes the **local reconstructed development-build** sub-milestone of E0 only. Original-build recovery and real-host source certification remain open. After the live baseline, proceed to a separately scoped E1 export-job consistency change; do not apply the audit roadmap wholesale in this task.
