import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { normalizeTemplatePackageV1ToV2 } from "@sleinity/template-core";

export async function sevenFieldFixture() {
  const fixture = JSON.parse(await readFile(resolve("src/template-package/fixtures/figma-plugin-v0.4.1.json"), "utf8"));
  const packageValue = normalizeTemplatePackageV1ToV2(fixture).package;
  if (!packageValue) throw new Error("Integration source must normalize.");
  packageValue.name = "Seven field proof";
  packageValue.fontRequirements = [];
  for (const node of Object.values(packageValue.nodes)) {
    if (node.type === "TEXT") {
      node.text.fontFamily = "sans-serif";
      if (node.extensions?.figma?.style) node.extensions.figma.style.fontFamily = "sans-serif";
    }
  }
  packageValue.nodes[packageValue.rootNodeId].appearance.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1, a: 1 }, opacity: 1, visible: true, blendMode: "NORMAL" }];
  packageValue.editableFields = [
    { id: "text:headline", type: "text", label: "Headline", binding: { kind: "text-characters", nodeId: "58:57" }, defaultValue: "Headline", configuration: {} },
    { id: "textarea:body", type: "textarea", label: "Body", binding: { kind: "text-characters", nodeId: "58:60" }, defaultValue: "One\nTwo", configuration: {} },
    { id: "image:hero", type: "image", label: "Hero", binding: { kind: "image-content", nodeId: "58:61" }, defaultValue: { assetId: packageValue.nodes["58:61"].image.assetId, placement: { mode: "imported" } }, configuration: { replacementPlacement: "fill" } },
    { id: "color:color", type: "color", label: "Brand", controlRole: "brand-color", binding: { kind: "solid-fill-color", nodeId: packageValue.rootNodeId, sourceIndex: 0 }, defaultValue: "#ffffff", configuration: {} },
    { id: "number:amount", type: "number", label: "Amount", binding: { kind: "text-characters", nodeId: "58:76" }, defaultValue: 10, configuration: {} },
    { id: "date:date", type: "date", label: "Date", binding: { kind: "text-characters", nodeId: "58:79" }, defaultValue: "2026-11-04", configuration: {} },
    { id: "boolean:visible", type: "boolean", label: "Show body", binding: { kind: "structural-visibility", nodeId: "58:60" }, defaultValue: true, configuration: {} },
  ];
  packageValue.editableFieldOrder = packageValue.editableFields.map((field) => field.id);
  packageValue.referencePreview = { assetId: packageValue.nodes["58:61"].image.assetId, width: packageValue.canvas.width, height: packageValue.canvas.height };
  return packageValue;
}
