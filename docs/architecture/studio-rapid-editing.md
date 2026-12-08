# Studio rapid editing

The output editor paints the literal input locally and batches canonical
updates. The bottleneck was preparing the immutable template again when the
batch reached the SDK. A mixed 0.6.1/RC.2 Car Family showed the largest cost.

[ADR 0102](../renderer-fidelity/decisions/0102-reuse-v2-definitions-during-content-edits.md)
defines exactly what can be reused. The fingerprint is identical to the
historical JSON hash. Every content revision still goes through canonical
validation, layout and renderer readiness. Studio transfers its detached
recovery record directly to the autosave queue.

## Browser timing

Production output-editor builds ran in Chromium 149.0.7827.55 on macOS arm64,
using hash-verified ZIPs and fonts. The timing experiment completed 45 measured
runs after warmup. The current SDK with the 100 ms timer and the candidate
with 75 ms both kept the 325 ms ceiling during continuous typing. The test
sent keys every 27 ms and then pasted multiline text. Every intermediate input
value and final ready preview matched. CPU throttling is a stress control.
Preview readings use the DOM at an animation frame. Dispatch includes the
browser automation protocol.

| Workload | Retained build to selected timing, paste to preview | Retained build to selected timing, accepted updates |
| --- | ---: | ---: |
| Now Hiring RC.2, short burst | 130 → 99 ms | 1 → 1 |
| Now Hiring RC.2, sustained | 86 → 76 ms | 2 → 2 |
| Now Hiring RC.2, sustained under 4× CPU throttling | 218 → 181 ms | 2 → 2 |
| Now Hiring 0.6.1, sustained | 67 → 59 ms | 2 → 2 |
| Mixed Car Family under 4× CPU throttling | 349 → 250 ms | 2 → 2 |

Values are medians across three trials. In the throttled Family case, the median
trial p95 of accepted SDK update time fell from 126 ms to 45 ms. The median
trial p95 of the full key-dispatch command moved from 17 ms to 21 ms, while the
median longest task fell from 245 ms to 171 ms. These small samples do not
establish a general tail-latency guarantee. We selected the 75 ms trailing
pause for the output editor and kept the 325 ms ceiling and 650 ms autosave.

## Verification

Browser automation checked caret and focus retention, Chromium composition
events, controlled save failure and Retry, recovery from IndexedDB, and
immediate latest-value PNG export. Both supplied Now Hiring versions and the
mixed Car Family produced byte-identical before/after PNGs. The Family also
switched to 0.6.1 and back to RC.2 with the edited value intact. The
composition test does not exercise a physical keyboard or OS input method.

The portable suite, SDK and Studio builds and types, public API and package
boundary checks, archive inventory, isolated Node and V2 consumers, unchanged
bundle budgets, and documentation links passed. Now Hiring and Cover matched their approved
scene snapshots. Both editor and PNG captures also matched their approved
pixels. The Checks and Fields screenshots differ from their historical
references, and the same screenshots were reproduced byte-for-byte from the
retained pre-change sources. Cover's four settlement packets also match
pre-change data apart from timing measurements.

The historical settlement comparison still reports small Now Hiring
measurement differences, even where its editor and PNG pixels match the
approved references. The retained Checks and Fields structures match the
current geometry. The full retained Now Hiring run timed out, so the historical
editor and PNG settlement differences remain unclassified.

Current-run performance receipts and executable probes are in the local
`release-verification-artifacts/studio-rapid-typing-20261129` directory. The
paired timer probe predates the final single-session overlay reuse. It edits
the supplied singles with their imported assets, so the extra optimization
does not participate in those timing workloads.

The historical three-export gate requires the exact approved Carrousel ZIP.
It is absent at the registered path. The supplied Car ZIPs have different
hashes and are used only for their separately identified compatibility and
performance checks. No reference or tolerance is promoted.

## Recovery preparation and long pastes

Studio queues immutable accepted content and capture-time metadata for ordinary
edits. It builds the full recovery record when autosave reaches the write or
an explicit action flushes it. Changes to the source, selected design, assets,
or image placement still capture eagerly. A failed write retains its prepared
record for Retry unless a newer accepted edit supersedes it. The output editor
keeps its 75 ms trailing pause, 325 ms ceiling and 650 ms autosave. It shares
each field's current grapheme count between local validation and its visible
counter. The SDK reuses the segmenter without changing the counting contract
or saved format.

