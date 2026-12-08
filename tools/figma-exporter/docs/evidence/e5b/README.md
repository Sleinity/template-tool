# E5b evidence — unpublished RC.2

The generated verification ledger binds current local acceptance. Overall source/release certification remains NO-GO. New actual-controller and version-converted probes are synthetic; the three real RC.1 baselines remain unchanged. No Figma mutation, fixture registration, approved reference, dependency, public API/schema or published artifact change.

`before.json` records 75941 pre-existing plugin files: 923 active copies and 75018 historical hash references, plus 254 SDK sources and 5194 tracked identities. `before/`, `sdk-before/` and `sdk-dist-before/` preserve the current RC.1 state and distributions. Existing user changes remain in the baseline. `regressions-before.log` records three failures against the frozen SDK. Older implementation/source records are immutable history, not freshly rerun evidence.

Run from `tools/figma-exporter` using installed tools, without reinstalling dependencies:

```sh
export PATH="/Users/niels/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
sh docs/evidence/e5b/run-producer-checks.sh
node --test test/e5b.test.mjs
sh docs/evidence/e5b/run-browser-checks.sh
EXPORTER_E5B_BROWSER_OUTPUT=docs/evidence/e5b/sdk-browser.json node test/e5b-browser.mjs
EXPORTER_E5B_PERFORMANCE_OUTPUT=docs/evidence/e5b/sdk-performance.json node test/e5b-performance.mjs
EXPORTER_E5B_SCALING_OUTPUT=docs/evidence/e5b/scaling.json node test/e5b-scaling.mjs
EXPORTER_E5B_PRODUCER_PERFORMANCE_OUTPUT=docs/evidence/e5b/producer-performance.json node test/e5b-producer-performance.mjs
node scripts/e5b-build-evidence.mjs
node scripts/verify-e5b.mjs
```

The browser needs normal local Chromium launch permissions. All external HTTP is blocked; a localhost document is intercepted, with ephemeral memory assets and repository only. Run performance alone after builds/tests finish; initialization is excluded from samples. Process heap is GC-sensitive, not peak Figma memory. Full metadata stays retained.

The producer command retains current controller JSON/ZIP examples, diagnostics/messages, interruption and execution evidence. Existing E4d/E5a compatibility reports keep their historical baseline labels; the current producer version is RC.2. `e5b-sdk.mjs` bundles actual current/frozen SDK source and exposes one private capture adapter only in test bundles. It is not a public bypass or production dependency.

From repository root, run Core → Browser → React type checks/builds sequentially, then API/boundary/archive/release checks. Current-run commands/results are retained with logs. Portable and strict realistic-ZIP commands use installed Node equivalents. Guarded baseline/renderer/scene/settlement/appearance runs never update references. Exact Carrousel absence remains a failed qualification dependency; the missing Matrix 2 source remains unavailable.

The source contract uses pinned Figma typings 1.142.0 and [official containing-parent transform semantics](https://developers.figma.com/docs/plugins/api/properties/nodes-relativetransform/). The PNG adapter follows the installed html-to-image `toSvg`/`applyStyle`/`toCanvas` implementation: style dimensions override clone dimensions after an integer outer viewport, producing a same-sized raster at 1:1. Existing ratio, font embedding, media decoding and raster revision guards remain.

Current-run summaries, compatibility details and remaining gates are in [the handoff](../../e5b-handoff.md). Local completion does not certify rotated/root-transformed geometry, page/root background ownership, source alpha, source fonts or real-template lifecycle pixels.

Current summary: 586 producer-suite cases / 48 E5b cases pass; 16 production-HTML and 10 SDK browser checks pass. API/build/boundary/archive and portable commands pass. 22 direct SDK examples retain 14 V1 / 12 V2 successes and explicit negatives. Seven historical 0.6.1/RC.1 canonical/scene/resolved-tree/source-diagnostic comparisons are exact.

`run-repository-checks.mjs` and `run-guarded-browser-checks.mjs` run from the **repository root**, retaining every command/exit code. Full exact fixture comparison remains blocked by Carrousel; scene/settlement/source-evidence followups lack fresh matching captures. Initial localhost EPERM failures were retried with normal local browser permission. Font, core routing, text trim, layout and primitive browser regressions pass. Historical media replacement fails on duplicate `Top image` selectors; mask scenarios time out on the historical editor-panel selector. Neither is a passed gate. No automatic-approval rejection occurred.

`sdk-checks.json` records sequential installed package scripts and API/boundary/release/archive commands. Packaging uses existing pnpm with version management disabled; no install, manifest version update or publication. `sdk-build-identity.json` binds all SDK source and current distributions and retains pre-build distribution hashes. `compatibility.json` compares complete JSON/ZIP producer outputs with frozen RC.1, allowing only the version. `verification.json` verifies frozen history, 285 protected identities, seven audit records, all original real archives, public/schema/persistence boundaries and current evidence.

`performance-summary.json` reports all measured ratios and size growth. Paired legacy imports pass the 10% regression threshold; new RC.2 metadata causes about 11% canonical JSON growth and material source/scene cost at 1,001 nodes. No metadata or validation was removed to hide overhead. Producer output sizes/API calls remain exact.
