// Test-only inspection of an explicitly retained user fixture. No renderer or Figma writes.
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {unzipSync} from 'fflate';
import {projectRoot, sha256} from './build-lib.mjs';

assert(process.argv[2], 'Pass the retained fixture directory containing source.zip and figma-source.json.');
const directory = path.resolve(process.argv[2]);
const bytes = await readFile(path.join(directory, 'source.zip'));
const archive = unzipSync(bytes);
const pkg = JSON.parse(new TextDecoder().decode(archive['template.json']));
const source = JSON.parse(await readFile(path.join(directory, 'figma-source.json'), 'utf8'));
const current = source.toolResult;
assert(current.found && current.rootNodeId === pkg.rootNodeId);
assert.equal(pkg.source.pluginVersion, '0.6.2-dev.3');
const identity = JSON.parse(await readFile(path.join(projectRoot, 'dist-next/build-identity.json'), 'utf8'));
const producerCode = await readFile(path.join(projectRoot, 'dist-next/code.js'), 'utf8');
assert.equal(sha256(producerCode), identity.files['code.js'].sha256);
assert.equal(sha256(await readFile(path.join(projectRoot, 'src/code.ts'))), identity.sources['src/code.ts']);
const startup = producerCode.indexOf('const html = __html__;'); assert(startup > 0);
const context = vm.createContext({figma: {mixed: Symbol('mixed')}, TextEncoder, TextDecoder});
vm.runInContext(producerCode.slice(0, startup), context, {timeout: 3000});
const plain = value => JSON.parse(JSON.stringify(value));
const pointer = (root, value) => value.split('/').slice(1).reduce((v, k) => v?.[k.replace(/~1/g, '/').replace(/~0/g, '~')], root);
const sourceNodes = new Map(current.nodes.map(n => [n.id, n]));
assert.deepEqual([...sourceNodes.keys()].sort(), Object.keys(pkg.nodes).sort());
const families = []; const nodeReports = [];
for (const node of Object.values(pkg.nodes)) {
  const capture = node.extensions?.figma?.appearanceCapture;
  context.captureValue = capture; context.nodeId = node.id;
  vm.runInContext('validateAppearanceCapture(captureValue, nodeId)', context, {timeout: 3000});
  const live = sourceNodes.get(node.id); assert.equal(live.type, node.type); assert.equal(live.name, node.name);
  assert.equal(live.width, node.bounds.relative.width); assert.equal(live.height, node.bounds.relative.height);
  assert.equal(live.x, node.bounds.relative.x); assert.equal(live.y, node.bounds.relative.y);
  if (live.children) assert.deepEqual(live.children, node.children);
  const rawNode = {id: node.id, name: node.name};
  for (const family of ['fills', 'strokes', 'effects']) {
    const actual = live[family];
    if (actual.status === 'read') rawNode[family] = actual.value;
    else if (actual.status === 'mixed') rawNode[family] = context.figma.mixed;
    else assert.equal(actual.status, 'not-exposed', 'Unreadable live metadata cannot certify source preservation.');
    assert.equal(capture[family].status, actual.status === 'read' ? 'captured' : actual.status);
    if (actual.status === 'read') assert.deepEqual(capture[family].entries.map(e => e.value), actual.value);
    families.push({nodeId: node.id, family, status: capture[family].status, entries: capture[family].entries?.length ?? null, exactLiveValueMatch: true});
  }
  context.rawProbeNode = rawNode;
  const replay = plain(vm.runInContext(`(() => {const diagnostics=[]; const capture=captureAppearance(rawProbeNode,diagnostics); const projected={};
    for (const family of ['fills','strokes','effects']) projected[family]=projectAppearanceFamily(rawProbeNode,capture,family,diagnostics);
    validateAppearanceCapture(capture,rawProbeNode.id); return {capture,projected};})()`, context, {timeout: 3000}));
  assert.deepEqual(capture, replay.capture, 'Current producer recapture/projection evidence differs from this ZIP.');
  for (const family of ['fills', 'strokes', 'effects']) assert.deepEqual(node.appearance[family], replay.projected[family]);
  const gradientFill = capture.fills.entries?.some(e => e.value.type.startsWith('GRADIENT_')) ?? false;
  assert.equal(Object.hasOwn(node.extensions.figma, 'rawFills'), gradientFill);
  nodeReports.push({id: node.id, name: node.name, type: node.type, bounds: node.bounds, producerValidator: 'passed',
    liveSourceMatch: 'exact', producerReplay: 'exact', capture});
}
for (const diagnostic of pkg.diagnostics.filter(d => d.code.endsWith('_PRESERVED'))) {
  assert.equal(diagnostic.details.captureStatus, 'captured');
  assert(pointer(pkg, diagnostic.details.capturePath));
}
for (const node of Object.values(pkg.nodes).filter(n => n.image)) assert(pkg.assets[node.image.assetId]);
for (const asset of Object.values(pkg.assets)) {assert(archive[asset.path]); assert.equal(asset.byteSize, archive[asset.path].length);}
const assetManifest = JSON.parse(new TextDecoder().decode(archive['assets.json']));
for (const asset of assetManifest.assets) {assert(archive[asset.path]); assert.equal(asset.byteSize, archive[asset.path].length);}
const repo = path.resolve(projectRoot, '../..');
const temporary = await mkdtemp(path.join(tmpdir(), 'exporter-live-sdk-'));
let sdk;
try {
  const sources = {
    'packages/template-core/src/bundle/loadTemplatePackageBundleSource.ts': 'loadTemplatePackageBundleSource',
    'packages/template-core/src/bundle/zipBundleReader.ts': 'ZipBundleReader',
    'packages/template-core/src/bundle/normalizeTemplatePackageBundle.ts': 'normalizeTemplatePackageBundleTemplate',
    'packages/template-core/src/validateTemplatePackage.ts': 'validateTemplatePackage',
    'packages/template-core/src/parseTemplatePackageV2.ts': 'parseTemplatePackageV2',
    'packages/template-browser/src/import/runTemplatePackageImportPipelineV2.ts': 'runTemplatePackageImportPipelineV2',
  };
  const entry = path.join(temporary, 'entry.ts');
  await writeFile(entry, Object.entries(sources).map(([file, name]) => `export {${name}} from ${JSON.stringify(path.join(repo, file))};`).join('\n'));
  const result = await build({root: repo, configFile: false, logLevel: 'silent', resolve: {alias: {'@sleinity/template-core': path.join(repo, 'packages/template-core/src')}},
    ssr: {noExternal: true}, build: {ssr: entry, write: false, minify: false, rollupOptions: {output: {format: 'es', inlineDynamicImports: true}}}});
  const code = result.output.find(c => c.type === 'chunk' && c.isEntry).code;
  const module = path.join(temporary, 'consumer.mjs'); await writeFile(module, code);
  const api = await import(pathToFileURL(module).href);
  const loaded = api.loadTemplatePackageBundleSource(new api.ZipBundleReader(bytes));
  assert.equal(loaded.valid, false); assert.equal(loaded.packageValue, null);
  assert(loaded.diagnostics.some(d => d.code === 'SOURCE_EXPORTER_VERSION_UNSUPPORTED'));
  let writes = 0;
  const imported = await api.runTemplatePackageImportPipelineV2({format: 'zip', buffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    sourceId: 'e2a-user-baseline', sourceName: path.basename(directory), fontRegistry: null,
    assetStorage: {put: async () => {writes++; throw Error('Version-rejected import may not persist resources');}}});
  assert.equal(imported.status, 'blocked'); assert.equal(writes, 0); imported.dispose();
  const normalized = api.normalizeTemplatePackageBundleTemplate(pkg);
  for (const [id, node] of Object.entries(pkg.nodes)) assert.deepEqual(normalized.normalizedTemplateJson.nodes[id].extensions.figma.appearanceCapture, node.extensions.figma.appearanceCapture);
  const canonical = api.validateTemplatePackage(normalized.normalizedTemplateJson);
  const v2 = api.parseTemplatePackageV2(normalized.normalizedTemplateJson);
  const legacy = structuredClone(pkg); for (const node of Object.values(legacy.nodes)) delete node.extensions.figma.appearanceCapture;
  assert.deepEqual(canonical.diagnostics, api.validateTemplatePackage(api.normalizeTemplatePackageBundleTemplate(legacy).normalizedTemplateJson).diagnostics);
  sdk = {bundleSha256: sha256(code), consumerSourceHashes: Object.fromEntries(await Promise.all(Object.keys(sources).map(async f => [f, sha256(await readFile(path.join(repo, f)))]))),
    publicAdmission: {status: imported.status, diagnostics: loaded.diagnostics, persistentAssetWrites: writes}, directNormalization: {capturePreservedNodes: Object.keys(pkg.nodes).length, diagnostics: normalized.diagnostics},
    canonicalV1: {valid: canonical.valid, diagnostics: canonical.diagnostics}, canonicalV2: {valid: Boolean(v2.validation?.valid), diagnostics: v2.diagnostics},
    validationIdenticalWithoutAppearanceExtension: true, sceneGraph: 'not created from an invalid canonical package'};
} finally {await rm(temporary, {recursive: true, force: true});}
const report = {inspectedAt: new Date().toISOString(), stage: 'baseline', archive: {sha256: sha256(bytes), bytes: bytes.length}, source: {url: source.sourceUrl, fileKey: current.fileKey,
  pageId: current.pageId, rootNodeId: pkg.rootNodeId, exportedAt: pkg.source.exportedAt, inspectedAt: source.retrievedAt}, producerVersion: pkg.source.pluginVersion,
  localInspector: {scriptSha256: sha256(await readFile(new URL(import.meta.url))), producerCodeSha256: sha256(producerCode), producerIdentity: identity},
  checks: {nodes: nodeReports.length, appearanceFamilies: families.length, exactLiveArrayFamilies: families.filter(f => f.status === 'captured').length,
    exactMixedFamilies: families.filter(f => f.status === 'mixed').length, capturedEntries: families.reduce((n, f) => n + (f.entries ?? 0), 0),
    producerValidation: 'passed', producerReplay: 'exact for appearance projection and capture evidence', effectsPresent: nodeReports.some(n => n.capture.effects.entries?.length),
    exporterErrors: pkg.diagnostics.filter(d => d.severity === 'error').length, referencedResourcesPresent: true, resourceManifestConsistent: true},
  families, nodes: nodeReports, exporterDiagnostics: pkg.diagnostics, sdk,
  limits: ['One user-submitted baseline plus subsequent current Figma API read; no atomic export-time source snapshot proof.', 'No effect entries in this fixture: effects remain pending.',
    'Edited and resized exports not yet supplied.', 'Embedded preview visually inspected separately; no renderer pixel comparison or approved-reference promotion.',
    'No browser/controller failure or performance test rerun in this fixture-only inspection.', 'Per-paint image resource usage and general rendering remain later milestones.']};
await writeFile(path.join(directory, 'inspection.json'), JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sha256: report.archive.sha256, source: report.source, checks: report.checks, sdk: {admission: sdk.publicAdmission.status,
  capturePreservedNodes: sdk.directNormalization.capturePreservedNodes, canonicalV1Valid: sdk.canonicalV1.valid, canonicalDiagnosticCodes: [...new Set(sdk.canonicalV1.diagnostics.map(d => d.code))]}}, null, 2));
