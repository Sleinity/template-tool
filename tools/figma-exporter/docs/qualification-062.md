# Exporter 0.6.2 and SDK qualification — 27 November 2026

**Local candidate passes the supplied Car landscape white workflows. Stable release remains on hold.** For existing work, open the original 0.6.1 ZIP or saved session directly. Re-export when a template needs the new source evidence and its host runs a compatible SDK.

| Exporter | Released SDK 2.0.1 | Candidate SDK (planned 2.1.0 fixed train) |
| --- | --- | --- |
| 0.6.1 | Supported | Supported with the original projection |
| 0.6.2-rc.1 | Unsupported | Existing RC.1 contract |
| 0.6.2-rc.2 and final 0.6.2 | Unsupported | Strict capture and indexed-resource checks, full-precision geometry for eligible designs, fractional logical PNG sizing |
| Unknown or malformed successor | Rejected | Rejected before asset persistence |

The changeset stages 2.1.0. Local verification archives still carry workspace package version 2.0.1. Archive hashes distinguish them from released 2.0.1. Keep stable host installations on their released train until a versioned SDK passes certification. Make that SDK available before distributing the final exporter.

## Real pair and observed differences

The supplied ZIPs identify the same Figma root, `987:6810`. Their 1920 × 1080 embedded previews, image bytes and SVG bytes are identical. The 26 nodes expose 11 fields covering all seven types. Field identities, bindings and effective defaults match. Image defaults use different asset IDs that resolve to the same bytes. The ZIP grew from 2,300,947 to 2,975,333 bytes (+29.3%). Export duration cannot be inferred from package timestamps. [Paired evidence](evidence/qualification-062/car.json)

The newer ZIP records a fixed vector width of 125.92366790771484 px. Legacy normalization gives 126 px. The packed SDK uses the corresponding width for each version. Only 450 output pixels changed between the two default PNGs, within x 1120–1245 and y 1008–1039. Against the embedded Figma preview the raw mismatch count was 352,640 for the old package and 352,644 for RC.2. The mean absolute RGBA channel differences were 0.91334 and 0.91336 on a 0–255 scale. This demonstrates more precise geometry; it does not demonstrate a closer overall image. These raw counts are diagnostic and do not replace the approved comparator.

## Current-run checks

- Production Chromium 149.0.7827.55 loaded the original 0.6.1 ZIP in the hash-verified released SDK. It edited the headline and saved single and Family records in IndexedDB. The packed local SDK reopened those records. Default, edited and reset legacy PNG pixels matched the released SDK exactly. Independent RC.2 edits, Reset and restore passed. Mixed Family switches old → new → old → new and reopen reproduced the selected design’s pixels. The actual repository Rethink Sans 600 binary was checked by SHA-256 before upload.
- Early baseline attempts encountered released-renderer readiness or supersession rejection during font startup. The retained harness waits for current readiness and records one allowed retry of a released default capture. A candidate capture failure fails the run. Historical readiness guards remain active.
- The staged final-version controller produced a 0.6.2 ZIP in a mock Figma host. The packed SDK completed ten Chromium lifecycle checks, including 201 × 101 raster output for a 200.25 × 100.5 logical canvas, image replacement, Reset, resize, Family restoration and stale export rejection. The actual live Figma files supplied here were produced by 0.6.1 and RC.2. [Final-version evidence](evidence/qualification-062/final-producer.json)
- The private layout reader now borrows immutable geometry history and raw source evidence within one package revision. Editable canonical values and their dependents continue through normal projection. Public scene inspection returns detached data. Forty alternating pairs on the supplied RC.2 ZIP reduced median layout projection from 10.45 to 5.78 ms. [Projection measurements](evidence/qualification-062/layout.json)
- In a minimal production host, 18 measured scripted textarea edits per build gave median input-handler acceptance of 10.05 → 9.60 ms, updated preview text in the DOM of 29.4 → 25.85 ms, and export readiness of 36.9 → 32.85 ms. Browser timing is workload-specific. This probe measures DOM updates, not display presentation or a complete Studio typing/IME and paste benchmark. The raw samples accompany the [paired evidence](evidence/qualification-062/car.json).
- 587 exporter tests passed. The complete `pnpm sdk:verify` and `pnpm packages:pack:check` commands passed. Portable SDK tests, package builds/typechecks, Studio and example builds, strict qualification-host compilation, supported API, package boundary and release-contract checks passed. An isolated packed consumer compiled seven delivered guide examples and passed ZIP import/edit/save/reload. The unchanged curated bundle limits passed. Core import/validation measured 424,260 bytes (103,542 gzip) against limits of 470,766 (107,513 gzip). Core now shares identical V1/V2 schema definitions at build time. Both emitted objects compare exactly to the checked-in JSON including property order.
- The mask and image-replacement browser regressions both passed after correcting the test harness to reopen the intended Studio view and target the authored field controller. Mask identity survived reload with zero Figma requests. All three image fields passed replacement Fill/Fit, Reset and reload, including a newer replacement winning and a pending decode arriving after Reset. [Browser regression receipts](evidence/qualification-062/browser-regressions.json)

