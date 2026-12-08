import type { TemplatePackageBundleDiagnostic } from "./types";
import { getFigmaProducerPolicy } from "../figmaProducerPolicy";
type RecordValue = Record<string, unknown>;
type Matrix = [
  [
    number,
    number,
    number
  ],
  [
    number,
    number,
    number
  ]
];
type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};
type Reason = {
  nodeId: string;
  path: string;
  reason: string;
};
type Projection = {
  bounds: {
    absolute: Rect;
    relative: Rect;
  };
  sizing: RecordValue;
  sourcePaths: string[];
};
export interface FigmaGeometryNormalization {
  schemaVersion: "figma-geometry-normalization-v1";
  producerVersion: "0.6.2-rc.2" | "0.6.2";
  mode: "axis-aligned-local" | "legacy";
  reasons: Reason[];
  original: {
    canvas: RecordValue;
    nodes: Record<string, {
      bounds: unknown;
      sizing: RecordValue;
    }>;
  };
  selected: {
    canvas: RecordValue;
    nodes: Record<string, Projection>;
  } | null;
}
const record = (v: unknown): v is RecordValue => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (v: object, k: string) => Object.prototype.hasOwnProperty.call(v, k);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const pointer = (v: string) => v.replace(/~/g, "~0").replace(/\//g, "~1");
const clone = <T>(v: T): T => structuredClone(v);
function same(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) return left.length === right.length && left.every((v,i)=>same(v,right[i]));
  if (!record(left) || !record(right)) return false;
  const keys=Object.keys(left);return keys.length===Object.keys(right).length&&keys.every(k=>own(right,k)&&same(left[k],right[k]));
}
const keys = ["width", "height", "x", "y", "rotation", "relativeTransform", "absoluteTransform", "absoluteBoundingBox", "absoluteRenderBounds", "minWidth", "maxWidth", "minHeight", "maxHeight"];
function space(key: string): string {
  if (["x", "y", "rotation", "relativeTransform"].includes(key))
    return "containing-parent";
  if (["absoluteTransform", "absoluteBoundingBox", "absoluteRenderBounds"].includes(key))
    return "page";
  return key === "parent" ? "source-hierarchy" : "node-local";
}
function matrix(v: unknown): v is Matrix { return Array.isArray(v) && v.length === 2 && v.every(r => Array.isArray(r) && r.length === 3 && r.every(finite)); }
function rect(v: unknown): v is Rect { return record(v) && Object.keys(v).sort().join(",") === "height,width,x,y" && [v.x, v.y, v.width, v.height].every(finite) && (v.width as number) >= 0 && (v.height as number) >= 0; }
function identity(v: unknown): boolean { return v === null || record(v) && typeof v.nodeId === "string" && v.nodeId.length > 0 && typeof v.nodeType === "string" && v.nodeType.length > 0; }
function shape(key: string, v: unknown): boolean {
  if (key === "parent")
    return identity(v);
  if (key.endsWith("Transform"))
    return matrix(v);
  if (key.endsWith("Bounds") || key === "absoluteBoundingBox")
    return v === null || rect(v);
  if (/^(min|max)/.test(key))
    return v === null || finite(v) && v > 0;
  return finite(v) && (!["width", "height"].includes(key) || v >= 0);
}
function property(p: unknown, id: string, key: string): p is RecordValue {
  return record(p) && p.sourcePath === `/figma/nodes/${pointer(id)}/${key}` && p.coordinateSpace === space(key) &&
    (p.status === "not-exposed" ? !own(p, "value") : p.status === "captured" && shape(key, p.value));
}
// Same 1e-7 linear/rotation thresholds as the existing primitive predicate.
function axisAligned(m: Matrix): boolean { return Math.abs(m[0][0] - 1) < 1e-7 && Math.abs(m[1][1] - 1) < 1e-7 && Math.abs(m[0][1]) < 1e-7 && Math.abs(m[1][0]) < 1e-7; }
function invertOrigin(parent: Matrix, child: Matrix): {
  x: number;
  y: number;
} {
  const [[a, c, tx], [b, d, ty]] = parent, det = a * d - b * c, x = child[0][2] - tx, y = child[1][2] - ty;
  return { x: (d * x - c * y) / det, y: (-b * x + a * y) / det };
}
function absoluteBox(m: Matrix, width: number, height: number): Rect {
  // Compute extents before page translation to avoid cancellation of fractional sizes.
  const corners = [[0, 0], [width, 0], [0, height], [width, height]].map(([x, y]) => [m[0][0] * x + m[0][1] * y, m[1][0] * x + m[1][1] * y]);
  const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
  return { x: x + m[0][2], y: y + m[1][2], width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
export function inspectCapturedGeometry(input: RecordValue, producerInput = false): {
  issues: Reason[];
  normalization: FigmaGeometryNormalization | null;
} {
  const issues: Reason[] = [], reasons: Reason[] = [], nodes = record(input.nodes) ? input.nodes : {}, rootId = typeof input.rootNodeId === "string" ? input.rootNodeId : "";
  const add = (list: Reason[], nodeId: string, path: string, reason: string) => list.push({ nodeId, path, reason });
  if (!record(nodes[rootId]))
    return { issues: [{ nodeId: rootId, path: "/rootNodeId", reason: "missing-root" }], normalization: null };
  const captures = new Map<string, RecordValue>(), parents = new Map<string, string | null>(), originalNodes: FigmaGeometryNormalization["original"]["nodes"] = {}, selectedNodes: Record<string, Projection> = {};
  for (const [id, value] of Object.entries(nodes)) {
    const base = `/nodes/${pointer(id)}`, node = record(value) ? value : {}, ext = record(node.extensions) ? node.extensions : {}, figma = record(ext.figma) ? ext.figma : {}, capture = record(figma.geometryCapture) ? figma.geometryCapture : {}, props = record(capture.properties) ? capture.properties : {};
    if (producerInput && own(ext, "geometryNormalization"))
      add(issues, id, `${base}/extensions/geometryNormalization`, "producer-supplied-sdk-history");
    if (capture.schemaVersion !== "figma-geometry-capture-v1" || !record(capture.source) || capture.source.nodeId !== id || capture.source.nodeType !== node.type || !property(capture.source.parent, id, "parent"))
      add(issues, id, base, "invalid-source-identity");
    for (const key of keys)
      if (!property(props[key], id, key))
        add(issues, id, `${base}/extensions/figma/geometryCapture/properties/${key}`, "invalid-geometry-property");
    for (const key of ["rotation", "relativeTransform", "minWidth", "maxWidth", "minHeight", "maxHeight"]) {
      const p = props[key];
      if (record(p) && p.status === "captured" && own(figma, key) && JSON.stringify(figma[key]) !== JSON.stringify(p.value))
        add(issues, id, `${base}/extensions/figma/${key}`, "raw-geometry-conflict");
    }
    if (!Array.isArray(node.children) || !node.children.every(c => typeof c === "string" && record(nodes[c])) || !record(node.sizing) || !record(node.sizing.horizontal) || !record(node.sizing.vertical))
      add(issues, id, base, "invalid-hierarchy-or-sizing");
    const parent = node.parentId === null ? null : typeof node.parentId === "string" ? node.parentId : undefined;
    if (parent === undefined || id === rootId && parent !== null || id !== rootId && (!parent || !record(nodes[parent]) || !Array.isArray((nodes[parent] as RecordValue).children) || !((nodes[parent] as RecordValue).children as unknown[]).includes(id)))
      add(issues, id, `${base}/parentId`, "invalid-exported-parent");
    parents.set(id, parent ?? null);
    if (id !== rootId && record(capture.source) && record(capture.source.parent) && capture.source.parent.status === "captured" && record(capture.source.parent.value) && capture.source.parent.value.nodeId !== parent)
      add(issues, id, base, "direct-parent-mismatch");
    if (record(capture.source) && record(capture.source.parent)) {
      if (capture.source.parent.status !== "captured")
        add(reasons, id, base, "source-parent-not-exposed");
      else if (id !== rootId && (!record(capture.source.parent.value) || !parent || !record(nodes[parent]) || capture.source.parent.value.nodeType !== (nodes[parent] as RecordValue).type))
        add(issues, id, base, "direct-parent-type-mismatch");
    }
    const ref = record(capture.transformReference) ? capture.transformReference : null;
    if (!ref || !Array.isArray(ref.ancestors) || !["resolved", "unresolved"].includes(String(ref.status)) || !["exported", "external", "unknown"].includes(String(ref.scope)))
      add(issues, id, base, "invalid-transform-reference");
    else {
      let expected = record(capture.source) && record(capture.source.parent) ? capture.source.parent.value : undefined;
      const seen = new Set([id]);
      for (const ancestor of ref.ancestors) {
        if (!record(ancestor) || !identity(ancestor) || !record(expected) || ancestor.nodeId !== expected.nodeId || ancestor.nodeType !== expected.nodeType || seen.has(ancestor.nodeId as string)) {
          add(issues, id, base, "invalid-ancestor-topology");
          break;
        }
        seen.add(ancestor.nodeId as string);
        expected = ancestor.parentStatus === "captured" && typeof ancestor.parentId === "string" && typeof ancestor.parentType === "string" ? { nodeId: ancestor.parentId, nodeType: ancestor.parentType } : null;
      }
      if (ref.status === "unresolved")
        add(reasons, id, base, "unresolved-transform-context");
      else if (ref.parent !== null && (!identity(ref.parent) || !record(ref.parent) || !ref.ancestors.some(a => record(a) && a.nodeId === (ref.parent as RecordValue).nodeId && a.nodeType === (ref.parent as RecordValue).nodeType)))
        add(issues, id, base, "unresolved-reference-identity");
      if (ref.scope === "exported" && record(ref.parent) && (!record(nodes[String(ref.parent.nodeId)]) || ref.capturePath !== `/nodes/${pointer(String(ref.parent.nodeId))}/extensions/figma/geometryCapture/properties/absoluteTransform`))
        add(issues, id, base, "invalid-exported-reference");
      if (ref.scope === "external" && record(ref.parent)) {
        const context = record(ref.externalContext) ? ref.externalContext : {}, p = context.absoluteTransform;
        if (!property(p, String(ref.parent.nodeId), "absoluteTransform"))
          add(issues, id, base, "invalid-external-transform");
        else if (p.status === "captured" && !axisAligned(p.value as Matrix))
          add(reasons, id, base, "external-transform-not-axis-aligned");
        else if (p.status !== "captured" && ref.parent.nodeType !== "PAGE")
          add(reasons, id, base, "external-transform-not-exposed");
      }
    }
    for (const key of ["width", "height", "rotation", "relativeTransform", "absoluteTransform"]) {
      const p = props[key];
      if (record(p) && p.status !== "captured")
        add(reasons, id, `${base}/extensions/figma/geometryCapture/properties/${key}`, "required-geometry-not-exposed");
    }
    for (const key of ["relativeTransform", "absoluteTransform"]) {
      const p = props[key];
      if (record(p) && matrix(p.value) && !axisAligned(p.value))
        add(reasons, id, `${base}/extensions/figma/geometryCapture/properties/${key}`, "transform-not-axis-aligned");
    }
    if (record(props.rotation) && finite(props.rotation.value) && Math.abs(props.rotation.value) > 1e-7)
      add(reasons, id, base, "rotation-not-axis-aligned");
    if (id === rootId && record(props.width) && record(props.height) && (!(Number(props.width.value) > 0) || !(Number(props.height.value) > 0)))
      add(reasons, id, base, "nonpositive-root-size");
    // Original producer targets are retained by E3a, independently of any later normalization.
    const conversions = Array.isArray(capture.legacyProjection) ? capture.legacyProjection : [], legacy = new Map<string, unknown>();
    for (const c of conversions) {
      if (!record(c) || typeof c.targetPath !== "string" || !Array.isArray(c.sourcePaths) || !c.sourcePaths.every(p => typeof p === "string") || !own(c, "value") || legacy.has(c.targetPath)) {
        add(issues, id, base, "invalid-legacy-conversion");
        continue;
      }
      legacy.set(c.targetPath, c.value);
    }
    const bounds = { absolute: legacy.get(`${base}/bounds/absolute`), relative: legacy.get(`${base}/bounds/relative`) }, sizing = clone(record(node.sizing) ? node.sizing : {});
    for (const axis of ["horizontal", "vertical"]) {
      if (!record(sizing[axis]))
        continue;
      for (const key of ["value", "min", "max"]) {
        const p = `${base}/sizing/${axis}/${key}`;
        if (!legacy.has(p))
          add(issues, id, p, "missing-legacy-conversion");
        else
          (sizing[axis] as RecordValue)[key] = clone(legacy.get(p));
      }
    }
    if (!legacy.has(`${base}/bounds/absolute`) || !legacy.has(`${base}/bounds/relative`))
      add(issues, id, base, "missing-legacy-bounds");
    if (producerInput && (!same(bounds,node.bounds) || !same(sizing,node.sizing)))
      add(issues, id, base, "legacy-projection-target-mismatch");
    originalNodes[id] = { bounds: clone(bounds), sizing };
    captures.set(id, { ...capture, properties: props });
  }
  // Linear traversal: cycles, disconnected nodes and duplicate child declarations are invalid.
  const reached = new Set<string>(), stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    if (reached.has(id)) {
      add(issues, id, "/nodes", "cyclic-or-duplicate-hierarchy");
      continue;
    }
    reached.add(id);
    const n = nodes[id];
    if (record(n) && Array.isArray(n.children))
      for (const child of n.children)
        if (typeof child === "string") {
          if (parents.get(child) !== id)
            add(issues, child, "/nodes", "child-parent-mismatch");
          stack.push(child);
        }
  }
  if (reached.size !== Object.keys(nodes).length)
    add(issues, rootId, "/nodes", "disconnected-hierarchy");
  if (issues.length)
    return { issues, normalization: null };
  const rootCapture = captures.get(rootId)!, rootConversions = rootCapture.legacyProjection as RecordValue[], oldCanvas: RecordValue = {};
  for (const key of ["width", "height"]) {
    const c = rootConversions.find(c => c.targetPath === `/canvas/${key}`);
    if (!c || !finite(c.value))
      issues.push({ nodeId: rootId, path: `/canvas/${key}`, reason: "missing-legacy-canvas" });
    else
      oldCanvas[key] = c.value;
  }
  const inputCanvas = record(input.canvas) ? input.canvas : null;
  if (!inputCanvas || ![inputCanvas.width, inputCanvas.height].every(finite))
    add(issues, rootId, "/canvas", "invalid-canvas");
  else if (producerInput && ["width", "height"].some(k => oldCanvas[k] !== inputCanvas[k]))
    add(issues, rootId, "/canvas", "legacy-canvas-mismatch");
  if (issues.length)
    return { issues, normalization: null };
  const producerVersion = getFigmaProducerPolicy(input.source)?.version;
  if (producerVersion !== "0.6.2" && producerVersion !== "0.6.2-rc.2")
    return { issues: [{ nodeId: rootId, path: "/source/pluginVersion", reason: "unsupported-geometry-version" }], normalization: null };
  const normalization: FigmaGeometryNormalization = { schemaVersion: "figma-geometry-normalization-v1", producerVersion, mode: reasons.length ? "legacy" : "axis-aligned-local", reasons, original: { canvas: oldCanvas, nodes: originalNodes }, selected: null };
  if (reasons.length)
    return { issues, normalization };
  for (const [id, c] of captures) {
    const node = nodes[id] as RecordValue, props = c.properties as RecordValue, get = (key: string) => (props[key] as RecordValue).value, w = get("width") as number, h = get("height") as number, m = get("absoluteTransform") as Matrix, parent = parents.get(id), parentCapture = parent ? captures.get(parent) : null;
    const origin = parentCapture ? invertOrigin(((parentCapture.properties as RecordValue).absoluteTransform as RecordValue).value as Matrix, m) : { x: 0, y: 0 };
    const sizing = clone(node.sizing as RecordValue);
    for (const [axis, dim] of [["horizontal", "width"], ["vertical", "height"]]) {
      const s = sizing[axis] as RecordValue;
      s.value = s.mode === "FIXED" ? get(dim) : null;
      for (const limit of ["min", "max"]) {
        const p = props[`${limit}${dim[0].toUpperCase()}${dim.slice(1)}`] as RecordValue;
        s[limit] = p.status === "captured" ? p.value : null;
      }
    }
    selectedNodes[id] = { bounds: { absolute: absoluteBox(m, w, h), relative: { ...origin, width: w, height: h } }, sizing, sourcePaths: [...["width", "height", "absoluteTransform", "relativeTransform", "minWidth", "maxWidth", "minHeight", "maxHeight"].map(k => `/nodes/${pointer(id)}/extensions/figma/geometryCapture/properties/${k}`), ...(parent ? [`/nodes/${pointer(parent)}/extensions/figma/geometryCapture/properties/absoluteTransform`] : [])] };
    if (!rect(selectedNodes[id].bounds.absolute) || !rect(selectedNodes[id].bounds.relative))
      add(issues, id, "/nodes", "nonfinite-derived-geometry");
  }
  const rootProperties = rootCapture.properties as RecordValue;
  normalization.selected = { canvas: { width: (rootProperties.width as RecordValue).value, height: (rootProperties.height as RecordValue).value }, nodes: selectedNodes };
  return { issues, normalization: issues.length ? null : normalization };
}
export function geometrySourceDiagnostics(value: RecordValue): TemplatePackageBundleDiagnostic[] {
  if (!getFigmaProducerPolicy(value.source)?.localGeometry)
    return [];
  return inspectCapturedGeometry(value, true).issues.map(r => ({ code: "SOURCE_PRODUCER_CONTRACT_INVALID", severity: "error", category: "source", message: "The geometry capture cannot be safely interpreted. Re-export with the matching plugin.", path: r.path, nodeId: r.nodeId, details: { validationStage: "raw-source", reason: r.reason } }));
}
export function normalizeFigmaGeometry(value: RecordValue): TemplatePackageBundleDiagnostic[] {
  if (value.schemaVersion !== "1.0" || !getFigmaProducerPolicy(value.source)?.localGeometry)
    return [];
  const { issues, normalization } = inspectCapturedGeometry(value);
  if (issues.length || !normalization)
    return issues.map(r => ({ code: "SOURCE_PRODUCER_CONTRACT_INVALID", severity: "error", category: "source", message: "The geometry capture cannot be safely normalized.", path: r.path, nodeId: r.nodeId, details: { reason: r.reason } }));
  const nodes = value.nodes as RecordValue, root = nodes[value.rootNodeId as string] as RecordValue, extensions = record(root.extensions) ? root.extensions : {};
  if (normalization.selected) {
    for (const [id, p] of Object.entries(normalization.selected.nodes)) {
      const n = nodes[id] as RecordValue;
      n.bounds = clone(p.bounds);
      n.sizing = clone(p.sizing);
    }
    value.canvas = { ...(value.canvas as RecordValue), ...normalization.selected.canvas };
  }
  root.extensions = { ...extensions, geometryNormalization: normalization };
  return [{ code: normalization.mode === "legacy" ? "SOURCE_GEOMETRY_LEGACY_FALLBACK" : "SOURCE_GEOMETRY_NORMALIZED", severity: normalization.mode === "legacy" ? "warning" : "info", category: "source", message: normalization.mode === "legacy" ? "This package retains legacy geometry because its coordinate context is outside the axis-aligned migration. Exact source evidence remains preserved." : "Captured local geometry supplies canonical bounds, precise sizing and canvas dimensions.", path: `/nodes/${pointer(value.rootNodeId as string)}/extensions/geometryNormalization`, details: { validationStage: "normalization", policy: "axis-aligned-local-v1", reasons: normalization.reasons } }];
}
