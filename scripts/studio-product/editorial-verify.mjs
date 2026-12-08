// Run from the repository root with two supplied Car ZIPs and a portrait ZIP.
// A retained Studio src directory can be supplied to reproduce the pre-change UI.
import { verifyEditorialZoom } from "./editorial-zoom.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import {
  createStudioViteServer,
  studioRoot,
} from "../repository/studio-vite-server.mjs";
import { launchBrowser } from "../fidelity/browser.mjs";
const [output, legacy, candidate, portrait, retained] = process.argv.slice(2);
assert(
  output && portrait,
  "Supply an output directory and legacy, candidate and portrait ZIPs."
);
await mkdir(output, { recursive: true });
const sourceRoot = path.join(studioRoot, "src") + path.sep;
const server = await createStudioViteServer({
  plugins: retained
    ? [
        {
          name: "retained-studio-ui",
          enforce: "pre",
          async load(id) {
            const file = id.split("?")[0];
            if (file.startsWith(sourceRoot) && /\.(tsx?|css)$/.test(file))
              return await readFile(
                path.join(retained, file.slice(sourceRoot.length)),
                "utf8"
              );
          },
        },
      ]
    : [],
});
const inputPaths = {
  legacy,
  candidate,
  portrait,
  hiring:
    process.env.STUDIO_EDITORIAL_HIRING_ZIP ??
    path.join(path.dirname(portrait), "template-package-now-hiring-v0.6.1.zip"),
  font: path.join(sourceRoot, "assets/fonts/rethink-sans-600.ttf"),
};
const digest = (b) => createHash("sha256").update(b).digest("hex");
const inputs = {};
for (const [name, p] of Object.entries(inputPaths))
  inputs[name] = await readFile(p);
