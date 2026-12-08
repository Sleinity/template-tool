// Summarize within-trial pairs. Browser layout/style times can overlap script
// execution. Only sum timed JavaScript spans after subtracting nested spans.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
}
function median(values) {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
const round = value => Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
const digest = value => createHash("sha256").update(value).digest("hex");

function attribute(row) {
  const { events, accepts, frames } = row.timeline;
  return accepts.map(({ at, revision }, index) => {
    const end = accepts[index + 1]?.at ?? Infinity;
    const entries = events.filter(e => (e.start ?? e.at) >= at && e.at < end);
    const counts = {};
    const work = {};
    for (const entry of entries) {
      counts[entry.kind] = (counts[entry.kind] ?? 0) + 1;
      if (entry.start === undefined) continue;
      const duration = entry.at - entry.start;
      const children = entries.filter(e => e !== entry && e.start >= entry.start && e.at <= entry.at
        && e.at - e.start < duration);
      // Subtract the union of enclosed intervals, including grandchildren only once.
      let cursor = entry.start, nested = 0;
      for (const inner of children.sort((a, b) => a.start - b.start)) {
        nested += Math.max(0, inner.at - Math.max(cursor, inner.start));
        cursor = Math.max(cursor, inner.at);
      }
      work[entry.kind] = (work[entry.kind] ?? 0) + duration - nested;
    }
    const current = frames.filter(f => f.revision === revision && f.at >= at && f.at < end);
    const first = current.find(f => f.matching);
    const geometry = current.find(f => f.matching && f.settledGeometry);
    const ready = current.find(f => f.matching && f.ready);
    return {
      counts, work,
      firstMatchingText: first && first.at - at,
      firstReady: ready && ready.at - at,
      firstSettledGeometry: geometry && geometry.at - at,
    };
  });
}
function grouped(rows, keyOf) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
}

const inputs = process.argv.slice(2);
assert.ok(inputs.length, "Provide one or more complete results.json files.");
const report = [];
function pairedSummary(samples, baseline, metric) {
  const values = samples.map(r => r[metric]);
  assert.ok(values.every(Number.isFinite), "Missing timing for " + metric);
  const deltas = values.map((value, i) => value - baseline[i][metric]);
  return {
    median: round(median(values)),
    pairedDelta: round(median(deltas)),
    absoluteDeltaP95: round(percentile(deltas.map(Math.abs), 0.95)),
  };
}
for (const path of inputs) {
  const stored = await readFile(path);
  const bytes = path.endsWith(".gz") ? gunzipSync(stored) : stored;
  const run = JSON.parse(bytes);
  assert.ok(run.rows.length && run.variants?.length, "An instrumented run with measured trials is required.");
  if (run.design) {
    const { cases, rates, trials } = run.design;
    assert.equal(run.rows.length, cases.length * rates.length * trials * run.variants.length, "Incomplete benchmark");
    for (const name of cases) for (const rate of rates) for (let i = 0; i < trials; i++) {
      const arms = run.rows.filter(row => row.name === name && row.rate === rate && row.trial === i).map(row => row.arm);
      assert.deepEqual(arms.sort((a,b) => a-b), run.variants.map((_,i) => i), "Missing or duplicate benchmark arm");
    }
  }
  const groups = {};
  for (const [group, rows] of grouped(run.rows, row => row.name + "-" + row.rate + "x")) {
    const trials = grouped(rows, row => row.trial);
    for (const pair of trials.values()) assert.equal(new Set(pair.map(r => r.arm)).size, run.variants.length);
    const comparisons = [];
    for (const [arm, variant] of run.variants.entries()) {
      const byPhase = {};
      for (const phase of Object.keys(rows[0].data)) {
        const samples = [...trials.values()].map(pair => pair.find(r => r.arm === arm).data[phase]);
        const baseline = [...trials.values()].map(pair => pair.find(r => r.arm === 0).data[phase]);
        assert.ok(samples.every((r,i) => r.geometry === baseline[i].geometry));
        const values = {};
        for (const metric of ["preview","ready","commit","frame","queuedKeyFrameP95","longTaskTotal","progress","mutations","frameInterval"]) {
          values[metric] = pairedSummary(samples, baseline, metric);
        }
        const revisions = samples.flatMap(attribute);
        const kinds = new Set(revisions.flatMap(r => Object.keys(r.counts)));
        const perAcceptance = Object.fromEntries([...kinds].sort().map(key => [key, {
          calls: median(revisions.map(r => r.counts[key] ?? 0)),
          exclusiveMs: round(median(revisions.map(r => r.work[key] ?? 0))),
        }]));
        const workMs = {};
        for (const metric of ["LayoutDuration","RecalcStyleDuration","ScriptDuration","TaskDuration"]) {
          workMs[metric] = round(1000 * median(samples.map(r => r.browserWork[metric])));
        }
        byPhase[phase] = { values, workMs, perAcceptance, geometry: samples[0].geometry,
          acceptedRevisions: revisions.length,
          acceptedToMatchingTextMs: round(median(revisions.map(r => r.firstMatchingText).filter(Number.isFinite))),
          acceptedToReadyTextMs: round(median(revisions.map(r => r.firstReady).filter(Number.isFinite))),
          acceptedToSettledGeometryMs: round(median(revisions.map(r => r.firstSettledGeometry).filter(Number.isFinite))),
          observedSettledGeometry: samples[0].timeline.frames.some(f => "settledGeometry" in f) && variant !== "light"
            ? revisions.filter(r => r.firstSettledGeometry !== undefined).length : null,
          observedMatchingText: revisions.filter(r => r.firstMatchingText !== undefined).length,
          geometryProbeMs: round(median(samples.map(r => r.timeline.frames.reduce((sum,f) => sum + f.probeMs, 0)))),
        };
      }
      comparisons.push({ arm, variant, byPhase });
    }
    groups[group] = { pairs: trials.size, comparisons };
  }
  report.push({ rawSha256: digest(bytes), harnessHashes: run.harnessHashes, browser: run.browser, node: run.node, platform: run.platform,
    sourceDigest: digest(JSON.stringify(Object.entries(run.sources).sort())), buildHashes: run.buildHashes,
    fixtures: run.fixtures, fonts: run.fonts, groups });
}
console.log(JSON.stringify(report, null, 2));
