import type { TemplateNode, TemplatePackageV1 } from "@sleinity/template-core";

type RecordValue = Record<string, unknown>;
type SourceWarning = {
  code: string;
  nodeId?: string;
  details?: RecordValue;
};

function record(value: unknown): RecordValue | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as RecordValue
    : undefined;
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function records(value: unknown): RecordValue[] | undefined {
  return Array.isArray(value) && value.every(item => record(item) !== undefined)
    ? value as RecordValue[]
    : undefined;
}

function capture(node: TemplateNode, name: string): RecordValue | undefined {
  return record(record(node.extensions?.figma)?.[name]);
}

function hasOnlyReasons(items: unknown, reasons: readonly string[]): boolean {
  const entries = records(items);
  return Boolean(entries?.length && entries.every(entry =>
    typeof entry.reason === "string" && reasons.includes(entry.reason),
  ));
}

const weightByStyle: Readonly<Record<string, number>> = {
  THIN: 100, EXTRALIGHT: 200, ULTRALIGHT: 200, LIGHT: 300, REGULAR: 400,
  NORMAL: 400, MEDIUM: 500, SEMIBOLD: 600, DEMIBOLD: 600, BOLD: 700,
  EXTRABOLD: 800, ULTRABOLD: 800, BLACK: 900, HEAVY: 900,
};

function styleWeight(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const style = value.replace(/[\s_-]/g, "").toUpperCase();
  return hasOwn(weightByStyle, style) ? weightByStyle[style] : undefined;
}

/** Variation evidence here explains the source warning. Native font readiness still owns binary identity. */
function matchesWeightAxis(value: unknown, weight: unknown): boolean {
  const name = record(value);
  if (!name || typeof name.family !== "string" || typeof name.style !== "string") return false;
  if (Object.keys(name).some(key => !["family", "style", "variationSettings"].includes(key))) return false;
  if (!hasOwn(name, "variationSettings")) return true;
  const axes = record(name.variationSettings);
  return Boolean(axes && Object.keys(axes).every(key => key === "wght") &&
    (!hasOwn(axes, "wght") || (typeof weight === "number" && axes.wght === weight)));
}

function fontEvidenceIsRepresented(node: TemplateNode, notes: unknown): boolean {
  if (node.type !== "TEXT" || !("characters" in node.text)) return false;
  if (!hasOnlyReasons(notes, [
    "inline-font-name-metadata-has-no-new-authority",
    "inline-range-font-metadata-has-no-new-authority",
  ])) return false;

  const font = capture(node, "fontCapture");
  const weights = records(font?.weightDecisions);
  const rangeNames = records(font?.rangeFontNames);
  const properties = record(font?.properties);
  const name = record(properties?.fontName);
  const missingFont = record(properties?.hasMissingFont);
  const projectedRanges = node.text.styleRanges;
  if (font?.schemaVersion !== "figma-font-capture-v1" || font.sourceNodeId !== node.id ||
      !weights?.length || !rangeNames || missingFont?.status !== "captured" ||
      missingFont.value !== false || projectedRanges?.length !== weights.length) return false;
  if (!weights.every((entry, index) => {
    const projected = projectedRanges[index];
    const namedWeight = styleWeight(entry.style);
    return (entry.origin === "captured-range" || entry.origin === "captured-node") &&
      entry.start === projected.start && entry.end === projected.end &&
      entry.family === projected.family && entry.style === projected.style &&
      typeof entry.weight === "number" && entry.weight === projected.weight &&
      (namedWeight === undefined || namedWeight === entry.weight) &&
      entry.cssStyle === projected.cssStyle;
  })) return false;
  if (name?.status === "captured" &&
      !weights.every(entry => matchesWeightAxis(name.value, entry.weight))) return false;
  if (name?.status !== "captured" && name?.status !== "mixed") return false;
  if (rangeNames.length === 0) return name.status === "captured";
  return rangeNames.length === weights.length && rangeNames.every((range, index) =>
    range.family === weights[index].family && range.style === weights[index].style &&
    matchesWeightAxis(range, weights[index].weight),
  );
}

function representsUprightWeight(run: RecordValue): boolean {
  const name = record(run.fontName);
  const weight = styleWeight(run.fontStyle);
  return weight !== undefined && weight === run.fontWeight &&
    styleWeight(name?.style) === weight && matchesWeightAxis(name, weight);
}

function ordinaryTextCapture(node: TemplateNode): RecordValue | undefined {
  const text = capture(node, "textCapture");
  return text?.schemaVersion === "figma-text-capture-v1" && text.sourceNodeId === node.id
    ? text : undefined;
}