server.middlewares.use((req, res, next) => {
  const value = inputs[req.url?.replace(/^\/inputs\//, "")];
  if (value) res.end(value);
  else next();
});
server.middlewares.stack.unshift(server.middlewares.stack.pop());
await server.listen();
const browser = await launchBrowser(false);
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
  reducedMotion: "reduce",
});
const page = await context.newPage();
page.setDefaultTimeout(60000);
page.setDefaultNavigationTimeout(120000);
const origin = server.resolvedUrls.local[0].replace(/\/$/, "");
const report = {
  browser: browser.version(),
  inputs: Object.fromEntries(
    Object.entries(inputs).map(([k, v]) => [k, digest(v)])
  ),
  workflows: [],
  captures: [],
};
const shot = async (name) => {
  await page.screenshot({ path: path.join(output, name + ".png") });
  report.captures.push(name);
};
page.on("pageerror", (e) => console.error(e.message));
try {
  console.log("Opening isolated Studio");
  await page.goto(origin + "/templates", { waitUntil: "domcontentloaded" });
  console.log("Importing verification packages");
  const routes = await page.evaluate(
    async (url) => (await import(url)).seed(),
    "/@fs/" + path.resolve("scripts/studio-product/editorial-seed.ts")
  );
  await page.reload();
  await page.getByRole("heading", { name: "Carrousel", exact: true }).waitFor();
  const editor = page.getByTestId("studio-draft-editor"),
    exp = page.getByRole("button", { name: "Export PNG", exact: true });
  const resume = page.getByRole("button", {
    name: "Continue draft",
    exact: true,
  });
  const enterOutput = async () => {
    await editor.or(resume).first().waitFor();
    if (await resume.isVisible()) await resume.click();
    await editor.waitFor();
  };
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [1024, 768],
  ]) {
    console.log("Capturing layout", width, height);
    await page.setViewportSize({ width, height });
    await page.goto(origin + "/templates");
    await page
      .locator(".template-thumbnail__image[data-loaded]")
      .first()
      .waitFor();
    if (!retained)
      await page
        .getByRole("button", { name: "Create output · Cover", exact: true })
        .waitFor();
    await shot("library-" + width);
    if (!retained && width === 1440) {
      const trigger = page.getByRole("button", { name: "Actions for Carrousel", exact: true });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const menu = page.getByRole("menu");
      await menu.waitFor();
      await shot("library-menu-" + width);
      await page.keyboard.press("End");
      assert(await menu.getByRole("menuitem", { name: "Delete" }).evaluate(node => node === document.activeElement));
      await page.keyboard.press("Home");
      assert(await menu.getByRole("menuitem", { name: "Template Settings" }).evaluate(node => node === document.activeElement));
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Actions for Carrousel");
      report.menuKeyboard = { firstAndLast: true, escapeReturnsFocus: true };
    }
    await page.getByRole("button", { name: "Add template", exact: true }).click();
    await page.locator(".setup-package-dropzone").waitFor();
    await shot("add-template-" + width);
    await page.goto(origin + routes.single + "/settings");
    const color = page
      .locator('[data-field-id^="color:"] .field-rule-card__select')
      .first();
    await color.click();
    await color.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.getByLabel("Choices configuration").waitFor();
    if (!retained && width === 1024) {
      const fieldPanel = await page.locator('[data-fields-region="configuration"]').boundingBox();
      const previewPanel = await page.locator('[data-fields-region="preview"]').boundingBox();
      assert(fieldPanel && previewPanel && fieldPanel.x + fieldPanel.width <= previewPanel.x);
    }
    await shot("fields-" + width);
    await page.goto(origin + routes.single + "/output");
    await enterOutput();
    await page
      .locator("[data-template-package-canvas]")
      .waitFor({ state: "attached" });
    const canvas = await page
      .locator("[data-template-package-canvas]")
      .elementHandle();
    if (width === 768)
      await page.getByRole("tab", { name: "Preview", exact: true }).click();
    await page.waitForFunction(
      () => !document.querySelector(".studio-draft-export button")?.disabled
    );
    await shot("output-" + width);
    if (width === 768)
      await page.getByRole("tab", { name: "Content", exact: true }).click();
    assert(
      await canvas.evaluate(
        (node) =>
          node === document.querySelector("[data-template-package-canvas]")
      )
    );
    if (!retained) {
      assert.equal(
        await page.locator(".studio-output-field-heading button").count(),
        11
      );
      const disclosure = page.locator(".studio-presets summary").first();
      await disclosure.waitFor({ state: "visible" });
      await disclosure.focus();
      await page.waitForFunction(() =>
        document.activeElement?.matches(".studio-presets summary")
      );
      assert.equal(
        await disclosure.evaluate((node) => node.parentElement.open),
        false
      );
      await page.keyboard.press("Enter");
      await page.locator(".studio-presets[open] select").first().focus();
      await page.keyboard.press("Escape");
      assert(
        await disclosure.evaluate(
          (el) => el === document.activeElement && el.matches(":focus-visible")
        )
      );
    }
    const input = page
      .locator('[data-output-field^="color:"] input:not([type=color])')
      .first();
    await input.fill("invalid");
    await page.waitForFunction(
      () => document.querySelector(".studio-draft-export button")?.disabled
    );
    await shot("blocked-" + width);
    await page
      .locator('[data-output-field^="color:"]')
      .getByRole("button", { name: /Reset/ })
      .click();
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  Object.assign(
    routes,
    await page.evaluate(
      async (url) => (await import(url)).seed(true),
      "/@fs/" + path.resolve("scripts/studio-product/editorial-seed.ts")
    )
  );
  if (!retained) {
    for (const [width, height] of [
      [1024, 768],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(origin + routes.candidate + "/settings");
      await page
        .getByRole("heading", { name: "Fields", exact: true })
        .waitFor();
      const context = page.locator(".studio-wizard-context strong");
      assert((await context.innerText()).length > 90);
      const trigger = page
        .locator('[data-field-id^="color:"] .field-rule-card__select')
        .first();
      await trigger.click();
      const value = page.getByLabel("Option value", { exact: true }).first();
      await value.fill("invalid");
      const correction = page.getByText(/Enter a color such as/i).first();
      await correction.waitFor();
      await correction.scrollIntoViewIfNeeded();
      assert(
        await correction.evaluate((node) => {
          const bounds = node.getBoundingClientRect(),
            footer = document
              .querySelector(".setup-flow__footer")
              .getBoundingClientRect();
          return (
            bounds.top >= 0 &&
            bounds.bottom <= footer.top &&
            document.documentElement.scrollWidth <= innerWidth
          );
        })
      );
      await shot("long-name-error-" + width);
      await page.getByRole("button", { name: "Discard", exact: true }).click();
      if (width === 768) {
        await page.getByLabel("Current step").selectOption("2");
        await page
          .getByRole("heading", { name: "Checks", exact: true })
          .waitFor();
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  for (const [kind, name] of [
    ["single", "Carrousel"],
    ["candidate", "Car candidate"],
    ["family", "Car editions"],
  ]) {
    console.log("Editing and exporting", kind);
    await page.goto(origin + routes[kind] + "/output");
    await enterOutput();
    if (kind === "family") {
      const design = page.getByLabel("Design", { exact: true });
      for (const index of [1, 0, 1]) {
        await design.selectOption({ index });
        await page.waitForFunction(
          ({ id, index }) =>
            document.querySelector(".studio-draft-export button")?.disabled ===
              false && document.getElementById(id)?.selectedIndex === index,
          { id: await design.getAttribute("id"), index }
        );
      }
    }
    const input = page.locator('[data-output-field^="text:"] input').first();
    const original = await input.inputValue();
    await input.fill("Changed");
    await page
      .locator("[data-template-package-canvas]")
      .getByText("Changed", { exact: true })
      .first()
      .waitFor();
    await input
      .locator("xpath=ancestor::fieldset[1]")
      .getByRole("button", { name: /Reset/ })
      .click();
    await page.waitForFunction(
      ({ id, value }) => document.getElementById(id)?.value === value,
      { id: await input.getAttribute("id"), value: original }
    );
    const mountCount = await page.evaluateHandle(() => {
      const root = document.querySelector(".studio-draft-preview");
      const selector = "[data-template-package-canvas]";
      const canvases = new Set(root.querySelectorAll(selector));
      const observer = new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes) {
            if (!(node instanceof Element)) continue;
            if (node.matches(selector)) canvases.add(node);
            for (const canvas of node.querySelectorAll(selector))
              canvases.add(canvas);
          }
      });
      observer.observe(root, { childList: true, subtree: true });
      return { canvases, observer };
    });
    const transform = page.locator("[data-studio-preview-transform]");
    const initialCamera = await transform.evaluate(
      (node) => node.style.transform
    );
    const timings = [];
    let expected = "Latest o";
    await input.fill(expected);
    const canvasText = page.locator("[data-template-package-canvas]");
    await canvasText.getByText(expected, { exact: true }).first().waitFor();
    for (const character of "utput") {
      expected += character;
      const trial = await input.evaluateHandle((control, value) => {
        const canvas = document.querySelector("[data-template-package-canvas]");
        const result = { start: 0, inputMs: null, previewMs: null };
        control.addEventListener(
          "keydown",
          () => {
            result.start = performance.now();
          },
          { once: true }
        );
        control.addEventListener(
          "input",
          () => {
            requestAnimationFrame(() => {
              if (control.value === value)
                result.inputMs = performance.now() - result.start;
            });
          },
          { once: true }
        );
        const observer = new MutationObserver(() => {
          if (!canvas.textContent.includes(value)) return;
          observer.disconnect();
          requestAnimationFrame(() => {
            result.previewMs = performance.now() - result.start;
          });
        });
        observer.observe(canvas, {
          subtree: true,
          childList: true,
          characterData: true,
        });
        return result;
      }, expected);
      await input.press(character);
      await page.waitForFunction(
        (result) => result.previewMs !== null && result.inputMs !== null,
        trial
      );
      timings.push(
        await trial.evaluate(({ inputMs, previewMs }) => ({
          inputMs,
          previewMs,
        }))
      );
      await trial.dispose();
    }
    const observedCanvasCount = await mountCount.evaluate(
      ({ canvases, observer }) => {
        observer.disconnect();
        return canvases.size;
      }
    );
    assert.equal(observedCanvasCount, 1);
    assert.equal(
      await transform.evaluate((node) => node.style.transform),
      initialCamera
    );
    await page.getByRole("button", { name: "Back to Library" }).click();
    await page.getByRole("heading", { name: "Library", exact: true }).waitFor();
    const card = page.getByTestId("template-card").filter({
      has: page.getByRole("heading", {
        name: kind === "candidate" ? /^Car candidate/ : name,
        exact: true,
      }),
    });
    if (!retained)
      await card.getByRole("button", { name: /^Continue draft · / }).waitFor();
    await card.locator(".template-card__open").click();
    await exp.or(resume).first().waitFor();
    if (await resume.isVisible()) {
      assert(retained, "Confirmed drafts should open directly");
      await resume.click();
    }
    await input.waitFor();
    assert.equal(await input.inputValue(), "Latest output");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      exp.click(),
    ]);
    const png = PNG.sync.read(await readFile(await download.path()));
    report.workflows.push({
      kind,
      reset: true,
      reopened: true,
      stableMount: true,
      observedCanvasCount,
      stableCamera: true,
      timings,
      pixels: digest(png.data),
      width: png.width,
      height: png.height,
    });
  }
  if (!retained) {
    await page.getByRole("heading", { name: "Library", exact: true }).waitFor();
    await page.goto(origin + routes.single + "/settings");
    await page.getByRole("heading", { name: "Fields", exact: true }).waitFor();
    await page.evaluate(async () => {
      const records = (await import("/src/workspace/studioRecords.ts"))
        .studioRecords;
      const inspect = records.recovery.inspect.bind(records.recovery);
      window.librarySessionCount = 0;
      const open = records.openSession.bind(records);
      records.openSession = (...args) => {
        window.librarySessionCount++;
        return open(...args);
      };
      window.releaseDraftLookups = [];
      records.recovery.inspect = (key) =>
        new Promise((resolve, reject) =>
          window.releaseDraftLookups.push(() =>
            reject(new Error("Controlled storage read failure"))
          )
        );
      window.restoreDraftLookup = () => (records.recovery.inspect = inspect);
    });
    await page.getByRole("button", { name: "Back to Library" }).click();
    await page.waitForFunction(() => window.releaseDraftLookups.length === 3);
    assert.equal(
      await page.getByRole("button", { name: /^Open template · / }).count(),
      await page.getByTestId("template-card").count()
    );
    await page.evaluate(() => {
      window.restoreDraftLookup();
      window.releaseDraftLookups.forEach((reject) => reject());
    });
    const card = page
      .getByTestId("template-card")
      .filter({ hasText: "Draft status unavailable" })
      .first();
    await card.getByText("Draft status unavailable").waitFor();
    const key = await card.getAttribute("data-template-key");
    await card.getByRole("button", { name: "Retry" }).click();
    await page
      .locator(`[data-template-key="${key}"]`)
      .getByRole("button", { name: /^Create output · / })
      .waitFor();
    assert.equal(await page.evaluate(() => window.librarySessionCount), 0);
    await page.reload();
    const fresh = page.getByRole("button", {
      name: "Create output · Carrousel",
      exact: true,
    });
    await fresh.waitFor();
    const other = await page.context().newPage();
    try {
      await other.goto(origin + routes.single + "/output");
      await other
        .getByLabel("Subtitle", { exact: true })
        .fill("Saved from another tab");
      await other
        .getByRole("button", { name: "Back to Library", exact: true })
        .click();
      await other
        .getByRole("button", {
          name: "Continue draft · Carrousel",
          exact: true,
        })
        .waitFor();
      await other.screenshot({ path: path.join(output, "library-recoverable-draft.png") });
    } finally {
      await other.close();
    }
    await fresh.click();
    await page.getByRole("dialog").waitFor();
    await page
      .getByRole("button", { name: "Continue draft", exact: true })
      .click();
    await editor.waitFor();
    assert.equal(
      await page.getByLabel("Subtitle", { exact: true }).inputValue(),
      "Saved from another tab"
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(origin + "/?studio-design-system=editorial");
    await page.getByRole("heading", { name: "Studio components" }).waitFor();
    const menuMotion = await page.getByRole("button", { name: "Template actions" }).evaluate(node => getComputedStyle(node).transitionDuration);
    assert(menuMotion.split(",").every(duration => Number.parseFloat(duration) <= 0.00001));
    report.reducedMotion = menuMotion;
    await shot("component-sheet");
    await page.getByRole("button", { name: "Template actions" }).click();
    await page.getByRole("menu").waitFor();
    await shot("component-sheet-menu");
    report.libraryChecks = {
      activationRecheckedAcrossTabs: true,
      pendingLabel: true,
      failedReadRetry: true,
      openedSessions: 0,
      browserZoom: await verifyEditorialZoom(origin, output),
    };
    const baseline = JSON.parse(
      await readFile(path.join(output, "../before/report.json"), "utf8")
    );
    assert.deepEqual(report.inputs, baseline.inputs);
    assert.deepEqual(
      report.workflows.map(({ kind, width, height, pixels }) => ({
        kind,
        width,
        height,
        pixels,
      })),
      baseline.workflows.map(({ kind, width, height, pixels }) => ({
        kind,
        width,
        height,
        pixels,
      }))
    );
  }
  await writeFile(
    path.join(output, "report.json"),
    JSON.stringify(report, null, 2) + "\n"
  );
} catch (error) {
  await writeFile(
    path.join(output, "failed-run.json"),
    JSON.stringify({ ...report, error: String(error) }, null, 2) + "\n"
  );
  console.error(error);
  const visible = await page
    .locator("body")
    .innerText({ timeout: 1500 })
    .catch(() => "Page unavailable");
  console.error(visible.slice(0, 2400));
  throw error;
} finally {
  await browser.close();
  await server.close();
}
