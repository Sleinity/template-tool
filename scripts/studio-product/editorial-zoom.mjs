// An isolated extension sets real per-tab browser zoom, which also exercises CSS reflow.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";

export async function verifyEditorialZoom(origin, output) {
  const directory = await mkdtemp(path.join(tmpdir(), "studio-zoom-"));
  const extension = path.join(directory, "extension");
  let context;
  try {
    await mkdir(extension);
    await writeFile(
      path.join(extension, "manifest.json"),
      JSON.stringify({
        manifest_version: 3,
        version: "1.0",
        name: "Local Studio zoom check",
        background: { service_worker: "zoom.js" },
      })
    );
    await writeFile(
      path.join(extension, "zoom.js"),
      "chrome.runtime.onInstalled.addListener(() => {});"
    );
    context = await chromium.launchPersistentContext(
      path.join(directory, "profile"),
      {
        channel: "chromium",
        headless: true,
        viewport: null,
        args: [
          "--window-size=1440,900",
          "--disable-extensions-except=" + extension,
          "--load-extension=" + extension,
        ],
      }
    );
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent("serviceworker"));
    const page = context.pages()[0];
    await page.goto(origin + "/templates");
    await page.evaluate(
      async (url) => (await import(url)).seed(),
      "/@fs/" + path.resolve("scripts/studio-product/editorial-seed.ts")
    );
    await page.reload();
    page.setDefaultTimeout(15000);
    const originalWidth = await page.evaluate(() => innerWidth);
    const car = page
      .getByTestId("template-card")
      .filter({
        has: page.getByRole("heading", { name: "Carrousel", exact: true }),
      });
    await car
      .getByRole("button", { name: "Create output · Carrousel" })
      .click();
    await page
      .getByLabel("Subtitle", { exact: true })
      .fill("Wide edit retained on a small screen");
    const zoom = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true,
      });
      await chrome.tabs.setZoom(tab.id, 2);
      return chrome.tabs.getZoom(tab.id);
    });
    assert.equal(zoom, 2);
    await page.waitForFunction(
      (width) => Math.abs(innerWidth - width / 2) <= 1,
      originalWidth
    );
    await page
      .getByRole("heading", { name: "A larger screen is needed for editing" })
      .waitFor();
    await page
      .getByRole("button", { name: "Back to Library", exact: true })
      .click();
    await car
      .getByRole("button", { name: "Continue draft · Carrousel" })
      .waitFor();
    await page
      .getByRole("heading", { name: "Cover", exact: true })
      .scrollIntoViewIfNeeded();
    const card = page.getByRole("button", { name: "Create output · Cover" });
    await card.focus();
    await card.press("Shift+Tab");
    await page.keyboard.press("Tab");
    assert(await card.evaluate((node) => node.matches(":focus-visible")));
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    await page.screenshot({ path: path.join(output, "library-zoom-200.png") });
    const zoomedWidth = await page.evaluate(() => innerWidth);
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true,
      });
      await chrome.tabs.setZoom(tab.id, 1);
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const actions = car.getByRole("button", { name: "Actions for Carrousel" });
    await actions.click();
    await page.getByRole("menuitem", { name: "Start fresh…" }).click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute("aria-label") ===
        "Actions for Carrousel"
    );
    await car
      .getByRole("button", { name: "Continue draft · Carrousel" })
      .click();
    await page
      .getByRole("heading", { name: "A larger screen is needed for editing" })
      .waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.equal(
      await page.getByLabel("Subtitle", { exact: true }).inputValue(),
      "Wide edit retained on a small screen"
    );
    return {
      mobileRecovery: true,
      menuFocusReturned: true,
      resizedEditPreserved: true,
      zoom,
      originalWidth,
      layoutWidth: zoomedWidth,
    };
  } finally {
    try {
      await context?.close();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}
