// Applied only to the isolated benchmark bundle. The same-package experiment
// assumes the harness owns every input. It is not a cache contract for SDK hosts.
function assertCount(source, marker, count) {
  if (source.split(marker).length - 1 !== count) throw new Error("Missing preview probe site: " + marker);
}

export function instrumentPreviewWork(source, id, inject) {
  function time(expression, label, key = "null", extra = "") {
    source = inject(source, expression,
      `window.measurePreviewWork("${label}", ${key}, () => ${expression}${extra})`);
  }
  if (id.endsWith("/render/TemplatePackageRenderer.tsx")) {
    const measure = "const measure = () => {";
    assertCount(source, measure, 2);
    for (const [label, next] of [["intrinsicText", "scheduleMeasure"], ["renderedLines", "schedule"]]) {
      source = inject(source, measure, `const measure = () => window.measurePreviewWork("${label}", null, () => {`);
      const end = "range.detach();\n    };\n    const " + next + " =";
      source = inject(source, end, end.replace("};", "});"));
    }
    time("primitiveTreeRevision(packageValue)", "primitiveRevision", "packageValue");
    time("resolveSourceCompositing(packageValue)", "compositing", "packageValue");
    time("resolvePackageMaskRelationships(packageValue)", "mask", "packageValue");
  } else if (id.endsWith("/useCoreLayoutRuntime.ts")) {
    time("createRendererLayoutScene(packageValue)", "layoutScene");
    time("settleCoreLayout({ scene, route, revision, publicationGeneration })", "preliminary", "null", ", { generation: publicationGeneration }");
    time("settleCoreLayout({ scene, route, revision, publicationGeneration, textMeasurements: Object.values(measurements) })", "settled", "null", ", { samples: Object.keys(measurements).length, generation: publicationGeneration }");
    for (const [setter, label] of [["setMeasurements", "clearMeasurements"], ["setTextLineObservations", "clearLines"]]) {
      source = inject(source, `() => ${setter}({})`, `() => { window.previewEvent?.("${label}", undefined, { entries: Object.keys(${setter === "setMeasurements" ? "measurements" : "textLineObservations"}).length, generation: publicationGeneration }); ${setter}({}); }`);
    }
    for (const [needle, label] of [["const current = { ...measurement,", "measure"], ["const current = { ...observation,", "lines"]]) {
      source = inject(source, needle, `window.previewEvent?.("${label}"); ${needle}`);
    }
  } else if (id.endsWith("/fieldSessionV2.tsx")) {
    source = inject(source, "? { ...rendererPackage } : null",
      "? (window.previewVariant === 'immutable-primitive' ? Object.freeze({ ...rendererPackage }) : { ...rendererPackage }) : null");
  } else if (id.endsWith("/primitives/resolvePrimitiveAppearance.ts")) {
    source = 'import { isImmutableData } from "../internal/immutableData";\n' + source;
    const signature = "export function primitiveTreeRevision(packageValue: TemplatePackageV1): string {";
    source = inject(source, signature, `const benchRevisions = new WeakMap();
      ${signature}
        if (window.previewVariant !== "immutable-primitive") return computeRevision(packageValue);
        const cached = benchRevisions.get(packageValue);
        if (cached !== undefined) return cached;
        const revision = computeRevision(packageValue);
        if (isImmutableData(packageValue)) benchRevisions.set(packageValue, revision);
        return revision;
      }
      function computeRevision(packageValue: TemplatePackageV1): string {`);
  } else if (id.endsWith("/scene/createCanonicalSceneGraph.ts")) {
    // Limit sharing to a single synchronous projection, including its graph-level metadata.
    const marker = "const maskResolution = resolvePackageMaskRelationships(packageValue);";
    assertCount(source, marker, 2);
    source = inject(source, "  const order = collectNodeOrder(packageValue);",
      "  const sharedMasks = window.previewVariant === 'scene-masks' ? window.measurePreviewWork('sceneMasks', null, () => resolvePackageMaskRelationships(packageValue)) : null;\n  const order = collectNodeOrder(packageValue);");
    source = inject(source, "order, context, borrowSourceEvidence));", "order, context, borrowSourceEvidence, sharedMasks));");
    source = inject(source, "): { node: CanonicalSceneNodeV1; unmapped:", "  sharedMasks,\n): { node: CanonicalSceneNodeV1; unmapped:");
    source = source.replaceAll(marker, "const maskResolution = sharedMasks ?? window.measurePreviewWork('sceneMasks', null, () => resolvePackageMaskRelationships(packageValue));");
  } else if (id.endsWith("/editor-performance/harness.tsx")) {
    source = inject(source, "const nativeControllers =",
      `for (const method of ["publishRuntimeReadiness", "publishFieldLayoutEvidence"]) {
        const original = session[method].bind(session);
        session[method] = (...args) => window.measurePreviewWork(method, null, () => original(...args));
      }
      const nativeControllers =`);
  }
  return source;
}

export function startPreviewWork({ variant, light }) {
  window.lightPreviewProbe = light;
  window.previewVariant = variant;
  const cache = new WeakMap();
  window.measurePreviewWork = (label, key, work, detail) => {
    const start = performance.now();
    const eligible = label === "primitiveRevision" && variant === "reuse-primitive";
    const reused = eligible && cache.has(key);
    const value = reused ? cache.get(key) : work();
    if (eligible && !reused) cache.set(key, value);
    window.previewEvent?.(label, undefined, { start, reused, ...detail });
    return value;
  };
}