function textStyleNoteIsRepresented(node: TemplateNode, issues: unknown): boolean {
  if (node.type !== "TEXT" || !("characters" in node.text)) return false;
  const text = ordinaryTextCapture(node);
  const runs = records(record(text?.runs)?.entries);
  const entries = records(issues);
  const ranges = node.text.styleRanges;
  return Boolean(entries?.length && runs?.length && entries.every(entry => {
    if (typeof entry.sourceIndex !== "number") return false;
    const run = runs.find(candidate => candidate.sourceIndex === entry.sourceIndex);
    const value = record(run?.value);
    const notes = records(entry.notes);
    const name = record(value?.fontName);
    const projected = ranges?.find(range => range.start === run?.start && range.end === run?.end);
    return value && representsUprightWeight(value) &&
      projected && projected.family === name?.family && projected.style === name?.style &&
      projected.weight === value.fontWeight && projected.cssStyle === "normal" &&
      notes?.length && sameValue(notes, run?.notes) && notes.every(note =>
        note.path === "/fontStyle" && note.reason === "unrecognized-variant-retained-metadata-only",
      );
  }));
}

const neutralTextValues: Readonly<Record<string, unknown>> = {
  textDecoration: "NONE", textDecorationStyle: null, textDecorationOffset: null,
  textDecorationThickness: null, textDecorationColor: null, textDecorationSkipInk: null,
  textCase: "ORIGINAL", textTruncation: "DISABLED", maxLines: null, indentation: 0,
  paragraphIndent: 0, paragraphSpacing: 0, listSpacing: 0, textWrapStyle: "AUTO",
  hangingPunctuation: false, hangingList: false, hyperlink: null, textStyleId: "",
  fillStyleId: "", autoRename: false,
};

function emptyRecord(value: unknown): boolean {
  const object = record(value);
  return Boolean(object && Object.keys(object).length === 0);
}

function neutralTextProperty(key: string, value: unknown): boolean {
  if (hasOwn(neutralTextValues, key)) return value === neutralTextValues[key];
  if (key === "listOptions") return sameValue(value, { type: "NONE" });
  if (key === "boundVariables" || key === "openTypeFeatures") return emptyRecord(value);
  if (key === "textStyleOverrides") return Array.isArray(value) && value.length === 0;
  return false;
}

function sameValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => sameValue(item, right[index]));
  }
  const a = record(left);
  const b = record(right);
  return Boolean(a && b && Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(key => hasOwn(b, key) && sameValue(a[key], b[key])));
}

function paintEntries(node: TemplateNode, family: "fills" | "strokes" | "effects") {
  const appearance = capture(node, "appearanceCapture");
  if (appearance?.schemaVersion !== "figma-appearance-capture-v1") return undefined;
  const captured = record(appearance[family]);
  if (captured?.status !== "captured") return undefined;
  const entries = records(captured.entries);
  return entries?.every(entry => entry.status === "captured" && record(entry.value)) ? entries : undefined;
}

function richTextEvidenceIsNeutral(node: TemplateNode, limitations: unknown): boolean {
  if (node.type !== "TEXT" || !("characters" in node.text)) return false;
  if (!hasOnlyReasons(limitations, [
    "rich-properties-retained-without-new-projection-authority",
    "node-text-properties-retained-without-legacy-projection",
  ])) return false;

  const text = ordinaryTextCapture(node);
  const runs = records(record(text?.runs)?.entries);
  const legacy = record(text?.legacyQuery);
  const legacyRuns = records(legacy?.entries);
  const properties = record(text?.properties);
  const fills = paintEntries(node, "fills")?.map(entry => entry.value);
  // The bounded case is a uniform run. Mixed styling and unspecified defaults stay visible for review.
  if (runs?.length !== 1 || legacy?.status !== "captured" || legacyRuns?.length !== 1 || !properties || !fills ||
      !fills.every(fill => record(fill)?.type === "SOLID")) return false;
  const [run] = runs;
  const [legacyRun] = legacyRuns;
  const value = record(run.value);
  const legacyValue = record(legacyRun.value);
  const understoodRun = run.status === "captured" && Array.isArray(run.notes) && run.notes.length === 0 ||
    run.status === "partial" && textStyleNoteIsRepresented(node, [run]);
  if (!understoodRun || !value || !legacyValue || run.start !== 0 || run.end !== record(text?.content)?.utf16Length ||
      legacyRun.start !== run.start || legacyRun.end !== run.end ||
      !Object.entries(legacyValue).every(([key, property]) => sameValue(value[key], property)) ||
      !sameValue(value.fills, fills) || !representsUprightWeight(value)) return false;
  const allowedRunProperties = new Set(["fontStyle", "fills", ...Object.keys(legacyValue)]);
  const representedNodeProperties = new Set([
    "fontSize", "lineHeight", "letterSpacing", "textAlignHorizontal",
    "textAlignVertical", "textAutoResize", "leadingTrim",
  ]);
  const projectedText = node.text;
  return Object.entries(value).every(([key, property]) =>
    allowedRunProperties.has(key) || neutralTextProperty(key, property),
  ) && Object.entries(properties).every(([key, property]) => {
    const entry = record(property);
    return entry?.status === "not-exposed" || (entry?.status === "captured" &&
      (representedNodeProperties.has(key) && sameValue(entry.value, projectedText[key as keyof typeof projectedText]) ||
        neutralTextProperty(key, entry.value)));
  });
}

