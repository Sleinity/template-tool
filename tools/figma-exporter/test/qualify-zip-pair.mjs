// node test/qualify-zip-pair.mjs OLD.zip NEW.zip RELEASED_ARCHIVES OUTPUT.json CANDIDATE_ARCHIVES [--interactions]
import assert from "node:assert/strict";
import { qualificationEntries } from "./packed-sdk.mjs";
import { qualifyInputBurst } from "./qualify-input-burst.mjs";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { build } from "vite";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { unzipSync, strFromU8 } from "fflate";
import { repo, sdk } from "./e5b-sdk.mjs";
const [oldZip, newZip, archives, output, candidateArchives] =
  process.argv.slice(2);
const interactionsOnly = process.argv.includes("--interactions");
assert(
  candidateArchives && !candidateArchives.startsWith("--"),
  "Supply both ZIPs, the released SDK archive directory, a report path and the candidate SDK archive directory."
);
const digest = (b) => createHash("sha256").update(b).digest("hex");
const inputs = { old: await readFile(oldZip), next: await readFile(newZip) };
const members = Object.values(inputs).map((bytes) => unzipSync(bytes));
const raw = members.map((m) => JSON.parse(strFromU8(m["template.json"])));
assert.equal(raw[0].source.pluginVersion, "0.6.1");
assert(["0.6.2", "0.6.2-rc.2"].includes(raw[1].source.pluginVersion));
assert.equal(raw[0].rootNodeId, raw[1].rootNodeId);
const bindings = (p) =>
  p.editableFields.map(({ id, type, nodeId, property, defaultValue }) => ({
    id,
    type,
    nodeId,
    property,
    defaultValue: type === "image" ? p.assets[defaultValue].path : defaultValue,
  }));
assert.deepEqual(bindings(raw[0]), bindings(raw[1]));
const binaryPaths = Object.keys(members[0]).filter(
  (k) => k.startsWith("assets/") || k === "preview.png"
);
assert.deepEqual(
  binaryPaths.sort(),
  Object.keys(members[1])
    .filter((k) => k.startsWith("assets/") || k === "preview.png")
    .sort()
);
for (const key of binaryPaths)
  assert.equal(digest(members[0][key]), digest(members[1][key]), key);
const { api } = await sdk();
const imports = Object.values(inputs).map((bytes) =>
  api.loadTemplatePackageBundleSource(new api.ZipBundleReader(bytes))
);
for (const entry of imports)
  assert(entry.valid, JSON.stringify(entry.diagnostics));
const fixedChanges = [];
for (const [id, node] of Object.entries(imports[0].packageValue.nodes))
  for (const axis of ["horizontal", "vertical"]) {
    const a = node.sizing[axis],
      b = imports[1].packageValue.nodes[id].sizing[axis];
    if (a.mode === "FIXED" && a.value !== b.value)
      fixedChanges.push({ id, axis, before: a.value, after: b.value });
  }
