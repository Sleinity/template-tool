# Template package exporter — local development

**2026-11-26 qualification update.** Car landscape white now has a paired real 0.6.1 and RC.2 export. Installable local RC.2 and final-version test builds and the compatible SDK are described in [the qualification report](docs/qualification-062.md). Stable distribution remains gated.

Current producer: **0.6.2-rc.2 / E5b**. The producer changes only version from RC.1. Local SDK source selects precise local geometry for an entirely eligible axis-aligned package, with whole-package legacy fallback otherwise. Canonical edits remain authoritative. RC.2 PNG separates exact logical content from ceil-sized pixels. Existing background ownership, visual owners, resource/preview bytes, UI, manifest identity and capture/job guards remain unchanged.

Start with the [E5b contract](docs/e5b-contract.md), [current handoff](docs/e5b-handoff.md), [evidence/commands](docs/evidence/e5b/README.md) and [job protocol](docs/export-jobs-contract.md). Local implementation is separate from source certification, which remains **NO-GO**. No published SDK artifact or final 0.6.2 admission changed.

| Build | Manifest | Status |
| --- | --- | --- |
| Stable 0.6.1 | dist/manifest.json | Immutable supplied baseline and prior smoke evidence |
| Candidate RC.2 | dist-next/manifest.json | Bounded geometry/PNG integration; live certification pending |
| Frozen RC.1 | docs/evidence/e5b/before/dist-next/manifest.json | 923 active files copied; 75018 historical files hash-referenced |
| Frozen dev.12 | docs/evidence/e5a/before/dist-next/manifest.json | 784 active files copied; 73853 historical files hash-referenced |
| Earlier candidates | Prior milestone before/dist-next directories | Preserved source/build/history |

Import in Figma desktop → Plugins → Development → Import plugin from manifest:

```text
/Users/niels/Documents/Projects/template-tool/tools/figma-exporter/dist-next/manifest.json
```

Relaunch **Template package exporter 0.6.2 (development)**. Keep code.js/ui.html beside the manifest. Export fresh RC.2 baseline → edited → resized from the existing representative templates; preserve each package. Include fractional root dimensions to verify logical sizing and PNG pixels. No new fixture frame is required. The supplied Now Hiring, Cover and Car baselines remain RC.1 originals. [The source ledger](docs/e5a-source-inputs.json) links each frame. Matrix 2's original source is gone by user confirmation; its old ZIP remains regression evidence only. Do not reconstruct or silently replace that gate.

**Published SDK/Studio support is unchanged.** This worktree's unpublished SDK source accepts exact 0.6.1, RC.1 and RC.2, rejects development/final/future identities before storage, and requires applicable RC capture envelopes and indexed resource closure. Strict canonical validation stays separate. Only the bounded RC.2 geometry normalization is promoted; other captures remain observational. No publishing, tags, schema widening, references or tolerances were changed.

Standalone reconstruction: original modular build inputs remain unavailable. Installed TypeScript 5.9.3/Figma typings 1.142.0, lock and dependencies remain unchanged. Use direct installed-tool equivalents without reinstalling dependencies:

```sh
export PATH="/Users/niels/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
sh docs/evidence/e5b/run-producer-checks.sh
node scripts/verify-e5b.mjs
```

Current-run verification and performance measurements are recorded in the handoff and generated evidence ledger. Automated controller tests, synthetic SDK/browser evidence, archived source regressions and live Figma certification are distinct. The exact Carrousel archive is missing, so strict realistic-ZIP and complete historical fidelity gates cannot pass. No gate or reference was weakened.

Earlier E2/E3 receipts, including E3a's Edited/Resized strict sizing negatives and two render-bound discrepancies, remain immutable. Continue with fresh source-led RC.2 verification, background authority, broader geometry, typography/fields/effects, optional image-transform compatibility, performance and final release work.

## Historical dev.12 development notes

The following retained guidance describes the dev.12 milestone. E5a's current contract/admission/status above supersedes its next/version statements.

## Development and verification

Standalone reconstruction of supplied concatenated source; original modular build inputs remain unavailable. TypeScript 5.9.3, Figma typings 1.142.0, dependencies and lock remain unchanged. Preserve the documented pnpm sandbox/store limitation; installed tools provide direct equivalents:

```sh
export PATH="/Users/niels/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json
node --test test/*.test.mjs
node scripts/build.mjs
node scripts/audit-e4d.mjs
node scripts/verify-e4d.mjs
```

Recorded verification: **464 passing tests**, including all 444 earlier cases and 20 focused E4d cases; strict type checking; deterministic builds; **16 headless Chromium production-HTML checks**; **22 SDK samples** (14 V1 successes, 12 V2 successes, explicit negatives), four historical packages and zero-write dev.12 rejection. Portable checks pass; strict realistic-ZIP remains blocked by the missing exact Carrousel ZIP. Mocks and browser transport are not source/renderer fidelity certification.

Healthy jobs now validate source families at three boundaries: initial source, complete assembled package and final source recapture. Existing validator and guard function bodies are unchanged. Both ZIP integrity checks remain; failure-only safe field evidence can independently revalidate. Two source traversals, four segment queries per nonempty TEXT/job and one enumeration remain. Resource/font/preview calls and source reads are unchanged; no scans, binding/style queries or loading were added.

Paired dev.11/dev.12 scaling, text, sparse/dense marker and resource results are in the handoff. Full metadata and package size stay unchanged. Timing improvements do not remove the retained metadata/host-query costs or certify Figma responsiveness. Heap values are GC-sensitive/process-wide. No chunked capture or timeout semantic change is included.

Next: separately scoped coordinated SDK readiness/admission and the user's real-template campaign. Geometry/background authority, active descriptor migration, rich-text rendering/axes, source-certified effects and optional imageTransform compatibility remain independent. No source-certified or SDK-ready 0.6.2 release is claimed.

## RC.1 baseline receipts — 2026-11-24

[The current baseline ledger](docs/evidence/e5a-live/README.md) supersedes the earlier pending-receipt notes: user-supplied Now Hiring, Cover and Car:liggend:zwart baselines are preserved and pass producer/strict SDK import checks. Car is additional coverage; SOLID and Matrix 2/Carrousel gates are unchanged. Now Hiring Edited/Resized and browser/source certification remain pending. No production behavior or approved reference changed.