### Paired production-browser measurements

Chromium 149.0.7827.55 on macOS arm64 ran 18 before/after pairs after warmup,
with a 27 ms typing cadence followed by a 1,260-character multiline paste.
The builds used the same Studio output surface and hash-verified inputs.
The table reports medians across three trials per row, or the median of trial
p95 for the typing handler. Preview and readiness were observed on animation
frames. CPU throttling is a laboratory stress control.

| Workload | Typing handler p95 (ms) | Paste handler (ms) | Paste to preview (ms) | Paste to export-ready (ms) |
| --- | ---: | ---: | ---: | ---: |
| Now Hiring RC.2, normal | 0.8 → 0.7 | 0.4 → 0.3 | 78.6 → 73.9 | 95.2 → 88.7 |
| Now Hiring RC.2, 4× | 3.5 → 2.6 | 2.2 → 1.1 | 179.9 → 174.0 | 246.9 → 245.5 |
| Now Hiring 0.6.1, normal | 1.0 → 0.7 | 0.3 → 0.2 | 68.6 → 65.7 | 83.6 → 82.4 |
| Now Hiring 0.6.1, 4× | 4.2 → 3.5 | 2.0 → 1.1 | 146.3 → 139.4 | 214.3 → 208.9 |
| Mixed Car Family, normal | 0.9 → 0.8 | 0.4 → 0.2 | 113.2 → 88.5 | 123.9 → 98.3 |
| Mixed Car Family, 4× | 5.8 → 4.9 | 1.7 → 1.2 | 227.9 → 202.6 | 269.2 → 243.1 |

A fresh Chromium process repeated 12 pairs across both RC.2 Now Hiring CPU
settings and the throttled Family. The Family's median paste-to-preview time
fell from 237.3 ms to 211.9 ms and its median longest task from 161.5 ms to
141.0 ms. Family browser keydown-to-next-frame p95 varied between runs. It moved
from 10.0 ms to 9.4 ms in the first run and from 10.4 ms to 10.9 ms in the repeat.
The automation key-dispatch command, which includes transport and browser
processing, was about 1–2 ms slower at p95 in this workload in both runs. The
browser timing does not establish a repeatable input-to-frame regression.

Across all 30 updated trials, the only full recovery record was built at
least 650 ms after the last accepted change. The retained build built two
records during the burst. Both builds accepted two SDK content updates per
burst. All input strings and final ready previews matched. Under 4× throttling,
the mixed Family's median longest task in the first run fell from 153 ms to
134 ms. The full recovery capture still cost about 22 ms at the write. The
accepted SDK update took 40.0 ms at p95, including renderer-package projection
at 8.9 ms and resolved-tree construction at 5.1 ms. These spans overlap. Neither
stage explains the majority of the remaining delay. The small trial count and
frame-level sampling limit conclusions about minor differences.

### Lifecycle and output

Automated browser checks used both supplied Now Hiring ZIPs and a mixed
0.6.1/RC.2 Car Family. They covered caret position, Chromium IME composition,
grapheme limits with emoji, combining marks and newlines, image replacement
and Reset, Family selection, navigation flush, IndexedDB recovery reopen, and
immediate latest-value export. A controlled `TemplateStorageBlockedError`
exercised Studio's Retry after a newer edit. The portable storage tests
separately exercise native request ownership when an upgrade is blocked.

All three before/after PNG pairs matched byte for byte. The Now Hiring output
was 1000 × 1350 with SHA-256
`074832d464bb59aa01d33209b59816dac3b777fa4511293549a679d52024beac` for each
supplied producer version. The mixed Car output was 1920 × 1080 with SHA-256
`1ce8c75290e1fc4463e3ef7c131c8b0640476ee6b7f62b230692ce6ad88065e1`.
This run used Chromium composition events. Physical keyboards and OS input
methods were outside its coverage.

Portable tests, SDK package builds and typechecks, the Studio build and
typecheck, the built public API and package boundary checks, and repository
documentation links passed.