const archiveHashes = {
  core: "820efd838e1a1b25183dc76fec90ecdd77dd3fdca9100ec90bda4252f4115295",
  browser: "d8ed400f2c9cfb05278801e371596254bb60953b199b873001cf5596bbd3a15e",
  react: "13be9a016d3c497235bdfe7e6896e9d4991b6d07b8fcd31006069b8144da0dd2",
};
const report = {
  sourceRoot: raw[0].rootNodeId,
  packages: Object.fromEntries(
    Object.entries(inputs).map(([k, b]) => [
      k,
      { sha256: digest(b), bytes: b.length },
    ])
  ),
  fields: bindings(raw[0]).length,
  identicalBinaryMembers: binaryPaths,
  fixedChanges,
  archiveHashes,
  checks: [],
  pngs: {},
};
const temp = await mkdtemp(path.join(tmpdir(), "zip-pair-"));
let browser;
try {
  const bundles = {};
  for (const mode of interactionsOnly
    ? ["optimizedSource", "beforeOptimization"]
    : ["released", "candidate", "optimizedSource", "beforeOptimization"]) {
    const directory =
      mode === "released"
        ? archives
        : mode === "candidate"
        ? candidateArchives
        : undefined;
    const { alias, hashes } = await qualificationEntries(
      repo,
      path.join(temp, mode),
      directory,
      mode === "released" ? archiveHashes : undefined
    );
    if (mode === "candidate" && directory)
      report.candidateArchiveHashes = hashes;
    if (interactionsOnly)
      alias.unshift({
        find: "react-dom/client",
        replacement: "react-dom/profiling",
      });
    const plugins =
      mode === "beforeOptimization"
        ? [
            {
              name: "pre-optimization-layout-projection",
              transform(source, id) {
                if (!id.endsWith("/useCoreLayoutRuntime.ts")) return;
                assert(
                  source.includes("createRendererLayoutScene(packageValue)")
                );
                return source
                  .replace(
                    'import { createRendererLayoutScene } from "@sleinity/template-core/renderer-internal";',
                    'import { createCanonicalSceneGraph } from "@sleinity/template-core";'
                  )
                  .replace(
                    "createRendererLayoutScene(packageValue)",
                    "createCanonicalSceneGraph(packageValue).graph"
                  );
              },
            },
          ]
        : [];
    const result = await build({
      plugins,
      root: repo,
      configFile: false,
      logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      resolve: {
        alias,
        dedupe: [
          "react",
          "react-dom",
          "ajv",
          "fflate",
          "html-to-image",
          "opentype.js",
        ],
      },
      build: {
        write: false,
        lib: {
          entry: path.join(
            repo,
            "tools/figma-exporter/test/qualification-host.tsx"
          ),
          formats: ["iife"],
          name: "Pair",
        },
        rollupOptions: { output: { inlineDynamicImports: true } },
      },
    });
    bundles[mode] = result[0].output.find((x) => x.type === "chunk").code;
  }
  inputs.oldCopy = inputs.old;
  inputs.font = await readFile(
    path.join(repo, "apps/studio/src/assets/fonts/rethink-sans-600.ttf")
  );
  assert.equal(
    digest(inputs.font),
    "523d8be1ea86cb2563d503c8de51bfd2c69ab78cdfb72038873adf9cdfcbe2be"
  );
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  report.browser = browser.version();
  page.on("pageerror", (error) => console.error(error.message));
  await page.route("http://localhost:4949/**", (route) => {
    const key = new URL(route.request().url()).pathname.slice(1);
    return key in inputs
      ? route.fulfill({ body: inputs[key] })
      : route.fulfill({
          contentType: "text/html",
          body: '<!doctype html><div id="root"></div>',
        });
  });
  const host = async (mode) => {
    await page.goto("http://localhost:4949/");
    await page.addScriptTag({ content: bundles[mode] });
  };
  const call = (action, ...args) =>
    page.evaluate(
      ([name, params]) => window.probe[name](...params),
      [action, args]
    );
  const ready = async () => {
    try {
      await page.waitForFunction(
        async () => {
          await document.fonts.ready;
          if (!window.probe.ready()) return false;
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
          return window.probe.ready();
        },
        null,
        { timeout: 20000 }
      );
    } catch (e) {
      console.error(await call("state"));
      throw e;
    }
  };
  if (interactionsOnly) {
    await writeFile(
      output,
      JSON.stringify(
        {
          browser: report.browser,
          packages: report.packages,
          ...(await qualifyInputBurst({ page, host, call, ready })),
        },
        null,
        2
      ) + "\n"
    );
  } else {
    const reference = PNG.sync.read(Buffer.from(members[0]["preview.png"]));
    report.previewComparison = {};
    let releasedPixels;
    const capture = async (label) => {
      await ready();
      let url;
      try {
        url = await call("png");
      } catch (error) {
        // Record the released host's startup race separately. Candidate failures always fail the run.
        if (
          label !== "releasedDefault" ||
          !/superseded|requires current renderer-backed/.test(error.message)
        )
          throw error;
        report.releasedStartupRejection = error.message.split("\n")[0];
        await ready();
        url = await call("png");
      }
      assert(url.startsWith("data:image/png;base64,"));
      const payload = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
      const pixels = PNG.sync.read(payload);
      if (
        ["releasedDefault", "newDefault", "upgradedImport"].includes(label) &&
        pixels.width === reference.width &&
        pixels.height === reference.height
      ) {
        if (label === "releasedDefault") releasedPixels = pixels.data;
        if (label === "newDefault") {
          let count = 0,
            xMin = pixels.width,
            yMin = pixels.height,
            xMax = -1,
            yMax = -1;
          for (let i = 0; i < pixels.data.length; i += 4) {
            if (pixels.data.readUInt32BE(i) === releasedPixels.readUInt32BE(i))
              continue;
            const x = (i / 4) % pixels.width,
              y = Math.floor(i / 4 / pixels.width);
            count++;
            xMin = Math.min(xMin, x);
            yMin = Math.min(yMin, y);
            xMax = Math.max(xMax, x);
            yMax = Math.max(yMax, y);
          }
          report.producerPixelDifference = {
            count,
            bounds: count ? { xMin, yMin, xMax, yMax } : null,
          };
        }
        let differingPixels = 0,
          absDelta = 0;
        for (let i = 0; i < pixels.data.length; i += 4) {
          let different = false;
          for (let c = 0; c < 4; c++) {
            const d = Math.abs(pixels.data[i + c] - reference.data[i + c]);
            absDelta += d;
            different ||= d > 0;
          }
          if (different) differingPixels++;
        }
        report.previewComparison[label] = {
          differingPixels,
          meanAbsoluteChannelDelta: absDelta / pixels.data.length,
        };
      }
      return (report.pngs[label] = {
        width: pixels.width,
        height: pixels.height,
        pixels: digest(pixels.data),
      });
    };
    const edit = "A longer headline for wrapping";
    await host("released");
    await call("open", ["old"]);
    const initial = await capture("releasedDefault");
    assert(await call("set", edit));
    const edited = await capture("releasedEdit");
    assert.notDeepEqual(edited, initial);
    const saved = await call("save");
    await call("open", ["old", "oldCopy"]);
    await call("select", "oldCopy");
    await ready();
    assert(await call("set", edit));
    const familySaved = await call("save");
    await host("candidate");
    await call("reopen", familySaved, true);
    assert.deepEqual(await capture("upgradedFamilyRestore"), edited);
    await call("reopen", saved, false);
    assert.deepEqual(await capture("upgradedRestore"), edited);
    assert(await call("reset"));
    assert.deepEqual(await capture("upgradedReset"), initial);
    await call("open", ["old"]);
    assert.deepEqual(await capture("upgradedImport"), initial);
    report.checks.push(
      "Released single save reopened in candidate; edited, reset and fresh legacy PNG pixel parity."
    );
    await call("open", ["next"]);
    const next = await capture("newDefault");
    assert(await call("set", edit));
    const nextEdited = await capture("newEdit");
    assert.notDeepEqual(nextEdited, next);
    await call("reopen", await call("save"), false);
    assert.deepEqual(await capture("newRestore"), nextEdited);
    assert(await call("reset"));
    assert.deepEqual(await capture("newReset"), next);
    report.checks.push(
      "New producer edit, current PNG, save/reopen and Reset."
    );
    await call("open", ["old", "next"]);
    for (const id of ["next", "old", "next"]) {
      await call("select", id);
      assert.deepEqual(
        await capture("family-" + id),
        id === "next" ? next : initial
      );
    }
    await call("reopen", await call("save"), true);
    assert.deepEqual(await capture("familyRestore"), next);
    report.checks.push(
      "Mixed Family switching and save/reopen preserve design-specific pixels."
    );
    const timings = [];
    for (let trial = 0; trial < 4; trial++) {
      for (const mode of trial % 2
        ? ["optimizedSource", "beforeOptimization"]
        : ["beforeOptimization", "optimizedSource"]) {
        await host(mode);
        await call("open", ["next"]);
        await ready();
        const samples = await page.evaluate(async () => {
          const nextFrame = () =>
            new Promise((resolve) => requestAnimationFrame(resolve));
          const input = document.createElement("textarea");
          document.body.prepend(input);
          let acceptedMs = 0,
            eventAt = 0,
            commits = 0;
          new MutationObserver(() => commits++).observe(
            document.getElementById("root"),
            { childList: true, subtree: true, characterData: true }
          );
          input.oninput = () => {
            eventAt = performance.now();
            if (!window.probe.set(input.value)) throw Error("Edit rejected");
            acceptedMs = performance.now() - eventAt;
          };
          const observations = [];
          for (const text of [
            "One",
            "One more",
            "One more line",
            "A longer sentence\nwith a second line",
            "Short",
            "One last line",
          ]) {
            const before = commits;
            input.value = text;
            input.dispatchEvent(new Event("input"));
            const deadline = eventAt + 10000;
            while (
              !document
                .getElementById("root")
                .textContent.includes(text.split("\n")[0])
            ) {
              await nextFrame();
              if (performance.now() > deadline)
                throw Error("Preview failed to catch up");
            }
            const previewMs = performance.now() - eventAt;
            while (!window.probe.ready()) {
              await nextFrame();
              if (performance.now() > deadline)
                throw Error("Export readiness timeout");
            }
            observations.push({
              acceptedMs,
              previewMs,
              readyMs: performance.now() - eventAt,
              domMutationBatches: commits - before,
            });
          }
          return observations;
        });
        timings.push({ trial, mode, samples });
      }
    }
    report.hostTimings = {
      method:
        "Alternating production host runs on identical RC ZIP, discarded warmup trial. Scripted textarea input. Preview is observed DOM text, not compositor presentation.",
      trials: timings,
    };
    await writeFile(output, JSON.stringify(report, null, 2) + "\n");
  }
} finally {
  await browser?.close();
  await rm(temp, { recursive: true, force: true });
}
