// Production-build experiment. All timing overrides and measurement hooks are test-only.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { join, basename, extname, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { build } from "vite";
import { launchBrowser } from "../fidelity/browser.mjs";

import { instrumentPreviewWork, startPreviewWork } from "./preview-work.mjs";

const variants = process.env.PREVIEW_VARIANTS?.split(",");
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const timestamp = new Date().toISOString().replaceAll(":", "-");
const out = resolve(
  process.env.PREVIEW_RESULTS ?? join("release-verification-artifacts/preview-latency", timestamp)
);
const dir = join(out, "build");
await mkdir(out, { recursive: true });
await mkdir(dir); // Preserve previous measurements when an output path is reused.
const compareWorkspace = process.env.COMPARE_WORKSPACE === "1";
const trials = Number(process.env.TRIALS ?? 10);
const arms = (process.env.PAUSES ?? "75,50,35").split(",").map(Number);
if (variants) {
  assert.equal(variants.length, arms.length);
  for (const v of variants) assert.ok(["trace", "light", "reuse-primitive", "immutable-primitive", "scene-masks"].includes(v));
}
if (compareWorkspace) assert.deepEqual(arms, [75,75]);
const fixtures = {
  "hiring-061": [
    "template-package-now-hiring-v0.6.1.zip",
    "43059fd365c366b4723afc54c03634a84a3adba51cc504efc4d6c9be3d0e6cbc",
  ],
  "hiring-rc2": [
    "template-package-now-hiring-v0.6.2-rc.2.zip",
    "82647e63f933f2d50b387b754f3b50c1acc0df5abc168c197acd456f7dba9fd9",
  ],
  "car-061": [
    "template-package-car-liggend-wit-v0.6.1.zip",
    "55364ff9bcf5f1326020d221ed6be499d44a99b5ec4e2cbc8b5b7f99b179ccda",
  ],
  "car-rc2": [
    "template-package-car-liggend-wit-v0.6.2-rc.2.zip",
    "db111f898d135a3cf8ac04ffd0603b420f125e1302e1c4a6c0febadf5248cadb",
  ],
};
const inputs = new Map();
const fonts = JSON.parse(await readFile("fidelity/fonts.json")).fonts.slice(0, 3);
for (const f of fonts) {
  const path = f.defaultSourcePath ?? f.sourcePath;
  const bytes = await readFile(path);
  assert.equal(hash(bytes), f.sha256);
  f.filename = basename(path);
  inputs.set("/inputs/" + f.id + ".font", bytes);
}
for (const [id, [filename, sha]] of Object.entries(fixtures)) {
  const bytes = await readFile(
    join(process.env.FIXTURE_DIR ?? join(process.env.HOME, "Downloads"), filename)
  );
  assert.equal(hash(bytes), sha);
  inputs.set("/inputs/" + id + ".zip", bytes);
  inputs.set("/inputs/" + id + ".json", JSON.stringify({ filename, fonts }));
}

function inject(source, marker, replacement) {
  assert.ok(source.includes(marker), marker);
  return source.replace(marker, replacement);
}
const sources = {};
await build({
  configFile: resolve("apps/studio/vite.config.ts"),
  root: process.cwd(),
  logLevel: "error",
  plugins: [
    {
      name: "preview-latency-evidence",
      enforce: "pre",
      transform(source, id) {
        if (!id.startsWith(process.cwd()) || id.includes("/node_modules/")) return;
        sources[id.slice(process.cwd().length + 1)] = hash(source);
        if (variants) source = instrumentPreviewWork(source, id, inject);
        if (id.endsWith("/DraftEditor.tsx")) {
          return inject(
            source,
            "new DeferredFieldDraftCoordinator(OUTPUT_CONTENT_EDIT_PAUSE_MS)",
            "new DeferredFieldDraftCoordinator(window.previewPause ?? OUTPUT_CONTENT_EDIT_PAUSE_MS)"
          );
        }
        if (id.endsWith("/deferredFieldDrafts.ts")) {
          return inject(
            source,
            "void this.flushKey(next[0], true);",
            "window.previewEvent?.('timer', next[1].dueAt); void this.flushKey(next[0], true);"
          );
        }
        if (id.endsWith("/editor-performance/harness.tsx")) {
          return inject(
            source,
            "return (field.setValue as any)(value);",
            "window.previewEvent?.('mutation'); return (field.setValue as any)(value);"
          );
        }
        if (id.endsWith("/TemplatePackageRenderer.tsx")) {
          const header = "}: TemplatePackageRendererProps) {";
          return inject(
            source,
            header,
            header + "\nuseLayoutEffect(() => { window.previewEvent?.('rendererCommit'); });"
          );
        }
        if (variants) return source;
      },
    },
  ],
  build: {
    outDir: dir,
    emptyOutDir: false,
    rollupOptions: { input: resolve("scripts/editor-performance/index.html") },
  },
});
const buildHashes = {};
for (const name of await readdir(join(dir, "assets")))
  buildHashes[name] = hash(await readFile(join(dir, "assets", name)));