The retained source hashes, fixture and font identities, executable probes,
individual traces and PNG receipts are in the local ignored directory
`release-verification-artifacts/studio-recovery-typing`. Run the paired or
lifecycle probe from the repository root with
`node --input-type=module < release-verification-artifacts/studio-recovery-typing/paired.mjs`
or the equivalent command with `lifecycle.mjs`. This follow-up compares
equivalent template outputs under the current renderer. The historical
three-export gate has the same exact Carrousel fixture dependency noted above.

## November 30 preview scheduling decision

Retain the **75 ms output editing pause**. Shortening it helped an isolated key
or paste. In a phrase with short word breaks it also started an extra expensive
layout while the user was still typing. Neither shorter timer met the combined
preview and main-thread performance requirement. The continuous typing deadline
is 325 ms and recovery autosave is 650 ms.

An instrumented production build ran 126 measured trials after warmup on macOS
arm64, Chromium 149.0.7827.55, at 1440 × 900. Each comparison used identical
JavaScript, supplied ZIPs, exact fonts and a fresh browser context. The harness
changed only the timer argument inside the test build. It checked every input
value and compared text line rectangles and all rendered node bounds with the
final settled layout. Settled geometry matched across timing choices. Timing
starts at the input event. The first matching animation frame is a proxy for
visible output. It does not measure display hardware latency.

| Workload | Median paste to correct frame at 75 ms | At 50 ms |
| --- | ---: | ---: |
| Now Hiring 0.6.1, normal / 4× CPU | 103 / 203 ms | 78 / 181 ms |
| Now Hiring RC.2, normal / 4× CPU | 109 / 228 ms | 84 / 207 ms |
| Mixed Car Family, normal | 112 ms | 86 ms |
| Mixed Car Family, 4× CPU, ten pairs | 246 ms | 215 ms |
| Mixed Car Family, 4× CPU, ten fresh-process pairs | 244 ms | 225 ms |

The baseline-against-itself test showed an absolute paste difference of
2.4–7.1 ms across three pairs. A typical sampled frame interval was about
8 ms. Both primary comparisons exceeded those differences. Ordinary sustained
typing at 27 ms per key generated two accepted updates with each policy. In
two individual sustained trials the 75 ms baseline reached correct geometry
earlier despite its longer timer, primarily because it spent less time between
the React commit and the matching frame.

The deciding workload typed “a few short edits” at 27 ms per character with
63 ms word breaks. Both independent five-trial runs reproduced the extra
accepted update. The table gives medians from the second run, which also
measured the sum of browser tasks lasting at least 50 ms.

| Mixed Family, 4× CPU | 75 ms | 50 ms | 35 ms |
| --- | ---: | ---: | ---: |
| Accepted updates per phrase | 2 | 3 | 3 |
| Total time in long tasks | 230 ms | 351 ms | 360 ms |
| Longest gap between preview text updates | 460 ms | 344 ms | 343 ms |
| Last input to correct frame | 237 ms | 212 ms | 203 ms |
| Trial p95 key timestamp to next frame | 122 ms | 125 ms | 111 ms |

The shorter timers produced more frequent previews. The 35 ms case even
improved the key-to-frame sample, but used 130 ms more long-task time for
the same phrase. Advancing that work trades responsiveness during the edit
for earlier final feedback.

The next bounded investigation is the **cost of one accepted preview update**.
In the primary Family paste baseline the timer ran about 0.5 ms late, native
mutation to acceptance took 30 ms, acceptance to the first renderer layout
effect took 63 ms, and the first correct geometry sample followed 76 ms later.
These observations include scheduling and browser layout. Attribute the latter
two intervals to concrete React commits, browser layout and settling work before
changing renderer code. Absolute values from the earlier text-only probe use
a different completion condition.

[Benchmark driver](../../scripts/editor-performance/preview-latency.mjs) ·
[Measurements, source and build identities](evidence/studio-preview-latency-20261130.json)

To repeat the primary comparison with word breaks included, run
`CASES=family RATES=4 TRIALS=10 PAUSES=75,50,35 node scripts/editor-performance/preview-latency.mjs`.
Use `PAUSES=75,75` for the noise control or `CASES=legacy,rc2 RATES=1,4`
for both Now Hiring versions. Set `FIXTURE_DIR` when the four supplied ZIPs are
outside Downloads. Each run creates a fresh private output directory and checks
fixture/font hashes before starting.

