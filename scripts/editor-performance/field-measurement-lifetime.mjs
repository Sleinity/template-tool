// Development-only Chromium probe. Supply two designs with measurable text and available exact fonts.
import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { createStudioViteServer } from "../repository/studio-vite-server.mjs";
import { launchBrowser } from "../fidelity/browser.mjs";
import { loadExactFontManifest } from "../fidelity/fonts.mjs";

const files = process.argv.slice(2);
assert.equal(files.length, 2, "Supply paths to two Family-compatible ZIPs.");
const inputs = new Map();
const archives = await Promise.all(files.map(file => readFile(file)));
const requirements = archives.flatMap(zip => {
  const entry = unzipSync(zip, { filter: file => file.name === "template.json" })["template.json"];
  return (JSON.parse(strFromU8(entry)).fontRequirements ?? []).map(font => ({
    family: font.family, weight: font.weight, style: font.cssStyle,
  }));
});
const { fonts } = loadExactFontManifest(requirements);
for (const font of fonts) inputs.set(`/inputs/${font.id}.font`, await readFile(font.path));
const ids = files.map((_, i) => String(i));
for (const [i, file] of files.entries()) {
  inputs.set(`/inputs/${i}.zip`, archives[i]);
  inputs.set(`/inputs/${i}.json`, JSON.stringify({
    filename: basename(file), fonts: fonts.map(({ id, family, weight, style, sha256, path }) => ({ id, family, weight, style, sha256, filename: basename(path) })),
  }));
}
const entry = resolve("scripts/editor-performance/harness.tsx");
const server = await createStudioViteServer({ plugins: [{
  name: "observe-measurement-lifetime",
  enforce: "pre",
  transform(source, id) {
    if (!id.endsWith("/TemplatePackageRenderer.tsx")) return;
    const needle = 'const canvas = document.createElement("canvas");';
    assert.ok(source.includes(needle), "The measurement probe must instrument canvas creation.");
    return source.replaceAll(needle, needle + " window.sampleCanvases?.push(new WeakRef(canvas));");
  },
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const input = inputs.get(request.url);
      if (input) { response.end(input); return; }
      if (request.url !== "/__measurement_lifetime") { next(); return; }
      response.setHeader("content-type", "text/html");
      void server.transformIndexHtml(request.url, `<html><head></head><body><div id="root"></div><script type="module" src="/@fs/${entry}"></script></body></html>`).then(html => response.end(html), next);
    });
  },
}] });
let browser;
try {
  await server.listen();
  browser = await launchBrowser(false);
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await page.goto(server.resolvedUrls.local[0] + "__measurement_lifetime");
  await page.waitForFunction(() => window.editorProbe);
  await page.evaluate(ids => {
    window.__editorLatencyOnly = true;
    return window.editorProbe.start(ids, true);
  }, ids);
  const ready = () => page.waitForFunction(() => window.editorProbe.state().readiness.exportReady);
  await ready();
  await page.evaluate(() => { window.sampleCanvases = []; });
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.editorProbe.selectNext().selectedVariantId);
    await ready();
  }
  const measured = await page.evaluate(() => window.sampleCanvases.length);
  assert.ok(measured > 0, "The designs must exercise text measurement.");
  await cdp.send("HeapProfiler.collectGarbage");
  const retained = await page.evaluate(() => window.sampleCanvases.filter(ref => ref.deref()).length);
  assert.equal(retained, 0, "Published text measurements must release their scratch canvases while the editor stays open.");
  console.log(JSON.stringify({ browser: browser.version(), switches: 12, measured, retained }));
} finally {
  await browser?.close();
  await server.close();
}
