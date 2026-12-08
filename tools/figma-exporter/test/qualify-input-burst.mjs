// Test-only production profiling. The page drives the normal public field controller.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { PNG } from "pngjs";

const typed = "Rapid update 42";
const pasted = "\nAnother line\nLatest93";
const expected = typed + pasted;

function pixelHash(url) {
  const image = PNG.sync.read(Buffer.from(url.split(",")[1], "base64"));
  return createHash("sha256").update(image.data).digest("hex");
}

export async function qualifyInputBurst({ page, host, call, ready }) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: "http://localhost:4949",
  });
  const runs = [];
  for (let trial = 0; trial < 4; trial++) {
    const modes = ["beforeOptimization", "optimizedSource"];
    if (trial % 2) modes.reverse();
    for (const source of trial % 2 ? ["next", "old"] : ["old", "next"]) {
      for (const mode of modes) {
        await host(mode);
        await call("open", [source]);
        await ready();
        await page.evaluate((finalValue) => {
          const input = document.createElement("textarea");
          input.id = "qualification-text";
          document.body.prepend(input);
          input.focus();
          const perf = (window.burst = {
            commitsBefore: window.probe.metrics().rendererCommits,
            events: [],
            longTasks: [],
            lastInputAt: 0,
          });
          const recordTasks = (entries) => {
            for (const task of entries)
              perf.longTasks.push({
                start: task.startTime,
                duration: task.duration,
              });
          };
          perf.observer = new PerformanceObserver((list) =>
            recordTasks(list.getEntries())
          );
          perf.observer.observe({ type: "longtask" });
          let lastKeyDown;
          input.onkeydown = (event) => {
            lastKeyDown = event.timeStamp;
          };
          const root = document.getElementById("root");
          const previewObserver = new MutationObserver(() => {
            if (
              input.value !== finalValue ||
              !root.textContent.includes("Latest93")
            )
              return;
            perf.previewObservedMs = performance.now() - perf.lastInputAt;
            previewObserver.disconnect();
            const checkReady = () => {
              if (window.probe.ready())
                perf.readyObservedMs = performance.now() - perf.lastInputAt;
              else requestAnimationFrame(checkReady);
            };
            checkReady();
          });
          previewObserver.observe(root, {
            childList: true,
            characterData: true,
            subtree: true,
          });
          input.oninput = (event) => {
            const start = performance.now();
            perf.lastInputAt = start;
            const accepted = window.probe.set(input.value);
            perf.events.push({
              type: event.inputType,
              accepted,
              value: input.value,
              keyToInputMs: start - lastKeyDown,
              handlerMs: performance.now() - start,
            });
          };
        }, expected);
        await page.evaluate(
          (text) => navigator.clipboard.writeText(text),
          pasted
        );
        await page.locator("#qualification-text").pressSequentially(typed);
        await page.keyboard.press("ControlOrMeta+v");
        const sample = await page.evaluate(async (value) => {
          const perf = window.burst;
          const deadline = performance.now() + 10000;
          const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
          while (perf.readyObservedMs === undefined) {
            if (performance.now() > deadline)
              throw Error("Pasted preview failed to settle");
            await nextFrame();
          }
          const field = window.probe
            .state()
            .fields.find((f) => f[1] === "textarea");
          if (
            document.querySelector("#qualification-text").value !== value ||
            field[2] !== value
          ) {
            throw Error(
              "Input or canonical field differs from the complete typed/pasted text"
            );
          }
          for (const task of perf.observer.takeRecords()) {
            perf.longTasks.push({
              start: task.startTime,
              duration: task.duration,
            });
          }
          perf.observer.disconnect();
          const metrics = window.probe.metrics();
          return {
            events: perf.events,
            longTasks: perf.longTasks,
            previewObservedMs: perf.previewObservedMs,
            readyObservedMs: perf.readyObservedMs,
            rendererCommits: metrics.rendererCommits - perf.commitsBefore,
            importMs: metrics.lastImportMs,
          };
        }, expected);
        assert(
          sample.rendererCommits > 0,
          "Profiling build must report renderer commits"
        );
        assert.deepEqual(
          sample.events.map((e) => e.value),
          [...Array.from(typed, (_, i) => typed.slice(0, i + 1)), expected]
        );
        assert(sample.events.every((e) => e.accepted));
        assert.equal(sample.events.at(-1).type, "insertFromPaste");
        const png = pixelHash(await call("png"));
        await call("reopen", await call("save"), false);
        await ready();
        assert.equal(
          pixelHash(await call("png")),
          png,
          "Latest edit must survive save and export"
        );
        assert(await call("reset"));
        await ready();
        assert.notEqual(
          pixelHash(await call("png")),
          png,
          "Latest export must differ from the default"
        );
        const previous = runs.find((r) => r.source === source);
        if (previous) assert.equal(png, previous.png);
        runs.push({ trial, source, mode, png, ...sample });
      }
    }
  }
  return {
    method:
      "Production React profiling build; each run imports into a fresh document with warm origin storage. Alternating order, first trial warmup. Chromium native key events and clipboard paste. Final preview text is timed in a DOM mutation observer and subsequent readiness at animation frames. Key-to-input measures keydown to the updated native textarea value. Long tasks cover the observed interaction window.",
    runs,
  };
}
