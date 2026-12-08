import assert from "node:assert/strict";
import { sevenFieldFixture } from "../field-rules/seven-field-fixture.mjs";

export async function verifyWorkspaceControls(page, origin) {
  const pkg = await sevenFieldFixture();
  const presets = { text:"Morning", textarea:"First\nSecond", number:24, color:"#2255ee", date:"2027-01-30" };
  for (const field of pkg.editableFields) {
    if (field.type === "number") field.configuration.format = { schemaVersion: "number-display-v1", suffix: "%" };
    if (!(field.type in presets)) continue;
    field.configuration.choices = { mode:"suggested", options:[
      {id:"original",label:"Original",value:field.defaultValue},
      {id:"alternative",label:"Alternative",value:presets[field.type]},
    ]};
  }
  const paths = await page.evaluate(async pkg => {
    const {appendSetupSources}=await import("/src/setup/setupSources.ts");
    const {studioRecords}=await import("/src/workspace/studioRecords.ts");
    const paths=[];
    for (const count of [1,2]) {
      const sources=Array.from({length:count}, (_, index)=>({id:"control-"+index,name:"Control "+index,packageValue:{...pkg,name:"Control "+index}}));
      const session=appendSetupSources(null,[],sources,"Controls");
      try {
        const record=await studioRecords.saveTemplate(session,{name:"Controls"});
        paths.push("/templates/"+encodeURIComponent((count===1?"single:":"family:")+record.id)+"/output");
      } finally { session.dispose(); }
    }
    return paths;
  },pkg);
  for (const path of paths) {
    const description = "Use a short headline that fits the design.";
    await page.goto(origin+path.replace(/\/output$/u,"/settings"));
    const field = page.locator(".studio-field-rule-list").getByRole("button",{name:"Headline",exact:true});
    await field.waitFor();
    if (await field.getAttribute("aria-expanded") !== "true") await field.click();
    await page.getByLabel("Field description",{exact:true}).fill(description);
    await page.getByRole("button",{name:"Apply changes",exact:true}).click();
    await page.getByRole("button",{name:"Review",exact:true}).click();
    await page.getByRole("button",{name:"Save changes",exact:true}).click();
    await page.waitForURL(url=>!url.pathname.endsWith("/settings"));
    await page.goto(origin+path);
    const editor=page.getByRole("group",{name:"Template controls",exact:true});
    await editor.waitFor();
    if (await page.getByRole("button",{name:"Compact",exact:true}).getAttribute("aria-pressed") !== "true")
      await page.getByRole("button",{name:"Compact",exact:true}).click();
    assert.equal(await editor.getByText(description,{exact:true}).count(),0);
    for (const field of pkg.editableFields.filter(field=>field.type in presets)) {
      const card=editor.getByRole("region",{name:"Edit "+field.label,exact:true});
      if (field.type==="color") {
        await card.getByRole("button",{name:"Alternative"}).click();
        await card.locator("summary").click();
      } else {
        await card.getByText("Presets",{exact:true}).click();
        await card.getByRole("combobox").selectOption("alternative");
      }
      const input=card.getByRole("textbox",{name:field.label,exact:true});
      await page.waitForFunction(([id,value])=>document.getElementById(id)?.value===value,[await input.getAttribute("id"),String(presets[field.type])]);

    }
    const toggle=editor.getByRole("switch",{name:"Show body"});
    const bodyInPreview=page.locator('[data-template-package-canvas] [data-package-node-id="58:60"]');
    await bodyInPreview.waitFor();
    await toggle.click(); await page.waitForFunction(el=>el.getAttribute("aria-checked")==="false",await toggle.elementHandle());
    await bodyInPreview.waitFor({state:"hidden"});
    assert.equal(await editor.getByText("Hidden in this design.",{exact:true}).count(),0);
    assert.equal(await editor.getByRole("button",{name:/^Reset /}).count(),0);
    const designs=editor.locator(".mt-design-options button");
    if (await designs.count() > 1) {
      await designs.last().click();
      await page.waitForFunction(el=>el.getAttribute("aria-pressed")==="true",await designs.last().elementHandle());
    }
    const resetFromSettings=async () => {
      await page.getByRole("button",{name:"Workspace settings",exact:true}).click();
      await page.getByRole("menuitem",{name:"Reset template",exact:true}).click();
      return page.getByRole("dialog",{name:"Reset template?"});
    };
    const hero=editor.getByRole("region",{name:"Edit Hero",exact:true});
    const heroImage=hero.locator(".ui-media-input__preview img");
    const originalImage=await heroImage.getAttribute("src");
    const png=await page.evaluate(() => {
      const canvas=document.createElement("canvas");
      canvas.width=24; canvas.height=24;
      const paint=canvas.getContext("2d");
      paint.fillStyle="#923acd"; paint.fillRect(0,0,24,24);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await hero.locator('input[type="file"]').setInputFiles({name:"Replacement.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
    await hero.getByText("Replacement.png",{exact:true}).waitFor();
    assert.notEqual(await heroImage.getAttribute("src"),originalImage);
    const reset=await resetFromSettings();
    await reset.getByRole("button",{name:"Cancel",exact:true}).click();
    assert.equal(await toggle.getAttribute("aria-checked"),"false");
    const invalidDate=editor.getByRole("textbox",{name:"Date",exact:true});
    await invalidDate.fill("2027-");
    await (await resetFromSettings()).getByRole("button",{name:"Reset template",exact:true}).click();
    await page.waitForFunction(() => document.querySelector(".mt-stage .studio-save-status")?.textContent === "Saved");
    assert.equal(await toggle.getAttribute("aria-checked"),"true");
    assert.equal(await heroImage.getAttribute("src"),originalImage);
    assert.equal(await hero.getByText("Replacement.png",{exact:true}).count(),0);
    if (await designs.count() > 1) assert.equal(await designs.first().getAttribute("aria-pressed"),"true");
    for (const field of pkg.editableFields.filter(field=>field.type in presets)) {
      const card=editor.getByRole("region",{name:"Edit "+field.label,exact:true});
      if (field.type === "color") {
        assert.equal(await card.getByRole("button",{name:"Original",exact:true}).getAttribute("aria-pressed"),"true");
        await card.locator("summary").click();
      }
      const input=card.getByRole("textbox",{name:field.label,exact:true});
      assert.equal(await input.inputValue(),String(field.defaultValue));
    }
    const amount=editor.locator(".mt-number-box");
    assert.equal(await amount.locator("span").last().innerText(),"%");
    assert((await amount.boundingBox()).width < 140);
    const date=editor.getByRole("textbox",{name:"Date",exact:true});
    await date.fill("2027-");
    await page.getByRole("button",{name:"Steps",exact:true}).click();
    await page.getByRole("button",{name:"Check input",exact:true}).first().click();
    await page.waitForFunction(el=>document.activeElement===el,await date.elementHandle());
    await date.fill("2027-01-30");
    const headlineStep=editor.getByRole("button",{name:/^Step \d+: Headline$/});
    await headlineStep.click();
    const headline=editor.getByRole("textbox",{name:"Headline",exact:true});
    await editor.getByText(description,{exact:true}).waitFor();
    const client=await page.context().newCDPSession(page);
    await headline.focus();
    await client.send("Input.imeSetComposition",{text:"漢",selectionStart:1,selectionEnd:1});
    await headline.dispatchEvent("keydown",{key:"Enter",keyCode:229,isComposing:true});
    assert(await headline.isVisible() && await headline.evaluate(el=>!el.closest("[inert]")));
    await client.send("Input.insertText",{text:"漢字"});
    await client.detach();
    await page.waitForFunction(el=>el.value.includes("漢字"),await headline.elementHandle());
    const bodyStep=editor.getByRole("button",{name:/^Step \d+: Body$/});
    await bodyStep.click();
    assert.equal(await editor.getByText(description,{exact:true}).count(),0);
    const body=editor.getByRole("textbox",{name:"Body",exact:true});
    await page.waitForFunction(el=>document.activeElement===el,await body.elementHandle());
    await body.fill("One");
    assert.equal(await body.inputValue(),"One");
    await body.press("End");
    await body.press("Enter");
    assert.equal(await body.inputValue(),"One\n");
    const bodyNode = await body.elementHandle();
    await page.getByRole("button",{name:"Compact",exact:true}).click();
    assert(await body.evaluate((element, node)=>element === node, bodyNode), "Switching mode must retain the textarea element");
    assert.equal(await body.inputValue(),"One\n",path);
    const exportButton=page.getByRole("button",{name:"Export PNG",exact:true});
    await Promise.all([page.waitForEvent("download"),exportButton.click()]);
    await page.waitForFunction(()=>!document.querySelector(".mt-artwork-actions").disabled);
  }
}
