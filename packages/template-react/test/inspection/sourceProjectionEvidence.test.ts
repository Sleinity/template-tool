import assert from "node:assert/strict";
import type { TemplatePackageV1 } from "@sleinity/template-core";
import { validateTemplatePackage } from "@sleinity/template-core";
import figmaFixture from "../../../../src/template-package/fixtures/figma-plugin-v0.4.1.json";
import {
  createTemplatePackageQualityReport,
  getDiagnosticAudience,
  type PackageQualitySupplementalDiagnostic,
} from "../../src/inspection";

const source = structuredClone(figmaFixture as unknown as TemplatePackageV1);
const root = source.nodes[source.rootNodeId];
const text = Object.values(source.nodes).find(node => node.type === "TEXT");
assert.ok(text?.type === "TEXT" && "characters" in text.text);
const solid = { type: "SOLID" as const, visible: true, opacity: 1, blendMode: "NORMAL", color: { r: 0.2, g: 0.4, b: 0.6, a: 1 } };
const emptyPaint = { status: "captured", entries: [] };
const capturedSolid = { status: "captured", entries: [{ status: "captured", value: solid }] };
const appearanceCapture = { schemaVersion: "figma-appearance-capture-v1", fills: capturedSolid, strokes: emptyPaint, effects: emptyPaint };
root.bounds.relative = { x: 0, y: 0, width: source.canvas.width, height: source.canvas.height };
root.appearance = { visible: true, opacity: 1, fills: [solid], strokes: [], effects: [] };
root.extensions = { figma: {
  appearanceCapture,
  relativeTransform: [[1, 0, 30], [0, 1, 40]],
  rotation: 0,
  backgroundCapture: {
    schemaVersion: "figma-background-capture-v1",
    source: { rootNodeId: root.id },
    legacyCanvas: { sourceRole: "root-fill", sourceIndex: 0, value: solid.color },
  },
  layoutCapture: {
    schemaVersion: "figma-layout-capture-v1",
    source: { nodeId: root.id },
    properties: { strokesIncludedInLayout: { status: "captured", value: true } },
  },
} };
source.canvas.background = { ...solid.color, a: 1 };
for (const id of root.children) {
  const child = source.nodes[id];
  child.extensions = { figma: { appearanceCapture } };
  child.appearance.strokes = [];
}
const weight = 600;
const fontName = { family: "Example Sans", style: "Semi Bold", variationSettings: { wght: weight } };
const legacyRun = { start: 0, end: 7, value: { fontName, fontWeight: weight } };
const range = { start: 0, end: 7, family: fontName.family, style: fontName.style, weight, cssStyle: "normal" as const, postScriptName: null };
const styleNote = { path: "/fontStyle", reason: "unrecognized-variant-retained-metadata-only" };
const textRun = { ...legacyRun, sourceIndex: 0, status: "partial", notes: [styleNote], value: {
  ...legacyRun.value, fontStyle: "SEMIBOLD", fills: [solid], paragraphSpacing: 0,
} };
const fontProperties = {
  hasMissingFont: { status: "captured", value: false },
  fontName: { status: "captured", value: fontName },
};
const fontCapture = {
  schemaVersion: "figma-font-capture-v1", sourceNodeId: text.id,
  properties: fontProperties, rangeFontNames: [fontName], weightDecisions: [{ ...range, origin: "captured-range" }],
};
const textCapture = {
  schemaVersion: "figma-text-capture-v1", sourceNodeId: text.id,
  content: { utf16Length: 7 },
  legacyQuery: { status: "captured", entries: [legacyRun] },
  runs: { status: "partial", entries: [textRun] },
  properties: { textTruncation: { status: "captured", value: "DISABLED" } },
};
text.text = { characters: "Example", fontFamily: fontName.family, fontSize: 16, styleRanges: [range] };
text.extensions = { figma: { appearanceCapture, textCapture, fontCapture } };

function warning(code: string, nodeId: string, details?: Record<string, unknown>): PackageQualitySupplementalDiagnostic {
  return { code, severity: "warning", category: "source", origin: "plugin", message: code, nodeId, details };
}
const reason = (value: string) => [{ reason: value }];
const font = warning("SOURCE_FONT_PROJECTION_LIMITATION", text.id, { notes: reason("inline-font-name-metadata-has-no-new-authority") });
const partial = warning("SOURCE_TEXT_CAPTURE_PARTIAL", text.id, { issues: [{ sourceIndex: 0, notes: [styleNote] }] });
const rich = warning("SOURCE_TEXT_PROJECTION_LIMITATION", text.id, { limitations: reason("rich-properties-retained-without-new-projection-authority") });
const layout = warning("SOURCE_LAYOUT_PROJECTION_LIMITATION", root.id, { limitations: reason("stroke-layout-inclusion-not-projected") });
const background = warning("SOURCE_BACKGROUND_PROJECTION_LIMITATION", root.id, { limitations: reason("root-fill-reused-for-canvas") });
const media = { ...warning("LARGE_EMBEDDED_ASSET", root.id), category: "assets" as const };

function getIssues(...diagnostics: PackageQualitySupplementalDiagnostic[]) {
  const { issues } = createTemplatePackageQualityReport({
    packageValue: source,
    validation: { ...validateTemplatePackage(source), pluginDiagnostics: [] },
    supplementalDiagnostics: diagnostics,
  });
  return diagnostics.map(diagnostic => {
    const issue = issues.find(issue => issue.code === diagnostic.code);
    assert.ok(issue);
    return [issue.severity, getDiagnosticAudience(issue)];
  });
}
const technical = ["info", "technical-trace"];
const review = ["warning", "user"];
assert.deepEqual(getIssues(font, partial, rich, layout, background, media), [
  technical, technical, technical, technical, technical, ["info", "user"],
]);

fontProperties.hasMissingFont.value = true;
assert.deepEqual(getIssues(font), [review]);
fontProperties.hasMissingFont.value = false;
fontName.variationSettings.wght = 700;
assert.deepEqual(getIssues(font, partial, rich), [review, review, review]);
fontName.variationSettings.wght = weight;
textRun.value.paragraphSpacing = 6;
textCapture.properties.textTruncation.value = "ENDING";
assert.deepEqual(getIssues(rich), [review]);
assert.deepEqual(getIssues({ ...partial, details: { issues: [{ sourceIndex: 0, notes: [
  styleNote, { path: "/unknown", reason: "unrecognized-variant-retained-metadata-only" },
] }] } }), [review]);
source.nodes[root.children[0]].appearance.strokes = [solid];
root.appearance.cornerRadius = 4;
assert.deepEqual(getIssues(layout, background), [review, review]);
assert.deepEqual(getIssues({ ...media, blocks: ["import"] }), [review]);
assert.deepEqual(getIssues({ ...media, severity: "error", blocks: ["export"] }), [["error", "user"]]);
