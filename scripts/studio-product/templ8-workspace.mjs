// Isolated Studio browser profile. These source ZIPs exercise host workflows.
import assert from "node:assert/strict";
import { verifyWorkspaceControls } from "./templ8-controls.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { basename, join, resolve } from "node:path";
import { createStudioViteServer } from "../repository/studio-vite-server.mjs";
import { launchBrowser } from "../fidelity/browser.mjs";

const [inputs, output] = process.argv.slice(2);
assert(inputs && output, "Supply the directory with the two Car ZIPs and an evidence directory.");
const server = await createStudioViteServer();
const files = {
  legacy: join(inputs, "template-package-car-liggend-wit-v0.6.1.zip"),
  candidate: join(inputs, "template-package-car-liggend-wit-v0.6.2-rc.2.zip"),
  hiring: join(inputs,"template-package-now-hiring-v0.6.2-rc.2.zip"),
  font: resolve("apps/studio/src/assets/fonts/rethink-sans-600.ttf"),
};
const faces = JSON.parse(await readFile("fidelity/fonts.json","utf8")).fonts.slice(0,3);
for (const face of faces) {
  files[face.id] = face.defaultSourcePath ?? face.sourcePath;
  face.filename = basename(files[face.id]);
}
server.middlewares.use((req, res, next) => {
  const file = files[req.url?.replace(/^\/inputs\//, "")];
  if (file) readFile(file).then(data => res.end(data), next); else next();
});
server.middlewares.stack.unshift(server.middlewares.stack.pop());
await mkdir(output, {recursive:true});
await server.listen();
const browser = await launchBrowser(false);
const deviceScaleFactor = Number(process.env.STUDIO_TEST_DEVICE_SCALE ?? 1);
const context = await browser.newContext({viewport:{width:1440,height:1120},deviceScaleFactor,acceptDownloads:true,hasTouch:true});
const page = await context.newPage();
const origin = server.resolvedUrls.local[0].replace(/\/$/,"");
page.setDefaultTimeout(20000);
const log = [];
const errors = [];
page.on("dialog", dialog => { if (dialog.type() === "beforeunload") void dialog.accept(); else void dialog.dismiss(); });
page.on("pageerror", e => errors.push(e.message));
const shot = name => page.screenshot({animations:"disabled",path:join(output,name+".png")});
const btn = name => page.getByRole("button",{name,exact:true});
const check = label => { log.push(label); console.log(label); };
const download = async () => {
  const [file] = await Promise.all([page.waitForEvent("download"),btn("Export PNG").click()]);
  const bytes = await readFile(await file.path());
  await page.waitForFunction(() => document.querySelector(".mt-output-problem") || !document.querySelector(".mt-artwork-actions")?.disabled);
  assert(bytes.length > 2000);
  return createHash("sha256").update(bytes).digest("hex");
};
try {
  const pointer = await context.newCDPSession(page);
  await pointer.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await page.goto(origin+"/templates");
  const routes = await page.evaluate(async url => (await import(url)).seed(true),"/@fs/"+resolve("scripts/studio-product/editorial-seed.ts"));
  await page.reload();
  await shot("empty");
  await btn("Open Library").first().click();
  await page.getByPlaceholder("Search templates").fill("Car candidate");
  const candidateCard = page.getByTestId("template-card").filter({hasText:"Car candidate"});
  const openCandidate = candidateCard.getByRole("button",{name:/^Open template · Car candidate/});
  const candidateMenu = candidateCard.getByRole("button",{name:/^Actions for Car candidate/});
  const menuOpacity = () => candidateMenu.evaluate(el=>getComputedStyle(el.closest(".mt-card-actions")).opacity);
  assert.equal(await menuOpacity(),"0");
  await candidateCard.hover();
  assert.equal(await menuOpacity(),"1");
  assert.equal(await candidateCard.locator(".template-thumbnail").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(58, 58, 58)");
  await shot("library-hover");
  const workspace = page.locator(".mt-workspace");
  const workspaceBounds = await workspace.boundingBox();
  await page.evaluate(async () => {
    const { studioRecords } = await import("/src/workspace/studioRecords.ts");
    const resolve = studioRecords.resolve;
    studioRecords.resolve = async (...args) => {
      studioRecords.resolve = resolve;
      await new Promise(release => { window.releaseTemplateOpening = release; });
      return resolve(...args);
    };
  });
  await openCandidate.click();
  await page.waitForFunction(() => Boolean(window.releaseTemplateOpening));
  assert.equal(await workspace.getAttribute("aria-busy"), "true");
  assert.deepEqual(await workspace.boundingBox(), workspaceBounds, "Opening a template should keep the workspace in place");
  await page.evaluate(() => { window.releaseTemplateOpening(); delete window.releaseTemplateOpening; });
  await page.locator("[data-template-package-canvas]").waitFor();
  await page.waitForFunction(()=>!document.querySelector(".mt-artwork-actions .studio-draft-export button")?.disabled);
  assert.equal(await btn("Steps").getAttribute("aria-pressed"),"true");
  const shortcut = page.locator(".mt-next-shortcut");
  await shortcut.waitFor();
  assert.deepEqual(await shortcut.locator("kbd").allTextContents(), ["Enter", "↵"]);
  assert.equal(await page.locator(".mt-editor-card .mt-card-body:visible").count(), 1);
  assert.equal(await page.locator(".mt-progress").innerText(), "0% Complete");
  assert.equal((await page.locator(".mt-editor .workspace-side-panel__header").boundingBox()).height, 66);
  assert.equal(await page.locator(".mt-editor .workspace-side-panel__header").evaluate(el=>getComputedStyle(el).backgroundColor), "rgb(231, 231, 231)");
  const firstStep = await page.locator(".mt-editor-card[aria-current=step] h3").innerText();
  await btn("Next").click();
  await page.waitForFunction(() => document.querySelector(".mt-editor-card[data-completed]")?.nextElementSibling?.getAttribute("aria-current") === "step");
  assert.equal(await page.locator(".mt-editor-card[data-completed] h3").innerText(), firstStep);
  assert.equal(await page.locator(".mt-editor-card .mt-card-body:visible").count(), 1);
  assert.equal(await page.locator(".mt-progress").innerText(), "9% Complete");
  await shot("steps");
  await btn("Next").click();
  await page.waitForFunction(() => document.querySelectorAll(".mt-editor-card[data-completed]").length === 2);
  const stepHeadings = page.locator(".mt-editor-card h3");
  const stepOrder = await stepHeadings.allTextContents();
  await page.getByRole("button", { name: /^Step 1:/ }).click();
  const activeStep = page.locator(".mt-editor-card[aria-current=step] h3");
  await activeStep.filter({ hasText: firstStep }).waitFor();
  assert.deepEqual(await stepHeadings.allTextContents(), stepOrder, "A completed step must reopen in its original position");
  assert.equal(await page.locator(".mt-editor-card .mt-card-body:visible").count(), 1);
  assert.equal(await page.locator(".mt-progress").innerText(), "18% Complete");
  await btn("Next").click();
  await activeStep.filter({ hasText: /^S2 – / }).waitFor({timeout:5000});
  assert.deepEqual(await stepHeadings.allTextContents(), stepOrder);
  for (let step = 3; step <= stepOrder.length; step++) {
    await btn("Next").click();
    await activeStep.filter({ hasText: stepOrder[step - 1] }).waitFor();
  }
  await btn("Next").click();
  await page.getByText("100% Complete",{exact:true}).waitFor();
  assert.equal(await activeStep.innerText(),stepOrder.at(-1));
  assert(await btn("Next").isDisabled());
  assert.equal(await btn("Done").count(),0);
  assert.equal(await shortcut.count(),0);
  await btn("Compact").click();
  assert.equal(await page.locator(".mt-editor-card .mt-card-body:visible").count(),11);
  assert.equal(await btn("Next").count(), 0);
  assert.equal(await shortcut.count(),0);
  const title = page.getByRole("textbox",{name:"Headline",exact:true});
  const original = await title.inputValue();
  const fieldBounds = await title.boundingBox();
  const assertFieldPaint = async (control, fill, stroke) => {
    await page.waitForFunction(({ control, fill, stroke }) => {
      const style = getComputedStyle(control);
      return style.backgroundColor === fill && style.borderTopColor === stroke;
    }, { control: await control.elementHandle(), fill, stroke }, { timeout: 5000 });
    assert.equal(await control.evaluate(el => getComputedStyle(el).borderTopWidth), "1px");
  };
  await assertFieldPaint(title,"rgb(31, 31, 31)","rgb(58, 58, 58)");
  await title.hover();
  await assertFieldPaint(title,"rgb(42, 42, 42)","rgb(160, 160, 160)");
  await title.focus();
  await assertFieldPaint(title,"rgb(58, 58, 58)","rgb(231, 231, 231)");
  const focusedBounds = await title.boundingBox();
  assert.equal(focusedBounds.width, fieldBounds.width);
  assert.equal(focusedBounds.height, fieldBounds.height);
  await shot("field-active");
  const canvas = await page.locator("[data-template-package-canvas]").elementHandle();
  await btn("Open Library").click();
  assert.equal(await openCandidate.getAttribute("aria-current"),"true");
  assert.equal(await candidateCard.locator(".template-thumbnail").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(231, 231, 231)");
  assert.equal(await menuOpacity(),"0");
  await page.waitForFunction(() => {
    const stage = document.querySelector(".mt-artwork .studio-setup-canvas").getBoundingClientRect();
    const art = document.querySelector("[data-studio-preview-transform]").getBoundingClientRect();
    return art.width > 0 && art.left >= stage.left - .1 && art.right <= stage.right + .1
      && art.top >= stage.top - .1 && art.bottom <= stage.bottom + .1;
  });
  const layout = await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    return {
      controlsWidth: bounds(".mt-editor").width,
      headerHeight: bounds(".mt-controls-heading").height,
      libraryWidth: bounds(".mt-library").width,
      artworkWidth: bounds("[data-studio-preview-transform]").width,
      controlFontSize: getComputedStyle(document.querySelector(".mt-card-heading")).fontSize,
    };
  });
  assert.equal(layout.controlsWidth, 420);
  assert.equal(layout.controlFontSize, "13px");
  check("Landscape artwork fits between both docks at the default camera scale");
  await shot("all-panels");
  await btn("Close Library").first().click();
  await page.waitForFunction(() => document.querySelector("[data-studio-preview-transform]")?.style.transform.endsWith("scale(0.4)"));
  await page.setViewportSize({width:768,height:1024});
  await title.fill("Summer edition");
  const camera = () => page.locator("[data-studio-preview-transform]").evaluate(el=>el.style.transform);
  const before = await camera();
  await btn("Close controls").click();
  await shot("preview-tablet");
  await btn("Show controls").click();
  assert.equal(await camera(),before); assert.equal(await title.inputValue(),"Summer edition");
  assert(await canvas.evaluate(node=>node === document.querySelector("[data-template-package-canvas]")));
  await shot("drawer-tablet");
  check("Library search, guided progression, Compact, same renderer and camera through portrait drawer toggles");
  await btn("Close controls").click();
  const first = await download();
  await btn("Show controls").click(); await title.fill("Winter edition");
  await btn("Close controls").click(); const second = await download();
  assert.notEqual(first,second);
  await page.reload();
  await title.waitFor(); assert.equal(await title.inputValue(),original);
  assert.equal(await page.locator('.mt-stage-footer button[aria-pressed="true"]').textContent(),"Compact");
  check("Two PNG variations, latest edits exported and clean reopen at defaults");
  await title.fill("Winter edition");
  await btn("Close controls").click(); assert.equal(await download(),second);
  await page.setViewportSize({width:1440,height:900});
  await btn("Show controls").click();
  await btn("Open Library").click();
  await candidateCard.hover();
  await candidateMenu.click();
  const continueDraft = page.getByRole("menuitem",{name:"Continue draft",exact:true});
  await page.getByRole("menuitem",{name:"Template Settings",exact:true}).waitFor();
  assert.equal(await continueDraft.count(),0);
  await page.keyboard.press("Escape");
  assert(await page.getByRole("complementary",{name:"Template library"}).isVisible());
  await title.fill("Recover this variation");
  await page.waitForFunction(async route=>{
    const {studioRecords}=await import("/src/workspace/studioRecords.ts");
    const id=decodeURIComponent(route.split("/")[2]).replace(/^single:/,"");
    return JSON.stringify((await studioRecords.recovery.inspect({kind:"single",templateId:id}))?.payload?.contentState)?.includes("Recover this variation");
  },routes.candidate);
  await page.waitForFunction(()=>document.querySelector(".studio-save-status")?.textContent === "Saved");
  await candidateCard.hover();
  await candidateMenu.click();
  await continueDraft.waitFor();
  await page.goto(origin+"/templates");
  await btn("Open Library").first().click();
  await page.getByPlaceholder("Search templates").waitFor();
  await openCandidate.click();
  await page.getByRole("heading",{name:"Continue your draft?"}).waitFor();
  await btn("Cancel").click();
  assert.equal(await candidateCard.getByText("Continue draft",{exact:true}).count(),0);
  await candidateMenu.focus();
  assert.equal(await menuOpacity(),"1");
  await candidateMenu.press("Enter");
  await continueDraft.waitFor();
  await shot("library-draft-menu");
  await continueDraft.click();
  assert.equal(await title.inputValue(),"Recover this variation");
  check("Equivalent inputs have identical PNG bytes; next variation recovers after reload");
  await page.setViewportSize({width:1440,height:900});
  // Keep the accepted image session alive across exports and carry it into the next saved edit.
  const media = page.locator(".mt-editor .ui-media-input").first();
  const originalImage = await media.locator(".ui-media-input__preview img").getAttribute("src");
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement("canvas"); canvas.width=73; canvas.height=51;
    const ctx=canvas.getContext("2d"); ctx.fillStyle="#df2546"; ctx.fillRect(0,0,73,51);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await media.locator("input").setInputFiles({name:"Variation.png",mimeType:"image/png",buffer:Buffer.from(encoded,"base64")});
  await page.waitForFunction(old => {
    const img = document.querySelector(".mt-editor .ui-media-input__preview img");
    return img?.complete && img.naturalWidth===73 && img.src!==old;
  },originalImage);
  assert.equal(await page.locator(".mt-image-filename").first().innerText(),"Variation.png");
  let downloads=0;
  page.on("download", () => { downloads++; });
  // Fail acquisition of the empty successor lease, after native PNG and cleanup succeeded.
  await page.evaluate(async () => {
    const {studioRecords}=await import("/src/workspace/studioRecords.ts");
    const begin=studioRecords.recovery.begin.bind(studioRecords.recovery);
    studioRecords.recovery.begin=async (...args) => { studioRecords.recovery.begin=begin; throw new Error("Controlled storage interruption"); };
  });
  const imagePng = await download();
  await btn("Retry cleanup").click();
  await btn("Retry cleanup").waitFor({state:"detached"});
  assert.equal(downloads,1);
  assert.equal(await media.locator(".ui-media-input__preview img").evaluate(img=>img.naturalWidth),73);
  await title.fill("After image export");
  await page.waitForFunction(async route=>{
    const {studioRecords}=await import("/src/workspace/studioRecords.ts");
    const id=decodeURIComponent(route.split("/")[2]).replace(/^single:/,"");
    return JSON.stringify((await studioRecords.recovery.inspect({kind:"single",templateId:id}))?.payload?.contentState)?.includes("After image export");
  },routes.candidate);
  await page.waitForFunction(()=>document.querySelector(".studio-save-status")?.textContent === "Saved");
  assert(await page.evaluate(async route=>{
    const {studioRecords}=await import("/src/workspace/studioRecords.ts");
    const id=decodeURIComponent(route.split("/")[2]).replace(/^single:/,"");
    return JSON.stringify((await studioRecords.recovery.inspect({kind:"single",templateId:id}))?.payload?.contentState)?.includes("After image export");
  },routes.candidate));
  const peer=await context.newPage();
  peer.on("pageerror", e => errors.push(e.message));
  await peer.goto(origin+routes.candidate+"/output");
  await peer.getByRole("button",{name:"Continue draft",exact:true}).click();
  await peer.waitForFunction(()=>document.querySelector(".mt-editor .ui-media-input__preview img")?.naturalWidth===73);
  assert.equal(await peer.getByRole("textbox",{name:"Headline",exact:true}).inputValue(),"After image export");
  await page.bringToFront();
  await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
  await btn("Back to templates").waitFor();
  assert(await btn("Export PNG").isDisabled());
  await btn("Back to templates").click();
  await Promise.all([peer.waitForEvent("download"),peer.getByRole("button",{name:"Export PNG",exact:true}).click()]);
  await peer.waitForFunction(()=>!document.querySelector(".mt-artwork-actions").disabled);
  await peer.reload();
  await peer.waitForFunction(()=>{ const img=document.querySelector(".mt-editor .ui-media-input__preview img"); return img?.complete && img.naturalWidth>0 && img.naturalWidth!==73; });
  assert.equal(await peer.getByRole("textbox",{name:"Headline",exact:true}).inputValue(),original);
  await peer.close();
  assert.notEqual(imagePng,second);
  check("Carried image and headline survive export/recovery, cleanup Retry downloads once, second tab supersedes old ownership");
  await page.goto(origin+routes.family+"/output");
  const designs = page.locator(".mt-design-options button");
  await designs.first().waitFor();
  assert.equal(await designs.count(),2);
  for (const design of await designs.all()) {
    await design.click(); await page.waitForFunction(el => el.getAttribute("aria-pressed") === "true", await design.elementHandle()); await download();
  }
  check("Mixed 0.6.1 and RC.2 Family: design switching and PNG export");
  await page.setViewportSize({width:1440,height:1120});
  await btn("Steps").click();
  await page.getByText("Select which design fits your application.",{exact:true}).waitFor();
  assert.equal((await page.locator(".mt-stage").boundingBox()).y, 80);
  await shot("family-steps");
  await page.locator('.mt-design-options button[aria-pressed="true"]').press("Enter");
  await page.waitForFunction(() => document.querySelector(".mt-editor-card[data-completed]")?.nextElementSibling?.getAttribute("aria-current") === "step");
  await btn("Compact").click();
  await btn("Workspace settings").click();
  await page.getByRole("menuitem",{name:"Show preview tools"}).click();
  await btn("Fit design").click();
  await btn("Workspace settings").click();
  await page.getByRole("menuitem",{name:"Hide preview tools"}).click();
  await btn("Open Library").click();
  await page.waitForFunction(() => {
    const artwork = document.querySelector("[data-studio-preview-transform]").getBoundingClientRect();
    const actions = document.querySelector(".mt-artwork-actions").getBoundingClientRect();
    return actions.top - artwork.bottom <= 40;
  });
  await shot("family-all-panels");
  await page.goto(origin+routes.candidate+"/settings");
  for (const step of ["Designs","Fonts","Checks","Fields","Review"]) {
    await btn(step).click(); await page.getByRole("heading",{name:step,exact:true}).first().waitFor();
    assert.equal(await page.locator(".mt-wizard-preview [data-template-package-canvas]").count(),1);
    await shot("wizard-"+step);
  }
  await page.goto(origin+"/templates/new");
  const dropzone = page.locator(".setup-package-dropzone");
  await dropzone.waitFor();
  await shot("wizard-import");
  await dropzone.hover();
  await assertFieldPaint(dropzone,"rgb(42, 42, 42)","rgb(160, 160, 160)");
  await page.keyboard.press("Tab");
  await dropzone.focus();
  await assertFieldPaint(dropzone,"rgb(58, 58, 58)","rgb(231, 231, 231)");
  check("All five wizard steps, populated preview rail and empty import");
  await verifyWorkspaceControls(page,origin);
  check("Seven field types and five Choice types, saved field descriptions, template reset, guided correction and multiline editing in single and Family sessions");
  const portrait=await page.evaluate(async ({url,faces})=>(await import(url)).seedPortraitOutput(faces),
    {url:"/@fs/"+resolve("scripts/studio-product/editorial-seed.ts"),faces});
  await page.emulateMedia({reducedMotion:"reduce"});
  await pointer.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await page.setViewportSize({width:768,height:1024});
  await page.goto(origin+portrait);
  await page.locator(".mt-editor .ui-media-input__preview img").first().waitFor();
  await page.locator(".mt-editor-card").last().scrollIntoViewIfNeeded();
  await btn("Close controls").tap();
  await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-label")==="Show controls");
  const frame=await page.locator("[data-template-package-canvas]").elementHandle();
  await shot("portrait-preview");
  await btn("Show controls").tap();
  await page.keyboard.press("Escape");
  assert(await frame.evaluate(el=>el===document.querySelector("[data-template-package-canvas]")));
  await page.setViewportSize({width:390,height:844});
  await btn("Open Library").tap();
  await page.getByPlaceholder("Search templates").fill("Hiring");
  await btn("Close").tap();
  await btn("Workspace settings").tap();
  await page.getByRole("menuitem",{name:"Template Settings"}).tap();
  await btn("Preview design").tap();
  await page.getByRole("dialog").locator("[data-template-package-canvas]").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Back to Library",exact:true}).tap();
  await page.locator(".mt-library-list").waitFor();
  await page.evaluate(()=>document.documentElement.style.zoom="2");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.getByPlaceholder("Search templates").fill("Hiring");
  await page.locator(".mt-template-select:visible").first().tap();
  await btn("Close controls").tap(); await btn("Show controls").tap();
  check("Portrait Now Hiring with exact fonts, reduced motion, narrow Library, touch dismissal, focus return and 200% CSS zoom");
  assert.deepEqual(errors,[]);
  await writeFile(join(output,"results.json"),JSON.stringify({browser:browser.version(),deviceScaleFactor,layout,first,second,checks:log},null,2));
} catch(error) {
  await shot("failure"); for (const tab of context.pages()) console.error(tab.url(), await tab.locator("body").innerText(),errors); throw error;
} finally { await browser.close(); await server.close(); }
