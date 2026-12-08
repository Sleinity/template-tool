# E1 candidate handoff — 0.6.2-dev.1

Date: 2026-10-22. **Implementation and local verification complete; real Figma/source acceptance remains open.** This is the first bounded implementation milestone from the [audit](../../../docs/architecture/exporter-source-audit.md), covering F01 and F11. It is not the complete 0.6.2 release or closure of every audit finding.

## Context, objective and scope

The user reports that the preserved 0.6.1 development plugin runs in Figma and its ZIP is accepted by Studio. No exact source/ZIP identity was retained for that report. The goal here is reliable operation lifetime and truthful results before changing source semantics. The [contract](export-jobs-contract.md) records invariants, protocol and compatibility.

One job captures detached serialized inputs and root metadata before resource awaits. An operation/root/input/capture identity accompanies results and statuses. Only one job can run; duplicate requests are ignored within a bounded 128-ID history, distinct overlapping jobs receive an explicit busy outcome, and a 30-second asynchronous deadline frees hung work. A timed-out promise may continue inside Figma, but its result cannot publish or overwrite a newer job.

Page node changes, style changes, selection changes and page changes invalidate work. Immediately before publication, a second serialized projection must equal the captured projection and the selected root/page must still match. Per-job event subscriptions and deadlines are removed on every terminal path. No full-document loading or document-wide event subscription is added.

The UI accepts only current operation/input/frame results. Input changes cancel pending work. Draft hydration uses a UI-requested revision, so delayed or duplicate draft responses cannot overwrite edits or a newer A→B→A selection. Changed restored inputs invalidate an in-flight job. Invalidation, retries and failures clear old output and success labels. Package checker errors, preview exceptions and ZIP conversion/assembly failures stay failed. Pasted motion is labeled unverified; a download request is labeled Download started.

## Implementation map and ownership

| Boundary | Source location | Authority |
| --- | --- | --- |
| Detached package assembly | `src/code.ts:2436` | Captured nodes/root metadata feed existing field/resource/serialization logic |
| Revision-bound draft response | `src/code.ts:2592`, `src/ui.html:1380` | UI input revision decides whether restoration is current |
| Source capture and publication | `src/code.ts:3079`, `:3092`, `:3098` | Observable changes or differing endpoint projection reject artifact publication |
| Job lifecycle | `src/code.ts:3113`, `:3196` | Backend owns running/terminal status, active job, listeners and deadline |
| UI terminal/output state | `src/ui.html:941`, `:957`, `:968`, `:1488` | UI owns current-input acceptance and local ZIP/download-preparation errors |
| Producer/build identity | `package.json`, `src/code.ts:12`, `scripts/build-lib.mjs` | Source/package versions must agree; output records current source hashes |

Source-normalization, canonical validation and renderer visual owners remain unchanged. Their current exact-version boundaries are material: `packages/template-core/src/bundle/loadTemplatePackageBundleSource.ts:365`, `packages/template-core/src/primitives/resolvePrimitiveAppearance.ts:87`, and `packages/template-core/src/compositing/resolveSourceCompositing.ts:177` name **0.6.1**. This candidate reports **0.6.2-dev.1** and is excluded by the current public source admission. Supporting a new producer requires separate fixture-led consumer work, not a version disguise or relaxed canonical validator.

## Compatibility and non-goals

- The working 0.6.1 `dist/` artifacts and original archive members remain byte-identical. Candidate builds write `dist-next/`, with a separate development-plugin UUID/name. No plugin was published.
- Successful mocked JSON/ZIP/draft/resource output matches the original under the same pinned compiler after removing internal operation identifiers and normalizing the declared producer/motion-label differences. Resource bytes and existing JSON-versus-ZIP transport behavior are retained.
- Explicit changes include blocking checker errors and preview exceptions, visible terminal failures, rejecting source/input changes, revision-bound draft hydration, and motion/download wording. Existing non-blocking extraction warnings remain; E2 must address complete failure/resource truth.
- No precision, coordinate, text/font, ordered paint/image placement, resource identity, unsupported-node, schema or renderer behavior changes. No approved reference, fixture, tolerance, font identity, renderer readiness or network policy changes.
- This captures the existing serialized projection, not a new complete immutable raw Figma graph. Existing source omissions/losses remain audit findings.

## Current-run automated and browser evidence

See [verification](e1-verification.json), [test log](e1-tests.log), [build log](e1-build.log), [browser evidence](e1-browser.json), and [performance samples](e1-performance.json).