const server = createServer(async (req, res) => {
  const path = req.url?.split("?")[0] === "/" ? "/scripts/editor-performance/index.html" : req.url;
  try {
    const file = resolve(dir, "." + path);
    assert.ok(file.startsWith(dir + sep));
    const data = inputs.get(path) ?? (await readFile(file));
    res.setHeader(
      "Content-Type",
      { ".js": "text/javascript", ".json": "application/json", ".html": "text/html", ".css": "text/css" }[
        extname(path)
      ] ?? "application/octet-stream"
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
const cases = {
  legacy: ["hiring-061"],
  rc2: ["hiring-rc2"],
  family: ["car-061", "car-rc2"],
};
const paste =
  "\n" +
  Array(10)
    .fill(
      "An edited layout uses the current value and preserves its spacing over multiple lines. The preview follows the latest change."
    )
    .join("\n");
const median = (values) => quantile(values, 0.5);
function quantile(values, q) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * q) - 1)];
}
function observe({ fieldId, nodeId }) {
  const field = document.querySelector('[id$="' + encodeURIComponent(fieldId) + '"]');
  const selector = '[data-package-node-id="' + CSS.escape(nodeId) + '"]';
  const trace = { inputs: [], frames: [], tasks: [], events: [] };
  window.previewTrace = trace;
  window.previewEvent = (kind, due, detail) => trace.events.push({ kind, at: performance.now(), due, ...detail });
  field.addEventListener("keydown", (event) => {
    trace.keyTimestamp = event.timeStamp;
    trace.key = performance.now();
  });
  field.addEventListener("input", () => {
    const input = {
      at: performance.now(),
      value: field.value,
      key: trace.key,
      keyTimestamp: trace.keyTimestamp,
    };
    trace.inputs.push(input);
    requestAnimationFrame(() => {
      input.frame = performance.now();
    });
  });
  document.querySelector("#root").addEventListener("input", () => {
    trace.inputs.at(-1).end = performance.now();
  });
  new PerformanceObserver((list) =>
    trace.tasks.push(...list.getEntries().map((e) => [e.startTime, e.duration]))
  ).observe({ type: "longtask" });
  const rect = (r) => [r.x, r.y, r.width, r.height];
  function geometry(node) {
    const lines = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      lines.push(...Array.from(range.getClientRects(), rect));
    }
    const boxes = Array.from(document.querySelectorAll("[data-package-node-id]"), (el) => [
      el.dataset.packageNodeId,
      rect(el.getBoundingClientRect()),
    ]);
    return JSON.stringify([lines, boxes]);
  }
  function frame() {
    const node = document.querySelector(selector);
    const state = window.editorProbe.state();
    const at = performance.now();
    const layout = window.lightPreviewProbe ? null : geometry(node);
    trace.frames.push({
      at,
      probeMs: performance.now() - at,
      revision: state.revision,
      text: node.textContent,
      layout,
      accepted: state.fields.find((f) => f.id === fieldId).value,
      ready: state.readiness.exportReady,
    });
    requestAnimationFrame(frame);
  }
  window.readTerminalGeometry = () => geometry(document.querySelector(selector));
  requestAnimationFrame(frame);
}