## Rapid typing and multiline paste

A separate production React profiling build exercised both supplied ZIPs before and after the optimization. Chromium sent 15 individual keystrokes and pasted two more lines in each of 16 runs. All 256 input events produced the expected value, including every intermediate character. Every final PNG matched its saved/reopened output, differed from Reset, and matched the other build for that producer. [Interaction samples and PNG hashes](evidence/qualification-062/input-burst.json)

| RC.2 typing and paste (median unless stated) | Before | After |
| --- | ---: | ---: |
| Keydown to updated native input | 2.8 ms | 2.8 ms |
| Field mutation handler (p95) | 17.1 ms | 16.7 ms |
| Paste to updated preview text in the DOM | 27.3 ms | 23.6 ms |
| Paste to observed export readiness | 92.1 ms | 86.3 ms |
| React renderer commits per burst | 47 | 47 |

Three alternating measured runs per configuration followed a warmup. Keydown-to-input p95 was 3.1 → 3.2 ms on RC.2 and 3.2 → 3.2 ms on 0.6.1. One browser long task occurred in each measured burst on both versions. These results support faster preview catch-up for this template. They do not establish lag-free editing across hosts, real IME use, or compositor presentation time.

The first ZIP import into each fresh document was measured separately, with warm origin storage and font setup excluded. Median times were 137.4 → 122.3 ms on RC.2 and 95.0 → 110.7 ms on the legacy control. Import completes before the renderer mounts, and the compared builds differ only in the subsequent React layout projection. The opposing timing shifts and small sample do not support a cold-import speed claim. The legacy control retained identical PNGs and keydown-to-input timing.

## Stable release decision

The historic fidelity gate stopped at its required Carrousel 0.6.1 ZIP, SHA-256 `6bd49eaf67453273f9da99da117d5db35abea9d85cf58af4412336e405f4f904`. The supplied landscape Car has a distinct source identity. The 24 captures, 12 renderer comparisons, three scene comparisons and 12 settlement comparisons remain unverified for this candidate.

The Matrix 2 live source is unavailable. Live source comparisons for an edited and narrowed Now Hiring frame, paired Cover and SOLID evidence, and a live export made by the final plugin remain outstanding. Current visual evidence comes from supplied ZIPs and automated Chromium. Stable SDK and plugin distribution remain pending.

## Reproduce

Use the installed Node toolchain and standalone exporter dependencies. Preserve the real input bytes. The local originals and the packed SDK used here are retained under `release-verification-artifacts/exporter-062-car-pair/`. The archived released train is under `release-verification-artifacts/sdk-2.0.1-field-rules-20261019/`.

From the exporter directory, build the two self-contained Figma qualification archives. Extract one and select its manifest in Figma Desktop’s development-plugin menu.

```sh
node scripts/package-062.mjs ../../release-candidate-artifacts/exporter-062-qualification
node --test test/*.test.mjs
```

The pair verifier takes the original ZIPs, the released archives, a report destination and local SDK archives. Use a fresh report destination for a rerun.

```sh
node test/qualify-zip-pair.mjs "$OLD_ZIP" "$NEW_ZIP" "$RELEASED_SDK" "$PAIR_REPORT" "$LOCAL_SDK"
node test/qualify-zip-pair.mjs "$OLD_ZIP" "$NEW_ZIP" "$RELEASED_SDK" "$BURST_REPORT" "$LOCAL_SDK" --interactions
node test/measure-layout-projection.mjs "$NEW_ZIP" "$TIMING_REPORT"
EXPORTER_QUALIFICATION_BUILD="$PLUGIN_ZIP" EXPORTER_QUALIFICATION_SDK_ARCHIVES="$LOCAL_SDK" EXPORTER_E5B_BROWSER_OUTPUT="$FINAL_REPORT" node test/e5b-browser.mjs
```

From repository root, `node scripts/repository/check-packed-schema-inputs.mjs` checks the schema build representation. `pnpm fidelity:baseline -- --gate sdk-061` requires the separately identified historical source corpus. Follow the [programme handoff](../../../docs/renderer-fidelity/HANDOFF.md) before certifying any output change.