| Check | Current result | Evidence boundary |
| --- | --- | --- |
| Strict TypeScript check | Exit 0 | TS 5.9.3, official Figma typings 1.142.0; host availability is not proven |
| Node tests with performance observation enabled | 30 passed, 0 failed | 29 build/controller/UI checks plus one performance observation; actual compiled controller and production UI executed against mocks |
| Candidate build | Exit 0; 509 ms CLI build | Self-contained ES2017 main/UI/manifest/build identity; two successive candidate builds byte-identical |
| Headless Chromium 149.0.7827.55 | Four interaction checks passed; zero page errors | Real DOM, native base64 and a real local ZIP download with synthetic controller messages |
| Stable build/original members | 4 stable artifacts and 4 source members verified | No bytes changed |
| Protected renderer/audit evidence | 285 protected files and 7 historical audit files verified | Exact SHA-256 comparison against prior audit integrity record; tracked HEAD diff remains empty |

Mocked controller scenarios cover source changes during image/font/SVG lookup/PNG waits, detached paint values, delivered node/style ABA events, selection resync, undelivered endpoint selection/page changes, removed roots, duplicates/busy rejection, timeout/retry/late completion, input cancellation, malformed package/motion, preview/event-API failures and listener/timer cleanup. UI scenarios cover stale identity/frame/input results, native base64/assembly/download-preparation failures, failure after backend success, retry, stale output clearing, and delayed draft hydration.

The browser check exercised the actual Generate then Export ZIP buttons. An input edit blocked the old operation; native browser base64 failure remained failed even after backend success; retry initiated one successful browser download. These are UI interaction checks, not visual comparisons or a Figma plugin run. Initial browser startup was blocked by macOS sandbox process permissions; the local check succeeded with normal process permissions. An initial test also needed to open the collapsed motion section before filling it; the corrected check passed.

Final commands used the direct Node equivalents documented in the README because pnpm detected a sandbox/store mismatch. Its attempted offline reinstall lacked a cached tarball; the same two pinned dependencies were restored using the frozen lockfile without script execution or version changes. No production dependency was added. The optional browser check uses the existing root Playwright installation and stays outside the plugin build graph.

## Performance observations

Alternating paired Node-vm JSON exports, one warm-up pair discarded and five pairs retained per flat scene. Initialization/compilation is excluded; mocked awaits are included. No real image/font/preview I/O is measured.

| Flat descendants | 0.6.1 median | Candidate median |
| --- | --- | --- |
| 10 | 0.54 ms | 1.10 ms |
| 100 | 2.53 ms | 6.82 ms |
| 1,000 | 30.94 ms | 69.95 ms |

Source serialization traversals increase from one to two per successful job; detachment/comparison also allocate and serialize data. Existing UI descendant counting remains additional work. Changes do not trigger repeated document scans on every event: callbacks mark the active job invalid, and endpoint comparison runs only for publication. The observed roughly 2–3× mocked CPU cost is a real development tradeoff, not a Figma latency certification. Candidate output is 87,408 bytes main code, 69,537 bytes UI and 481 bytes manifest, versus 81,405 / 65,758 / 475 for the preserved build. Peak memory, deep hierarchy behavior and large live-design latency were not measured.

## Remaining acceptance and next bounded work

No atomic document-snapshot API is established. Figma events are asynchronous/batched. Endpoint comparison cannot establish that an undelivered transient ABA edit or an omitted source property never changed. Events on unrelated nodes/styles can conservatively cancel a job. The deadline bounds asynchronous waiting, not a synchronous traversal that blocks the event loop. Browser download initiation cannot certify eventual file save. These limitations remain explicit.

Live Figma verification is still required for the candidate's page/style event behavior, mutation races, preview/resource consistency, cleanup/retry, large/deep scenes and repeated successful export/relaunch sequences. Preserve a real source design, candidate ZIP bytes/hash, export identity, and edit/resize/export evidence. Neither mocks nor the user's earlier 0.6.1 smoke report close this gate.

The next audit implementation is **E2a: typed raw capture/status/diagnostic truth (F06)**, followed by collision-safe resource identity/failure preservation (E2b/F02), then ordered per-paint resource links and placement (E2c/F03). Each needs its own bounded contract and real-source fixtures. A coordinated new-producer admission milestone must audit the SDK/Studio and native visual gates, retain strict canonical validation, and verify real edit/resize/PNG/offline behavior before shipping 0.6.2. The prior audit's portable/realistic-ZIP results remain historical; no renderer regression or reference-promotion command was run during this exporter-only milestone.

Import candidate: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json`. Preserved working build: `/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist/manifest.json`.