async function runTrial(page, cdp, files, rate, pause, variant, workspace = false) {
  if (variant) {
    await page.addInitScript(startPreviewWork, { variant, light: variant === "light" });
    await cdp.send("Performance.enable");
  }
  await page.addInitScript((value) => {
    window.previewPause = value;
    window.__editorLatencyOnly = true;
  }, pause);
  await page.goto("http://127.0.0.1:" + server.address().port + (workspace ? "/?workspace" : "/"));
  await page.evaluate(async (files) => {
    await window.editorProbe.start(files, files.length > 1);
    if (files.length > 1) window.editorProbe.selectIndex(1);
  }, files);
  await page.waitForFunction(() => window.editorProbe.state().readiness.exportReady);
  const target = await page.evaluate(() => window.editorProbe.fields.find((f) => f.type === "textarea"));
  const input = page.locator('[id$="' + encodeURIComponent(target.id) + '"]');
  await input.fill("Seed ");
  await page.waitForFunction(
    (id) =>
      window.editorProbe.state().fields.find((f) => f.id === id).value === "Seed " &&
      window.editorProbe.state().readiness.exportReady,
    target.id
  );
  await page
    .locator(".studio-save-status")
    .filter({ hasText: /^Saved$/ })
    .waitFor();
  await input.press("End");
  await page.evaluate((text) => navigator.clipboard.writeText(text), paste);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await page.evaluate(observe, { fieldId: target.id, nodeId: target.nodeId });
  await page.waitForFunction(() => window.previewTrace.frames.length >= 6);
  let expected = "Seed ";
  const rows = {};
  const phases = [
    ["key", "k"],
    ["short", "Word"],
    ["paused", "to edit"],
    ["sustained", "Fast typing across edits"],
    ["paste", paste],
  ];
  if (process.env.WORD_PAUSES !== "0") phases.splice(3, 0, ["wordPauses", "a few short edits"]);
  for (const [phase, keys] of phases) {
    const metrics = async () => variant ? Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value])) : {};
    const before = await metrics();
    const start = await page.evaluate(() => ({
      n: window.previewTrace.inputs.length,
      at: performance.now(),
    }));
    const expectedInputs = [];
    const dispatch = [];
    if (phase === "paste") {
      await page.keyboard.press(process.platform === "darwin" ? "Meta+v" : "Control+v");
      expected += keys;
      expectedInputs.push(expected);
    } else {
      let due = performance.now();
      for (const ch of keys) {
        await delay(Math.max(0, due - performance.now()));
        await page.keyboard.press(ch === " " ? "Space" : ch);
        dispatch.push(performance.now() - due);
        expected += ch;
        expectedInputs.push(expected);
        let cadence = 27;
        if (ch === " " && phase === "paused") cadence = 115;
        if (ch === " " && phase === "wordPauses") cadence = 63;
        due += cadence;
      }
    }
    await page.waitForFunction((text) => {
      const frames = window.previewTrace.frames.slice(-3);
      return (
        frames.length === 3 &&
        frames.every(
          (f) => f.ready && f.text === text && f.accepted === text && f.layout === frames[0].layout
        )
      );
    }, expected);
    const data = await page.evaluate(({ n, at }) => {
      const t = window.previewTrace;
      const frames = t.frames.filter((f) => f.at >= at);
      const settled = frames.at(-1);
      const inputs = t.inputs.slice(n);
      const terminal = inputs.at(-1);
      const correct = frames.filter(
        (f) => f.text === terminal.value && f.accepted === terminal.value && f.layout === settled.layout
      );
      const changes = [inputs[0].at];
      let text = frames[0].text;
      for (const f of frames)
        if (f.text !== text && f.at >= inputs[0].at) {
          changes.push(f.at);
          text = f.text;
        }
      // A revision superseded before three matching ready frames has no certified
      // intermediate geometry. Keep it in the trace rather than assigning the
      // later revision's geometry to that acceptance.
      const endings = new Map();
      for (let i = 2; i < frames.length; ++i) {
        const sample = frames[i];
        if (sample.layout !== null && frames.slice(i - 2, i + 1).every(f =>
          f.revision === sample.revision && f.ready && f.text === f.accepted && f.layout === sample.layout))
          endings.set(sample.revision, sample.layout);
      }
      return {
        inputs,
        layout: settled.layout ?? window.readTerminalGeometry(),
        frameEvidence: frames.map(f => ({ at: f.at, revision: f.revision, ready: f.ready, matching: f.text === f.accepted, settledGeometry: f.layout !== null && endings.get(f.revision) === f.layout, final: f.text === terminal.value && f.layout === settled.layout, probeMs: f.probeMs })),
        first: correct[0].at,
        ready: correct.find((f) => f.ready).at,
        gaps: changes.slice(1).map((v, i) => v - changes[i]),
        events: t.events.filter((e) => e.at >= at),
        accepts: window.editorProbe.acceptances.filter((e) => e.at >= at),
        tasks: t.tasks.filter((e) => e[0] >= at),
        intervals: frames.slice(1).map((f, i) => f.at - frames[i].at),
      };
    }, start);
    assert.deepEqual(
      data.inputs.map((i) => i.value),
      expectedInputs
    );
    const last = data.inputs.at(-1).at;
    const timer = data.events.filter((e) => e.kind === "timer" && e.at >= last).at(-1);
    assert.ok(timer);
    const accepted = data.accepts.at(-1).at;
    const commit = data.events.find((e) => e.kind === "rendererCommit" && e.at >= accepted);
    assert.ok(commit);
    const after = await metrics();
    rows[phase] = {
      ...(variant ? {
        timeline: { accepts: data.accepts, events: data.events, frames: data.frameEvidence },
        browserWork: Object.fromEntries(["LayoutDuration","RecalcStyleDuration","ScriptDuration","TaskDuration","LayoutCount"].map(k => [k, after[k] - before[k]])),
      } : {}),
      driverDelayP95: dispatch.length ? quantile(dispatch, 0.95) : null,
      preview: data.first - last,
      ready: data.ready - last,
      scheduled: timer.due - last,
      overdue: timer.at - timer.due,
      mutation: accepted - data.events.filter((e) => e.kind === "mutation").at(-1).at,
      commit: commit.at - accepted,
      frame: data.first - commit.at,
      inputP95: quantile(
        data.inputs.map((i) => i.end - i.at),
        0.95
      ),
      queuedKeyFrameP95: quantile(
        data.inputs.map((i) => i.frame - i.keyTimestamp),
        0.95
      ),
      longTaskTotal: data.tasks.reduce((sum, e) => sum + e[1], 0),
      keyFrameP95: quantile(
        data.inputs.map((i) => i.frame - i.key),
        0.95
      ),
      maxGap: Math.max(0, ...data.gaps),
      progress: data.gaps.length,
      mutations: data.accepts.length,
      longTask: Math.max(0, ...data.tasks.map((e) => e[1])),
      frameInterval: median(data.intervals),
      geometry: hash(data.layout),
    };
  }
  return rows;
}
const selectedCases = (process.env.CASES ?? "family,legacy,rc2").split(",");
const selectedRates = (process.env.RATES ?? "4,1").split(",").map(Number);
const report = {
  design: { compareWorkspace, trials, cases: selectedCases, rates: selectedRates, pauses: arms },
  node: process.version,
  platform: [process.platform, process.arch],
  fixtures,
  variants,
  harnessHashes: Object.fromEntries(await Promise.all(
    ["preview-latency.mjs", "preview-work.mjs"].map(async name => [name, hash(await readFile(new URL(name, import.meta.url)))])
  )),
  fonts: fonts.map((f) => [f.id, f.sha256]),
  sources,
  buildHashes,
  rows: [],
};
let browser;
try {
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  browser = await launchBrowser(false);
  report.browser = browser.version();
  for (const name of selectedCases) {
    for (const rate of selectedRates) {
      for (let trial = -1; trial < trials; trial++) {
        const offset = (trial + 1) % arms.length;
        const order = arms.map((_, i) => (offset + i) % arms.length);
        if (Math.floor((trial + 1) / arms.length) % 2) order.reverse();
        for (const arm of order) {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
            reducedMotion: "reduce",
            permissions: ["clipboard-read", "clipboard-write"],
          });
          const errors = [];
          page.on("pageerror", (e) => errors.push(e.message));
          try {
            const data = await runTrial(
              page,
              await page.context().newCDPSession(page),
              cases[name],
              rate,
              arms[arm],
              variants?.[arm], compareWorkspace && arm === 1
            );
            assert.deepEqual(errors, []);
            for (const [phase, row] of Object.entries(data)) {
              // Screen-space bounds include the workspace camera origin. Compare these within
              // a composition; the downloaded artboard must match across both compositions.
              const reference = report.rows.find(item => item.name === name && (!compareWorkspace || item.arm === arm))?.data[phase];
              if (reference)
                assert.equal(row.geometry, reference.geometry, name + " " + phase + " settled geometry");
            }
            let png;
            if (compareWorkspace) {
              const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", {name:"Export PNG", exact:true}).click()]);
              png = hash(await readFile(await download.path()));
              const previous = report.rows.find(item => item.name === name);
              if (previous) assert.equal(png, previous.png, name + " latest-value PNG");
            }
            if (trial >= 0) report.rows.push({ name, rate, trial, arm, pause: arms[arm], data, png });
            await writeFile(join(out, "results.json"), JSON.stringify(report));
            console.log(name, rate, trial, arm, Math.round(data.paste.preview));
          } finally {
            await page.context().close();
          }
        }
      }
    }
  }
} finally {
  await browser?.close();
  server.close();
}