Automated lifecycle checks on the retained setting reproduced the three PNG
hashes in the earlier lifecycle checks after an immediate export. They exercised
caret and IME handling, emoji and combining-mark limits, image replacement and
Reset, Family switching, controlled storage failure, Retry, and recovery reopen.
A second field edited while a first commit or recovery write was held survived
navigation and reopen. A separate 12-switch measurement-lifetime check observed
60 scratch canvases and zero retained after garbage collection. Portable tests,
the Studio typecheck and the production build passed. No manual keyboard or
display-latency review was performed. The historical Carrousel ZIP remains
unavailable for the separate release fidelity gate.

The separate development-server workflow failed its existing 500 ms preview
catch-up limit. Its corrected browser-side frame measurement recorded **702 ms**
at a requested 100 ms/key cadence on the 75 ms setting. Actual input intervals
had a median of 89 ms and a maximum of 858 ms. Earlier that workflow also
timed out loading its first page. These observations prevent claiming a clean
workflow performance pass. They do not establish which task delayed that frame.
The timing check now observes the matching frame in the browser independently
of automation roundtrips. Its editing thresholds remain intact.

A separate production-build check passed navigation with incomplete number and
date values, correction of both inputs, suggested preset selection, and reopening
the saved corrections.

On December 2 the complete seven-field and Family recovery workflows passed.
Preview catch-up measured **164, 158 and 134 ms** at 100, 200 and 300 ms/key
respectively. The rerun kept the 500 ms limit. The navigation test now waits for
focus to return to the invalid control before typing its correction, exercising
the guard's completed decision. The November 30 timing miss remains in the
measurement record. These runs do not establish its cause.

## December 2 · Work after an accepted edit

**Question.** Can the renderer show the final text at its correct size at least one sampled frame earlier during rapid typing? The primary workload pastes multiline text into the RC.2 design of the mixed Car Family with 4× CPU throttling. The benchmark also exercises individual keystrokes, short bursts, 27 ms continuous typing, and phrases containing 63 ms and 115 ms word breaks. Each browser context starts with an accepted seed value and a completed save. The tests verify each input value and hash the final line rectangles and bounds of every rendered node.

**Measurement.** The private production-build harness timestamps native content acceptance, renderer commits, layout-scene construction, primitive and mask checks, preliminary and final layout, text measurements, publication, and animation frames. It groups observations by accepted revision. A superseded revision can lack a settled frame. Browser layout, style and script totals cover the entire interaction and can overlap. Instrumented function times exclude timed child calls. A sampled frame measures browser progress rather than physical display latency.

**What the geometry probe costs.** In ten interleaved mixed-Family trials, reading geometry on each frame consumed a median total of 5.2 ms during the paste phase. The full probe observed the correct text and geometry at 219.5 ms. The lightweight probe observed the text at 183.3 ms and confirmed terminal geometry after readiness. The comparable ready endpoints were 219.5 and 220.3 ms. Counting the first text change as completed layout would overstate the improvement by roughly 37 ms on this workload.

**Which work repeated.** In the first ten-pair full comparison, an accepted paste typically triggered seven primitive revision checks, six renderer commits and four readiness publication calls. Primitive revision checks consumed 12.6 ms in total. Building the layout scene took 29.8 ms once, including roughly 0.9 ms for 27 package mask lookups. The preliminary layout received no text measurements. Both subsequent settlements received four. All ten pastes cleared four previous measurements and an empty line-observation collection in the same update. Those traces do not establish that one of the settlements or commits can be discarded safely.

The experiments ran inside the benchmark bundle. One control reused a primitive fingerprint solely by package identity to measure the potential saving. It advanced the correct paste frame by a median paired 8.3 ms, but its assumptions apply only to the closed test host. The eligible experiment paid the actual cost of proving the published package deeply immutable. A second eligible experiment shared mask resolution across one synchronous scene projection. Both continued to construct the current layout from the accepted package.

**Decision.** Keep the production renderer and edit scheduling as they stand. Each primary comparison used ten interleaved pairs after warmup and a duplicate baseline arm. Lower numbers mean an earlier correct preview. The differences below are medians of within-trial differences.

