import type { TemplatePackageBundleDiagnostic } from "./types";
type RecordValue = Record<string, unknown>;
const record = (v: unknown): v is RecordValue => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (v: object, k: string): boolean => Object.prototype.hasOwnProperty.call(v, k);
const pointer = (v: string): string => v.replace(/~/g, "~0").replace(/\//g, "~1");
const requiredProperties: Record<string, readonly string[]> = {
    "geometryCapture": [
        "width",
        "height",
        "x",
        "y",
        "rotation",
        "relativeTransform",
        "absoluteTransform",
        "absoluteBoundingBox",
        "absoluteRenderBounds",
        "minWidth",
        "maxWidth",
        "minHeight",
        "maxHeight"
    ],
    "layoutCapture": [
        "layoutMode",
        "layoutWrap",
        "primaryAxisSizingMode",
        "counterAxisSizingMode",
        "primaryAxisAlignItems",
        "counterAxisAlignItems",
        "paddingTop",
        "paddingRight",
        "paddingBottom",
        "paddingLeft",
        "itemSpacing",
        "counterAxisSpacing",
        "counterAxisAlignContent",
        "itemReverseZIndex",
        "strokesIncludedInLayout",
        "clipsContent",
        "layoutPositioning",
        "layoutSizingHorizontal",
        "layoutSizingVertical",
        "layoutGrow",
        "layoutAlign",
        "constraints",
        "gridRowCount",
        "gridColumnCount",
        "gridRowGap",
        "gridColumnGap",
        "gridRowSizes",
        "gridColumnSizes",
        "gridAutoTracks",
        "gridItemsPositioning",
        "gridRowAnchorIndex",
        "gridColumnAnchorIndex",
        "gridRowSpan",
        "gridColumnSpan",
        "gridChildHorizontalAlign",
        "gridChildVerticalAlign"
    ],
    "fontCapture": [
        "fontName",
        "fontWeight",
        "hasMissingFont"
    ],
    "textCapture": [
        "fontSize",
        "lineHeight",
        "letterSpacing",
        "textDecoration",
        "textDecorationStyle",
        "textDecorationOffset",
        "textDecorationThickness",
        "textDecorationColor",
        "textDecorationSkipInk",
        "textCase",
        "textAlignHorizontal",
        "textAlignVertical",
        "textAutoResize",
        "textTruncation",
        "maxLines",
        "paragraphIndent",
        "paragraphSpacing",
        "listSpacing",
        "textWrapStyle",
        "hangingPunctuation",
        "hangingList",
        "leadingTrim",
        "hyperlink",
        "openTypeFeatures",
        "textStyleId",
        "fillStyleId",
        "autoRename"
    ]
};
// Raw records are observational. This checks envelopes/references, not Figma projection algorithms.
export function validateRcProducerCapture(value: RecordValue): TemplatePackageBundleDiagnostic[] {
    const diagnostics: TemplatePackageBundleDiagnostic[] = [];
    const issue = (path: string, reason: string): void => { diagnostics.push({ code: "SOURCE_PRODUCER_CONTRACT_INVALID", severity: "error", category: "source", message: "The RC package does not satisfy its producer capture contract. Re-export it with the matching plugin.", path, details: { validationStage: "raw-source", producerVersion: record(value.source) ? value.source.pluginVersion : null, reason } }); };
    const require = (ok: unknown, path: string, reason: string): boolean => { if (!ok)
        issue(path, reason); return Boolean(ok); };
    // Iterative descriptor walk: no toJSON/accessor calls, cycles or non-finite JSON numbers.
    function jsonSafe(v: unknown): boolean {
        const active = new Set<object>(), done = new Set<object>();
        const stack: Array<{
            value: unknown;
            leave?: boolean;
        }> = [{ value: v }];
        while (stack.length) {
            const f = stack.pop()!, x = f.value;
            if (x === null || typeof x === 'string' || typeof x === 'boolean')
                continue;
            if (typeof x === 'number') {
                if (!Number.isFinite(x))
                    return false;
                continue;
            }
            if (typeof x !== 'object')
                return false;
            if (f.leave) {
                active.delete(x);
                done.add(x);
                continue;
            }
            if (active.has(x))
                return false;
            if (done.has(x))
                continue;
            const proto = Object.getPrototypeOf(x);
            if (!Array.isArray(x) && proto !== Object.prototype && proto !== null)
                return false;
            if (Object.getOwnPropertySymbols(x).length)
                return false;
            active.add(x);
            stack.push({ value: x, leave: true });
            const descriptors = Object.getOwnPropertyDescriptors(x);
            if (Array.isArray(x) && Object.keys(x).length !== x.length)
                return false;
            for (const [key, d] of Object.entries(descriptors)) {
                if (Array.isArray(x) && key === 'length')
                    continue;
                if (!('value' in d) || !d.enumerable)
                    return false;
                stack.push({ value: d.value });
            }
        }
        return true;
    }
    function at(path: unknown): unknown {
        if (typeof path !== 'string' || !path.startsWith('/'))
            return undefined;
        let v: unknown = value;
        for (const part of path.slice(1).split('/')) {
            if (/~(?![01])/u.test(part))
                return undefined;
            const key = part.replace(/~1/g, '/').replace(/~0/g, '~');
            if (!v || typeof v !== 'object' || !own(v, key))
                return undefined;
            v = (v as RecordValue)[key];
        }
        return v;
    }
    function envelope(v: unknown, version: string, path: string): RecordValue | null {
        if (!require(record(v), path, 'missing-or-unsupported-capture-schema'))
            return null;
        if (!require(jsonSafe(v), path, 'unsafe-capture-value'))
            return null;
        if (!require((v as RecordValue).schemaVersion === version, path, 'missing-or-unsupported-capture-schema'))
            return null;
        return v as RecordValue;
    }
    function properties(v: unknown, allowed: readonly string[], path: string, id: string, family: string): void {
        if (!require(record(v), path, 'missing-property-map'))
            return;
        require(requiredProperties[family].every(key => own(v as RecordValue, key)), path, "missing-required-source-property");
        for (const [key, p] of Object.entries(v as RecordValue))
            require(record(p) && allowed.includes(String(p.status)) && p.sourcePath === `/figma/nodes/${pointer(id)}/${key}` && (p.status !== 'captured' && p.status !== 'partial' || own(p, 'value')), `${path}/${pointer(key)}`, 'invalid-or-unavailable-property');
    }
    function entries(v: unknown, path: string): void {
        if (!require(Array.isArray(v), path, 'missing-ordered-entries'))
            return;
        (v as unknown[]).forEach((e, i) => require(record(e) && e.sourceIndex === i && ['captured', 'partial'].includes(String(e.status)) && record(e.value), `${path}/${i}`, 'invalid-ordered-entry'));
    }
    const nodes = record(value.nodes) ? value.nodes : {};
    const rootId = typeof value.rootNodeId === 'string' ? value.rootNodeId : '';
    if (!require(record(nodes[rootId]), '/rootNodeId', 'missing-exported-root'))
        return diagnostics;
    for (const [id, n] of Object.entries(nodes)) {
        if (!require(record(n), `/nodes/${pointer(id)}`, 'invalid-node-record'))
            continue;
        const node = n as RecordValue, base = `/nodes/${pointer(id)}/extensions/figma`, ext = record(node.extensions) && record(node.extensions.figma) ? node.extensions.figma : {};
        require(node.id === id, `/nodes/${pointer(id)}/id`, 'node-identity-mismatch');
        const appearance = envelope(ext.appearanceCapture, 'figma-appearance-capture-v1', `${base}/appearanceCapture`);
        if (appearance)
            for (const family of ['fills', 'strokes', 'effects']) {
                const f = appearance[family], p = `${base}/appearanceCapture/${family}`;
                if (require(record(f) && f.sourceProperty === family && f.sourcePath === `/figma/nodes/${pointer(id)}/${family}` && ['captured', 'partial', 'mixed', 'not-exposed'].includes(String(f.status)), p, 'invalid-or-unavailable-appearance-family')) {
                    const r = f as RecordValue;
                    if (r.status === 'captured' || r.status === 'partial')
                        entries(r.entries, `${p}/entries`);
                    else
                        require(!own(r, 'entries'), p, 'non-array-state-has-entries');
                }
            }
        const geometry = envelope(ext.geometryCapture, 'figma-geometry-capture-v1', `${base}/geometryCapture`);
        if (geometry) {
            require(record(geometry.source) && geometry.source.nodeId === id && geometry.source.nodeType === node.type, `${base}/geometryCapture/source`, 'source-identity-mismatch');
            properties(geometry.properties, ['captured', 'not-exposed'], `${base}/geometryCapture/properties`, id, "geometryCapture");
            require(record(geometry.source) && record(geometry.source.parent) && ['captured', 'not-exposed'].includes(String(geometry.source.parent.status)), `${base}/geometryCapture/source/parent`, 'unavailable-parent');
        }
        const layout = envelope(ext.layoutCapture, 'figma-layout-capture-v1', `${base}/layoutCapture`);
        if (layout) {
            require(record(layout.source) && layout.source.nodeId === id && layout.source.nodeType === node.type, `${base}/layoutCapture/source`, 'source-identity-mismatch');
            properties(layout.properties, ['captured', 'not-exposed', 'not-applicable'], `${base}/layoutCapture/properties`, id, "layoutCapture");
            const mode = record(layout.properties) ? layout.properties.layoutMode : null;
            if (record(mode) && mode.status === 'captured')
                require(['NONE', 'HORIZONTAL', 'VERTICAL'].includes(String(mode.value)), `${base}/layoutCapture/properties/layoutMode`, 'exported-layout-not-supported');
        }
        if (node.type === 'TEXT') {
            const font = envelope(ext.fontCapture, 'figma-font-capture-v1', `${base}/fontCapture`);
            if (font) {
                require(font.sourceNodeId === id, `${base}/fontCapture/sourceNodeId`, 'source-identity-mismatch');
                properties(font.properties, ['captured', 'mixed', 'not-exposed'], `${base}/fontCapture/properties`, id, "fontCapture");
                require(Array.isArray(font.rangeFontNames) && Array.isArray(font.weightDecisions), `${base}/fontCapture`, 'missing-font-evidence');
            }
            const text = envelope(ext.textCapture, 'figma-text-capture-v1', `${base}/textCapture`);
            if (text) {
                require(text.sourceNodeId === id, `${base}/textCapture/sourceNodeId`, 'source-identity-mismatch');
                properties(text.properties, ['captured', 'partial', 'mixed', 'not-exposed'], `${base}/textCapture/properties`, id, "textCapture");
                require(record(text.content) && typeof text.content.valuePath === 'string' && at(text.content.valuePath) !== undefined, `${base}/textCapture/content`, 'unresolved-text-reference');
                require(record(text.runs) && ['captured', 'partial', 'not-applicable'].includes(String(text.runs.status)) && Array.isArray(text.runs.entries), `${base}/textCapture/runs`, 'invalid-or-unavailable-runs');
            }
        }
        else
            for (const key of ['fontCapture', 'textCapture'])
                require(!own(ext, key), `${base}/${key}`, 'capture-on-non-text-node');
        if (id !== rootId)
            for (const key of ['resourceCapture', 'backgroundCapture', 'fontRequirementsCapture', 'fieldCapture'])
                require(!own(ext, key), `${base}/${key}`, 'root-only-capture-on-child');
    }
    const root = nodes[rootId] as RecordValue, ext = record(root.extensions) && record(root.extensions.figma) ? root.extensions.figma : {}, base = `/nodes/${pointer(rootId)}/extensions/figma`;
    const background = envelope(ext.backgroundCapture, 'figma-background-capture-v1', `${base}/backgroundCapture`);
    if (background) {
        require(record(background.source) && background.source.rootNodeId === rootId && typeof background.source.pageId === 'string' && background.source.pageId.length > 0, `${base}/backgroundCapture/source`, 'source-identity-mismatch');
        require(record(background.rootPaints) && background.rootPaints.capturePath === `${base}/appearanceCapture/fills`, `${base}/backgroundCapture/rootPaints`, 'invalid-root-paint-reference');
        const p = background.pageBackgrounds;
        if (require(record(p) && ['captured', 'partial', 'not-exposed'].includes(String(p.status)), `${base}/backgroundCapture/pageBackgrounds`, 'unavailable-page-context') && record(p) && (p.status === 'captured' || p.status === 'partial'))
            entries(p.entries, `${base}/backgroundCapture/pageBackgrounds/entries`);
    }
    const fields = envelope(ext.fieldCapture, 'figma-field-capture-v1', `${base}/fieldCapture`);
    if (fields) {
        require(fields.sourceRootId === rootId && Array.isArray(fields.declarations) && Array.isArray(fields.groups), `${base}/fieldCapture`, 'invalid-field-envelope');
        if (Array.isArray(fields.declarations))
            fields.declarations.forEach((d, i) => require(record(d) && typeof d.nodeId === 'string' && record(nodes[d.nodeId]) && d.sourceOrder === i && d.declarationId === `/nodes/${pointer(d.nodeId)}/name` && d.rawName === (nodes[d.nodeId] as RecordValue).name && record(d.tokens) && record(d.legacy) && ['emitted', 'suppressed', 'rejected', 'not-recognized'].includes(String(d.legacy.status)) && record(d.target) && record(d.default), `${base}/fieldCapture/declarations/${i}`, 'invalid-field-identity-or-order'));
    }
    const fonts = envelope(ext.fontRequirementsCapture, 'figma-font-requirements-capture-v1', `${base}/fontRequirementsCapture`);
    if (fonts) {
        require(record(fonts.availability) && fonts.availability.status === 'captured' && Array.isArray(fonts.availability.checkedFaces) && Array.isArray(fonts.requirements), `${base}/fontRequirementsCapture`, 'unavailable-font-requirements');
        if (Array.isArray(fonts.requirements))
            for (const r of fonts.requirements)
                require(record(r) && Array.isArray(value.fontRequirements) && value.fontRequirements.some(f => record(f) && f.id === r.requirementId) && Array.isArray(r.usagePaths) && r.usagePaths.every(p => at(p) !== undefined), `${base}/fontRequirementsCapture/requirements`, 'unresolved-font-reference');
    }
    const resources = envelope(ext.resourceCapture, 'figma-resource-capture-v2', `${base}/resourceCapture`), assets = record(value.assets) ? value.assets : {};
    if (resources) {
        require(record(resources.coverage) && resources.coverage.status === 'complete' && Array.isArray(resources.coverage.issues) && resources.coverage.issues.length === 0, `${base}/resourceCapture/coverage`, 'incomplete-resource-coverage');
        if (require(record(resources.resources), `${base}/resourceCapture/resources`, 'missing-resource-table'))
            for (const [id, r] of Object.entries(resources.resources as RecordValue))
                require(record(r) && ['image', 'svg'].includes(String(r.kind)) && typeof r.digest === 'string' && /^[a-f0-9]{64}$/.test(r.digest) && id === `asset:${r.kind}:${r.digest}` && Number.isSafeInteger(r.byteSize) && (r.byteSize as number) > 0 && Array.isArray(r.sourceIdentities) && r.sourceIdentities.every(s => record(s) && typeof s.nodeId === 'string' && record(nodes[s.nodeId])) && record(assets[id]) && (assets[id] as RecordValue).type === r.kind && (assets[id] as RecordValue).byteSize === r.byteSize, `${base}/resourceCapture/resources/${pointer(id)}`, 'invalid-resource-identity');
        require(Object.keys(assets).every(id => record(resources.resources) && own(resources.resources, id)), `${base}/resourceCapture/resources`, 'asset-missing-from-resource-table');
        for (const key of ['requests', 'imageUsages']) {
            if (!require(Array.isArray(resources[key]), `${base}/resourceCapture/${key}`, 'missing-resource-outcomes'))
                continue;
            for (const [i, u] of (resources[key] as unknown[]).entries()) {
                const p = `${base}/resourceCapture/${key}/${i}`;
                if (!require(record(u) && u.status === 'ready' && typeof u.nodeId === 'string' && record(nodes[u.nodeId]) && typeof u.resourceId === 'string' && record(assets[u.resourceId]) && record(resources.resources) && own(resources.resources, u.resourceId), p, 'unavailable-or-unresolved-resource-outcome'))
                    continue;
                const usage = u as RecordValue;
                if (key === 'requests')
                    require(at(usage.projectionPath) !== undefined, p, 'unresolved-resource-projection');
                else
                    require(['fills', 'strokes'].includes(String(usage.family)) && Number.isInteger(usage.sourceIndex) && (usage.sourceIndex as number) >= 0 && usage.paintCapturePath === `/nodes/${pointer(usage.nodeId as string)}/extensions/figma/appearanceCapture/${usage.family}/entries/${usage.sourceIndex}` && usage.usageId === usage.paintCapturePath && usage.boundsPath === `/nodes/${pointer(usage.nodeId as string)}/bounds/relative` && record(at(usage.paintCapturePath)) && at(usage.boundsPath) !== undefined, p, 'unresolved-paint-usage-reference');
            }
        }
    }
    return diagnostics;
}
/** Indexed member closure, before adaptation/storage; payload decode keeps its existing owner. */
export function validateRcResourceMembers(value: RecordValue, reader: import("./zipBundleReader").ZipBundleReader, registry: import("./assetRegistry").BundleAssetRegistry): TemplatePackageBundleDiagnostic[] {
    const nodes = record(value.nodes) ? value.nodes : {}, root = typeof value.rootNodeId === 'string' && record(nodes[value.rootNodeId]) ? nodes[value.rootNodeId] as RecordValue : null;
    const ext = root && record(root.extensions) && record(root.extensions.figma) ? root.extensions.figma : null;
    const capture = ext && record(ext.resourceCapture) ? ext.resourceCapture : null;
    if (!capture || !record(capture.resources) || !record(value.assets))
        return [];
    const resources = capture.resources, assets = value.assets, diagnostics: TemplatePackageBundleDiagnostic[] = [], paths = new Set<string>();
    const issue = (path: string, reason: string): void => { diagnostics.push({ code: 'SOURCE_PRODUCER_CONTRACT_INVALID', severity: 'error', category: 'source', message: 'The RC ZIP is missing a complete, unambiguous resource member. Re-export it with the matching plugin.', path, details: { validationStage: 'raw-source', reason } }); };
    if (!reader.bundle.index.required['assets.json'])
        issue('assets.json', 'missing-rc-resource-manifest');
    for (const [id, r] of Object.entries(resources)) {
        if (!record(r))
            continue;
        const resolved = registry.resolve(id, assets as import('./assetRegistry').TemplateAssetBridge), p = resolved.asset?.normalizedPath, file = p ? reader.bundle.index.files[p] : null;
        if (!p || !p.startsWith('assets/') || paths.has(p) || !file || file.directory || file.uncompressedSize !== r.byteSize)
            issue(p ?? `/assets/${pointer(id)}`, 'missing-or-mismatched-resource-member');
        if (p)
            paths.add(p);
    }
    if (reader.bundle.index.assets.length !== paths.size)
        issue('assets.json', 'rc-resource-member-count-mismatch');
    return diagnostics;
}
