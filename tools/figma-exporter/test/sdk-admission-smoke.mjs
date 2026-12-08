// Optional integration evidence using current repository SDK source. No plugin dependency.
// The input is a synthetic ZIP emitted by the actual compiled exporter and UI ZIP writer.
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {unzipSync} from 'fflate';
import {projectRoot, sha256} from '../scripts/build-lib.mjs';
import {loadManifest, verifyFixture} from '../../../scripts/fidelity/core.mjs';

assert(process.env.EXPORTER_SDK_FIXTURE_INPUT, 'Run the exporter tests with EXPORTER_SDK_FIXTURE_OUTPUT first.');
const repo = path.resolve(projectRoot, '../..');
const bytes = await readFile(process.env.EXPORTER_SDK_FIXTURE_INPUT);
const raw = JSON.parse(new TextDecoder().decode(unzipSync(bytes)['template.json']));
const {version} = JSON.parse(await readFile(path.join(projectRoot, 'package.json'), 'utf8'));
assert.equal(raw.source.pluginVersion, version);
const directory = await mkdtemp(path.join(tmpdir(), 'exporter-sdk-admission-'));
try {
  const sources = {
    'packages/template-core/src/sourceColorField.ts':'resolveSourceColorFill',
    'packages/template-core/src/sourceNumberField.ts':'parseSourceNumberDisplay',
    'packages/template-core/src/sourceDateField.ts':'parseSourceDateDisplay',
    'packages/template-browser/src/fonts/fontIdentity.ts': 'createCanonicalFontRequest',
    'packages/template-core/src/bundle/loadTemplatePackageBundleSource.ts': 'loadTemplatePackageBundleSource',
    'packages/template-core/src/bundle/zipBundleReader.ts': 'ZipBundleReader',
    'packages/template-core/src/bundle/assetManifestAdapter.ts': 'loadBundleAssetRegistry',
    'packages/template-core/src/assets/packageAssetResolution.ts': 'resolvePackageAssetReference',
    'packages/template-core/src/bundle/normalizeTemplatePackageBundle.ts': 'normalizeTemplatePackageBundleTemplate',
    'packages/template-core/src/scene/createCanonicalSceneGraph.ts': 'createCanonicalSceneGraph',
    'packages/template-core/src/validateTemplatePackage.ts': 'validateTemplatePackage',
    'packages/template-core/src/parseTemplatePackageV2.ts': 'parseTemplatePackageV2',
    'packages/template-browser/src/import/runTemplatePackageImportPipelineV2.ts': 'runTemplatePackageImportPipelineV2',
  };
  const entry = path.join(directory, 'entry.ts');
  await writeFile(entry, Object.entries(sources).map(([file, name]) => `export {${name}} from ${JSON.stringify(path.join(repo, file))};`).join('\n'));
  const bundled = await build({root: repo, configFile: false, logLevel: 'silent',
    resolve: {alias: {'@sleinity/template-core': path.join(repo, 'packages/template-core/src')}},
    ssr: {noExternal: true}, build: {ssr: entry, write: false, minify: false,
      rollupOptions: {output: {format: 'es', inlineDynamicImports: true}}}});
  const code = bundled.output.find(item => item.type === 'chunk' && item.isEntry).code;
  const module = path.join(directory, 'consumer.mjs'); await writeFile(module, code);
  const api = await import(pathToFileURL(module).href);
  const loaded = api.loadTemplatePackageBundleSource(new api.ZipBundleReader(bytes));
  const admitted=['0.6.2-rc.1','0.6.2-rc.2'].includes(version);
  assert.equal(loaded.valid, admitted); assert.equal(loaded.packageValue===null,!admitted);
  assert.deepEqual(loaded.rawTemplateJson, raw);
  if(!admitted)assert(loaded.diagnostics.some(d => d.code === 'SOURCE_EXPORTER_VERSION_UNSUPPORTED'));
  let persistentWrites = 0;
  const imported = await api.runTemplatePackageImportPipelineV2({format: 'zip',
    buffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    sourceId: 'exporter-admission-test', sourceName: 'synthetic-candidate.zip', fontRegistry: null,
    assetStorage: {put: async (hash,payload,mimeType) => {persistentWrites++;if(!admitted)throw Error('Rejected source must not write assets');return {storageKey:'sha256:'+hash,stableUrl:`data:${mimeType};base64,${Buffer.from(payload).toString('base64')}`};}}});
  assert.equal(imported.status, admitted?'ready':'blocked');assert.equal(imported.package===null,!admitted);
  assert.equal(imported.failure, null);if(admitted)assert(persistentWrites>0);else assert.equal(persistentWrites,0);
  imported.dispose(); imported.dispose();
  const manifest = loadManifest(); const fixtures = [];
  for (const id of ['exporter-061-now-hiring', 'exporter-061-cover', 'exporter-061-solid-opacity', 'exporter-061-linear-and-mixed-paints']) {
    const record = verifyFixture(manifest, manifest.fixtures.find(f => f.id === id));
    const source = api.loadTemplatePackageBundleSource(new api.ZipBundleReader(record.bytes));
    const canonical = source.packageValue ? api.parseTemplatePackageV2(source.packageValue) : null;
    assert(source.valid && canonical.validation.valid);
    fixtures.push({id, zipSha256: sha256(record.bytes), sourceValid: source.valid, canonicalValid: canonical.validation.valid,
      diagnosticCodes: [...new Set(source.diagnostics.map(d => d.code))]});
  }
  const directNormalization = [];
  assert(process.env.EXPORTER_CAPTURE_EXAMPLES_INPUT, 'Generate appearance examples with the exporter suite first.');
  const examples = JSON.parse(await readFile(process.env.EXPORTER_CAPTURE_EXAMPLES_INPUT, 'utf8'));
  for (const example of examples) {
    const normalized = api.normalizeTemplatePackageBundleTemplate(example.package);
    const pkg = normalized.normalizedTemplateJson;
    if(example.kind.startsWith('fields-')){
      const stripped=structuredClone(example.package);for(const n of Object.values(stripped.nodes))delete n.extensions.figma.fieldCapture;
      const before=api.normalizeTemplatePackageBundleTemplate(stripped).normalizedTemplateJson;
      assert.deepEqual(pkg.editableFields,before.editableFields);
      const v2Before=api.parseTemplatePackageV2(before),v2After=api.parseTemplatePackageV2(pkg);
      assert.deepEqual(v2After.package?.editableFields,v2Before.package?.editableFields);assert.deepEqual(v2After.validation?.diagnostics,v2Before.validation?.diagnostics);
      if(example.kind==='fields-all-supported'){
        assert.equal(pkg.editableFields.find(f=>f.type==='number').defaultValue,12.5);
        assert.equal(pkg.editableFields.find(f=>f.type==='color').property,'appearance.fills.0.color');
        assert.deepEqual(v2After.package.editableFields.find(f=>f.type==='boolean').binding.additionalNodeIds,['two']);
      }
      if(example.kind==='fields-mask-color-negative')assert.equal(api.resolveSourceColorFill(pkg,pkg.nodes.color).reason,'mask-source');
      if(example.kind==='fields-color-ambiguous')assert.deepEqual(api.resolveSourceColorFill(pkg,pkg.nodes.color).candidateSourceIndices,[0,1]);
    }
    const validation = api.validateTemplatePackage(pkg);
    const parsed = api.parseTemplatePackageV2(pkg);
    const expectedSupported = example.expectedV1 ?? ['empty', 'supported-appearance', 'resource-unknown-size', 'ordered-image-usages-supported','geometry-supported','layout-supported','background-supported','font-supported','font-custom-weight-supported','text-supported','replayed-e3a-baseline'].includes(example.kind);
    const expectedV2=example.expectedV2??expectedSupported;
    if(['replayed-e3a-edited','replayed-e3a-resized'].includes(example.kind))assert.deepEqual(validation.diagnostics.map(d=>({code:d.code,path:d.path})),[{code:'layout.value-outside-constraints',path:'/nodes/1315:32/sizing/vertical'}]);
    assert.equal(validation.valid, expectedSupported, JSON.stringify({kind: example.kind, diagnostics: validation.diagnostics}));
    assert.equal(Boolean(parsed.validation?.valid), expectedV2,JSON.stringify({kind:example.kind,diagnostics:parsed.diagnostics,validation:parsed.validation}));
    for (const id of Object.keys(example.package.nodes)) assert.deepEqual(pkg.nodes[id].extensions.figma.appearanceCapture, example.package.nodes[id].extensions.figma.appearanceCapture);
    for(const id of Object.keys(example.package.nodes))assert.deepEqual(pkg.nodes[id].extensions.figma.geometryCapture,example.package.nodes[id].extensions.figma.geometryCapture);
    for(const id of Object.keys(example.package.nodes))assert.deepEqual(pkg.nodes[id].extensions.figma.layoutCapture,example.package.nodes[id].extensions.figma.layoutCapture);
    for(const id of Object.keys(example.package.nodes))assert.deepEqual(pkg.nodes[id].extensions.figma.backgroundCapture,example.package.nodes[id].extensions.figma.backgroundCapture);
    for(const id of Object.keys(example.package.nodes))for(const key of ['fontCapture','fontRequirementsCapture','textCapture','fieldCapture'])assert.deepEqual(pkg.nodes[id].extensions.figma[key],example.package.nodes[id].extensions.figma[key]);
    if(example.kind==='font-custom-weight-supported'){assert.equal(pkg.fontRequirements[0].weight,350);const request=api.createCanonicalFontRequest(pkg.fontRequirements[0]);assert.equal(request.weight,350);assert.equal(request.rawSourceStyleLabel,'Book');assert.equal(request.rawFamily,'Example');}
    const resourceCapture=example.package.nodes[example.package.rootNodeId].extensions.figma.resourceCapture;
    if(resourceCapture.schemaVersion==='figma-resource-capture-v2')for(const usage of resourceCapture.imageUsages){
      assert.equal(api.resolvePackageAssetReference(pkg,usage.resourceId)?.canonicalId,usage.resourceId);
      const at=pointer=>pointer.slice(1).split('/').reduce((v,k)=>v[k.replace(/~1/g,'/').replace(/~0/g,'~')],pkg);
      assert.equal(at(usage.paintCapturePath).value.imageHash,usage.sourceHash);assert.deepEqual(at(usage.boundsPath),pkg.nodes[usage.nodeId].bounds.relative);
    }
    assert.deepEqual(pkg.nodes[pkg.rootNodeId].extensions.figma.resourceCapture,resourceCapture);
    for(const node of Object.values(pkg.nodes))for(const key of ['image','vector'])if(node[key]?.assetId)assert.equal(api.resolvePackageAssetReference(pkg,node[key].assetId)?.canonicalId,node[key].assetId);
    let sceneUnmapped = 0;
    if (expectedSupported && expectedV2) {
      const result = api.createCanonicalSceneGraph(pkg);
      const root=result.graph.nodes[pkg.rootNodeId];
      if(pkg.nodes[pkg.rootNodeId].extensions.figma.backgroundCapture){assert.deepEqual(root.provenance.rawFigmaExtension.backgroundCapture,pkg.nodes[pkg.rootNodeId].extensions.figma.backgroundCapture);assert(root.provenance.unmappedRawFigmaKeys.includes('backgroundCapture'));assert(!root.provenance.mappedRawFigmaKeys.includes('backgroundCapture'));assert(result.unmappedProperties.some(p=>p.nodeId===pkg.rootNodeId&&p.key==='backgroundCapture'));}
      assert.deepEqual(root.provenance.rawFigmaExtension.resourceCapture,resourceCapture);
      assert(root.provenance.unmappedRawFigmaKeys.includes('resourceCapture'));
      assert(!root.provenance.mappedRawFigmaKeys.includes('resourceCapture'));
      for (const id of Object.keys(pkg.nodes)) {
        for(const key of ['fontCapture','fontRequirementsCapture','textCapture','fieldCapture'])if(pkg.nodes[id].extensions.figma[key]){assert.deepEqual(result.graph.nodes[id].provenance.rawFigmaExtension[key],pkg.nodes[id].extensions.figma[key]);assert(result.graph.nodes[id].provenance.unmappedRawFigmaKeys.includes(key));assert(!result.graph.nodes[id].provenance.mappedRawFigmaKeys.includes(key));}
        if(pkg.nodes[id].extensions.figma.layoutCapture){assert.deepEqual(result.graph.nodes[id].provenance.rawFigmaExtension.layoutCapture,pkg.nodes[id].extensions.figma.layoutCapture);assert(result.graph.nodes[id].provenance.unmappedRawFigmaKeys.includes('layoutCapture'));assert(!result.graph.nodes[id].provenance.mappedRawFigmaKeys.includes('layoutCapture'));assert(result.unmappedProperties.some(p=>p.nodeId===id&&p.key==='layoutCapture'));}
        if(pkg.nodes[id].extensions.figma.geometryCapture){assert.deepEqual(result.graph.nodes[id].provenance.rawFigmaExtension.geometryCapture,pkg.nodes[id].extensions.figma.geometryCapture);assert(result.graph.nodes[id].provenance.unmappedRawFigmaKeys.includes('geometryCapture'));assert(!result.graph.nodes[id].provenance.mappedRawFigmaKeys.includes('geometryCapture'));}
        assert.deepEqual(result.graph.nodes[id].provenance.rawFigmaExtension.appearanceCapture, pkg.nodes[id].extensions.figma.appearanceCapture);
        assert(result.graph.nodes[id].provenance.unmappedRawFigmaKeys.includes('appearanceCapture'));
        assert(!result.graph.nodes[id].provenance.mappedRawFigmaKeys.includes('appearanceCapture'));
        assert(result.unmappedProperties.some(p => p.nodeId === id && p.key === 'appearanceCapture'));
        sceneUnmapped++;
      }
    } else {
      const legacy = structuredClone(example.package);
      for (const node of Object.values(legacy.nodes)) {delete node.extensions.figma.appearanceCapture;delete node.extensions.figma.geometryCapture;delete node.extensions.figma.layoutCapture;delete node.extensions.figma.backgroundCapture;delete node.extensions.figma.fontCapture;delete node.extensions.figma.fontRequirementsCapture;delete node.extensions.figma.textCapture;delete node.extensions.figma.fieldCapture;}
      const oldValidation = api.validateTemplatePackage(api.normalizeTemplatePackageBundleTemplate(legacy).normalizedTemplateJson);
      assert.deepEqual(validation.diagnostics, oldValidation.diagnostics);
    }
    directNormalization.push({kind: example.kind, producerVersion: pkg.source.pluginVersion, capturePreserved: true, resourceCapturePreserved: true, geometryCapturePreserved: true, layoutCapturePreserved:true, backgroundCapturePreserved:true, fontCapturePreserved:true, fontRequirementsCapturePreserved:true, textCapturePreserved:true,fieldCapturePreserved:true,
      strictCanonicalValid: validation.valid, v2CanonicalValid: Boolean(parsed.validation?.valid), v2DiagnosticCodes: [...new Set(parsed.diagnostics.map(d => d.code))], sceneUnmappedRecords: sceneUnmapped,
      diagnosticCodes: [...new Set(validation.diagnostics.map(d => d.code))],...(example.kind.startsWith('fields-')?{sourceFields:example.package.editableFields,normalizedV1Fields:pkg.editableFields,canonicalV2Fields:parsed.package?.editableFields??[]}:{}),});
  }
  const registry=api.loadBundleAssetRegistry(new api.ZipBundleReader(bytes));
  assert(!registry.diagnostics.some(d=>d.severity==='error'),JSON.stringify(registry.diagnostics));
  for(const asset of Object.values(raw.assets)){const resolved=registry.registry.resolve(asset.id,raw.assets);assert.equal(resolved.asset.normalizedPath,asset.path);}
  for(const node of Object.values(raw.nodes))for(const key of ['image','vector'])if(node[key]?.assetId){
    const resolved=registry.registry.resolve(node[key].assetId,raw.assets);assert(resolved.asset,node[key].assetId);
    assert.equal(resolved.asset.normalizedPath,raw.assets[node[key].assetId].path);
  }
  const sourceParserContracts={
    number:[['$12.50',12.5],['+.25%',.25],['1,234.56',null],['none',null]].map(([display,value])=>{const parsed=api.parseSourceNumberDisplay(display);assert.equal(parsed?.value??null,value);return {display,parsed}}),
    date:[['2026-11-23','2026-11-23'],['Due 23/11/2026','2026-11-23'],['03/04/2026',null],['23/11','2026-11-23']].map(([display,value])=>{const parsed=api.parseSourceDateDisplay(display,{exportedAt:'2026-10-22T12:00:00.000Z'});assert.equal(parsed?.value??null,value);return {display,parsed}}),
  };
  const report = {sourceParserContracts,resourceRegistryReferenceClosure:true,date: new Date().toISOString(), producerVersion: version, syntheticZipSha256: sha256(bytes), consumerBundleSha256: sha256(code),
    consumerSourceHashes: Object.fromEntries(await Promise.all(Object.keys(sources).map(async file => [file, sha256(await readFile(path.join(repo, file)))]))),
    candidateAdmission: {status: imported.status, code: admitted?null:'SOURCE_EXPORTER_VERSION_UNSUPPORTED', persistentWrites}, fixtures, directNormalization,
    limitations: 'Candidate ZIP uses mock Figma inputs. Direct normalization, strict validation, observational scene preservation, candidate admission and historical checks only; no source fidelity, decoded-media, live Figma or visual certification.'};
  if (process.env.EXPORTER_SDK_EVIDENCE_OUTPUT) await writeFile(process.env.EXPORTER_SDK_EVIDENCE_OUTPUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {await rm(directory, {recursive: true, force: true});}