function strokeLayoutEvidenceIsNeutral(pkg: TemplatePackageV1, node: TemplateNode, limitations: unknown): boolean {
  if (!hasOnlyReasons(limitations, ["stroke-layout-inclusion-not-projected"])) return false;
  const layout = capture(node, "layoutCapture");
  const strokeLayout = record(record(layout?.properties)?.strokesIncludedInLayout);
  if (layout?.schemaVersion !== "figma-layout-capture-v1" || record(layout.source)?.nodeId !== node.id ||
      strokeLayout?.status !== "captured" || strokeLayout.value !== true) return false;
  // Explicitly captured empty lists on the frame and its direct participants cover both stroke-layout conventions.
  return [node.id, ...node.children].every(id => {
    const participant = pkg.nodes[id];
    return participant && paintEntries(participant, "strokes")?.length === 0 &&
      !participant.appearance.strokes?.length;
  });
}

function sameOpaqueRgb(left: unknown, right: unknown): boolean {
  const a = record(left);
  const b = record(right);
  return Boolean(a && b && [a, b].every(color => color.a === undefined || color.a === 1) &&
    (["r", "g", "b"] as const).every(channel => {
      const u = a[channel], v = b[channel];
      return typeof u === "number" && u >= 0 && u <= 1 &&
        typeof v === "number" && v >= 0 && v <= 1 && Math.round(u * 255) === Math.round(v * 255);
    }));
}

function backgroundEvidenceIsNeutral(pkg: TemplatePackageV1, node: TemplateNode, limitations: unknown): boolean {
  if (node.id !== pkg.rootNodeId || node.type !== "FRAME" ||
      !hasOnlyReasons(limitations, ["root-fill-reused-for-canvas", "legacy-color-or-opacity-rounded"])) return false;
  const background = capture(node, "backgroundCapture");
  const legacy = record(background?.legacyCanvas);
  const fills = paintEntries(node, "fills");
  const fill = record(fills?.[0]?.value);
  const projected = node.appearance.fills?.[0];
  const { cornerRadius, cornerRadii, borderRadius } = node.appearance;
  const { x, y, width, height } = node.bounds.relative;
  const figma = record(node.extensions?.figma);
  const transform = figma?.relativeTransform;
  const translationOnly = Array.isArray(transform) && transform.length === 2 &&
    transform.every((row, index) => Array.isArray(row) && row.length === 3 &&
      row[0] === (index === 0 ? 1 : 0) && row[1] === (index === 1 ? 1 : 0) && Number.isFinite(row[2]));
  return background?.schemaVersion === "figma-background-capture-v1" && record(background.source)?.rootNodeId === node.id &&
    legacy?.sourceRole === "root-fill" && legacy.sourceIndex === 0 &&
    fills?.length === 1 && fill?.type === "SOLID" && fill.visible === true && fill.opacity === 1 && fill.blendMode === "NORMAL" &&
    (!hasOwn(fill, "boundVariables") || emptyRecord(fill.boundVariables)) &&
    node.appearance.fills?.length === 1 && projected?.type === "SOLID" &&
    projected.visible !== false && (projected.opacity ?? 1) === 1 &&
    (projected.blendMode ?? "NORMAL") === "NORMAL" && sameOpaqueRgb(fill.color, projected.color) &&
    node.appearance.visible !== false && node.appearance.opacity === 1 &&
    ["NORMAL", "PASS_THROUGH"].includes(node.appearance.blendMode ?? "NORMAL") &&
    (cornerRadius ?? 0) === 0 && cornerRadii == null && borderRadius == null &&
    figma?.rotation === 0 && translationOnly && x === 0 && y === 0 &&
    width === pkg.canvas.width && height === pkg.canvas.height &&
    !node.mask?.isMask && !node.image && !node.vector && !node.shape &&
    node.appearance.effects.length === 0 && node.appearance.strokes.length === 0 &&
    paintEntries(node, "effects")?.length === 0 && paintEntries(node, "strokes")?.length === 0 &&
    sameOpaqueRgb(fill.color, legacy.value) && sameOpaqueRgb(legacy.value, pkg.canvas.background);
}

/** Classify existing exporter evidence without rewriting the source or making a render-readiness claim. */
export function isRepresentedSourceProjection(pkg: TemplatePackageV1, warning: SourceWarning): boolean {
  if (!warning.nodeId || !warning.details) return false;
  const node = pkg.nodes[warning.nodeId];
  if (!node) return false;
  switch (warning.code) {
    case "SOURCE_FONT_PROJECTION_LIMITATION":
      return fontEvidenceIsRepresented(node, warning.details.notes);
    case "SOURCE_TEXT_CAPTURE_PARTIAL":
      return textStyleNoteIsRepresented(node, warning.details.issues);
    case "SOURCE_TEXT_PROJECTION_LIMITATION":
      return richTextEvidenceIsNeutral(node, warning.details.limitations);
    case "SOURCE_LAYOUT_PROJECTION_LIMITATION":
      return strokeLayoutEvidenceIsNeutral(pkg, node, warning.details.limitations);
    case "SOURCE_BACKGROUND_PROJECTION_LIMITATION":
      return backgroundEvidenceIsNeutral(pkg, node, warning.details.limitations);
    default:
      return false;
  }
}