| Mixed Family, multiline paste at 4× CPU | First process | Fresh process |
| --- | ---: | ---: |
| Baseline, input to correct frame | 215.3 ms | 259.7 ms |
| Baseline sampled frame interval | 8.1 ms | 8.6 ms |
| Repeated baseline, paired difference | +0.1 ms | −2.5 ms |
| Repeated baseline, 95th percentile absolute paired difference | 12.4 ms | 69.1 ms |
| Cache after proving immutability, paired difference | +0.9 ms | −7.2 ms |
| Resolve masks once per scene, paired difference | +0.5 ms | −5.8 ms |

Neither candidate delivered a repeatable frame of improvement. The stronger reason to reject the cache came from the typing workload. With short word breaks, the cache increased the typical trial's 95th-percentile key-to-frame time by **10.9 ms** in the first process and **19.8 ms** in the repeat. Total long-task time per phrase also rose, by **52.5 ms** and **44.5 ms** respectively. The broader variation in the fresh process limits the precision of small differences. The unsafe identity-only upper bound is excluded from production consideration.

**Next target.** Profile the creation of the renderer's layout scene during one accepted edit. Excluding timed mask lookups, this took about 29–35 ms on the mixed Family. Break down the node transformation, property provenance copying and asset projection before choosing an implementation. The current traces measure their combined cost. They do not establish which part can safely be reused across edits.

**Reproduction.** Run each command from the repository root with the four hash-verified ZIPs in Downloads (or set `FIXTURE_DIR`) and the exact fonts in the local fidelity manifest. Each invocation launches a fresh browser, isolates each trial in its own context and writes results to a new directory. Keep the two primary runs sequential.

```sh
export CASES=family RATES=4 TRIALS=10
PAUSES=75,75,75 PREVIEW_VARIANTS=trace,reuse-primitive,light node scripts/editor-performance/preview-latency.mjs
PAUSES=75,75,75,75 PREVIEW_VARIANTS=trace,immutable-primitive,scene-masks,trace node scripts/editor-performance/preview-latency.mjs
PAUSES=75,75,75,75 PREVIEW_VARIANTS=trace,immutable-primitive,scene-masks,trace node scripts/editor-performance/preview-latency.mjs
CASES=legacy,rc2,family RATES=1,4 TRIALS=3 PAUSES=75,75 PREVIEW_VARIANTS=trace,immutable-primitive node scripts/editor-performance/preview-latency.mjs
```

The report generator accepts the resulting `results.json` paths as arguments. It checks paired geometry, reports timing differences within trials and rejects incomplete matrices carrying a run design.

**Coverage.** The four browser runs contain 146 measured trials after warmup. Each exercised six input patterns. In the three-pair controls, the safe cache's paired paste difference at normal / 4× speed was −1.0 / +1.0 ms for Now Hiring 0.6.1, −2.0 / −8.1 ms for Now Hiring RC.2 and +1.5 / +9.3 ms for the mixed Family. All completed arms matched their baseline's terminal geometry. The [machine-readable results](evidence/studio-preview-work-20261202.json) retain the fixture, font, source and build identities and separate the full-geometry and text-only endpoints. The raw timing files and tested JavaScript bundles are retained locally under `release-verification-artifacts/preview-work-20261202`.

**Verification.** Chromium 149.0.7827.55 on macOS arm64 exercised IME composition, caret preservation, Unicode limits, image replacement and Reset, Family switching, an edit during a held commit or save, blocked storage and Retry, navigation and reopening. Immediate PNG exports matched the previously recorded SHA-256 values for both Now Hiring versions and the mixed Family. The seven-field workflow passed incomplete date and number correction and measured preview catch-up of 136, 156 and 133 ms at 100, 200 and 300 ms per key. The font reactivation workflow passed, and the lifetime probe observed zero of 60 measured scratch canvases retained after 12 design switches. Portable tests, SDK package builds and typechecks, and the Studio production build passed.

All interaction and timing results above are automated. Physical keyboards, OS-level IMEs and display hardware latency received no manual review. The separate historical Carrousel fidelity check stopped at its missing exact ZIP before capture. The supplied Car landscape packages qualify only their own results.
