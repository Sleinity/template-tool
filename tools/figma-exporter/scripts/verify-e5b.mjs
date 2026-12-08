// Local acceptance ledger. Source/release qualification remains NO-GO. No promotion.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildPlugin,projectRoot,sha256,verifyBaseline} from './build-lib.mjs';
const repo=path.resolve(projectRoot,'../..'),evidence=path.join(projectRoot,'docs/evidence/e5b');
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const identity=async file=>{const b=await readFile(file);return {bytes:b.length,sha256:sha256(b)}};
const before=await json(path.join(evidence,'before.json'));
const pluginChanges=new Set(['AGENTS.md','README.md','src/code.ts','package.json','test/baseline.test.mjs','test/e2b.test.mjs','test/e5a-producer.test.mjs','test/e5a-sdk.test.mjs','test/sdk-admission-smoke.mjs','docs/export-jobs-contract.md','dist-next/code.js','dist-next/build-identity.json']);
let preserved=0;
for(const [file,expected]of Object.entries(before.files)){
 const target={bytes:expected.bytes,sha256:expected.sha256},frozen=path.join(expected.storage==='snapshot'?path.join(evidence,'before'):projectRoot,file);
 assert.deepEqual(await identity(frozen),target,'frozen '+file);
 if(!pluginChanges.has(file)){assert.deepEqual(await identity(path.join(projectRoot,file)),target,'preserved '+file);preserved++;}
}
assert.equal(Object.keys(before.files).length,75941);assert.equal(before.copiedFiles,923);assert.equal(before.referencedFiles,75018);
const sdkChanges=[
 'packages/template-core/src/figmaProducerPolicy.ts',
 'packages/template-core/src/bundle/rcProducerContract.ts',
 'packages/template-core/src/bundle/loadTemplatePackageBundleSource.ts',
 'packages/template-core/src/bundle/sourceContract.ts',
 'packages/template-core/src/bundle/normalizeTemplatePackageBundle.ts',
 'packages/template-core/src/resolved/createResolvedRenderTree.ts',
 'packages/template-core/src/scene/createCanonicalSceneGraph.ts',
 'packages/template-browser/src/enrichment/captureTemplatePackagePreview.ts',
 'packages/template-browser/src/export/pngExport.ts',
 'packages/template-react/src/render/TemplatePackageRenderer.tsx',
];
const sdkNew=['packages/template-core/src/bundle/figmaGeometryNormalization.ts','packages/template-browser/src/export/pngGeometry.ts'];
for(const [file,expected]of Object.entries(before.sdkFiles)){
 assert.deepEqual(await identity(path.join(evidence,'sdk-before',file)),expected,'SDK baseline '+file);
 if(!sdkChanges.includes(file))assert.deepEqual(await identity(path.join(repo,file)),expected,'SDK unchanged '+file);
}
assert.equal(Object.keys(before.sdkFiles).length,254);
const docsChanges=['STATUS.md','HANDOFF.md','CAPABILITIES.md','FIXTURES.md','PROPERTY_AUTHORITY.md','RUNTIME_ROUTING.md','SCENE_MIGRATION.md','SOURCE_TO_SCENE_MAPPING.md','decisions/README.md'].map(f=>'docs/renderer-fidelity/'+f);
const inheritedSdkChanges=['packages/template-core/src/primitives/resolvePrimitiveAppearance.ts','packages/template-core/src/compositing/resolveSourceCompositing.ts'];
const rootChanges=new Set([...sdkChanges,...docsChanges,...inheritedSdkChanges].filter(f=>Object.hasOwn(before.trackedFiles,f)));
for(const [file,expected]of Object.entries(before.trackedFiles))if(!rootChanges.has(file))assert.deepEqual(await identity(path.join(repo,file)),expected,'tracked preserved '+file);
assert.equal(Object.keys(before.trackedFiles).length,5194);
// Removing only E5b's additive guidance must restore the original user-edited documents.
for(const f of docsChanges){let s=await readFile(path.join(repo,f),'utf8');if(f.endsWith('decisions/README.md'))s=s.split('\n').filter(line=>!line.startsWith('| [0100]')).join('\n');else{const lines=s.split('\n'),added=['STATUS.md','HANDOFF.md','CAPABILITIES.md','FIXTURES.md'].some(n=>f.endsWith('/'+n))?6:4;s=[lines[0],...lines.slice(1+added)].join('\n');}assert.equal(sha256(s),before.trackedFiles[f].sha256,'prior guidance preserved '+f);}
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),before.head);
const trackedDiff=execFileSync('git',['diff','--name-only','HEAD'],{cwd:repo,encoding:'utf8'}).trim().split('\n').filter(Boolean).sort();assert.deepEqual(trackedDiff,[...rootChanges].sort());execFileSync('git',['diff','--check'],{cwd:repo});
const current=await json(path.join(projectRoot,'package.json')),old=await json(path.join(evidence,'before/package.json'));assert.equal(current.version,'0.6.2-rc.2');assert.equal(old.version,'0.6.2-rc.1');assert.deepEqual({...current,version:old.version},old);
assert.equal((await readFile(path.join(projectRoot,'src/code.ts'),'utf8')).replaceAll(current.version,old.version),await readFile(path.join(evidence,'before/src/code.ts'),'utf8'),'producer source version only');
for(const file of ['manifest.json','src/ui.html','pnpm-lock.yaml','tsconfig.json','scripts/build-lib.mjs'])assert.equal((await identity(path.join(projectRoot,file))).sha256,before.files[file].sha256,file);
const baseline=await verifyBaseline();assert.equal((await identity('/Users/niels/Downloads/Template-package-exporter-source.zip')).sha256,baseline.archiveSha256);
const stable=await json(path.join(projectRoot,'docs/stable-061-build.json'));for(const [file,expected]of Object.entries(stable.artifacts))assert.deepEqual(await identity(path.join(projectRoot,'dist',file)),expected,'stable '+file);
const audit=await json(path.join(repo,'docs/architecture/evidence/exporter-source-audit-20261022/integrity.json'));
for(const [file,expected]of Object.entries(audit.protectedFiles))assert.equal((await identity(path.join(repo,file))).sha256,expected.sha256,'protected '+file);
for(const [file,expected]of Object.entries(audit.auditFiles))assert.equal((await identity(path.join(repo,file))).sha256,expected,'audit '+file);
const filesAt=async dir=>Object.fromEntries(await Promise.all((await readdir(dir)).sort().map(async f=>[f,await identity(path.join(dir,f))])));
const candidate=await filesAt(path.join(projectRoot,'dist-next')),build=await buildPlugin();assert.deepEqual(await filesAt(path.join(projectRoot,'dist-next')),candidate);assert.deepEqual(await buildPlugin(),build);assert.deepEqual(await filesAt(path.join(projectRoot,'dist-next')),candidate);assert.equal(build.producerVersion,current.version);
const log=async f=>readFile(path.join(evidence,f+'.log'),'utf8');
assert.match(await log('tests'),/tests 586\b/);assert.match(await log('tests'),/pass 586\b/);assert.match(await log('tests'),/fail 0\b/);assert.match(await log('focused'),/pass 48\b/);assert.match(await log('focused'),/fail 0\b/);assert.match(await log('regressions-before'),/fail 3\b/);
const sdkChecks=await json(path.join(evidence,'sdk-checks.json'));assert.equal(sdkChecks.length,10);assert(sdkChecks.every(r=>r.exitCode===0));assert.equal((await log('typecheck')).trim(),'');
const browser=await json(path.join(evidence,'browser.json'));assert.equal(browser.producerVersion,current.version);assert.equal(browser.checks.length,16);assert.deepEqual(browser.pageErrors,[]);
const sdkBrowser=await json(path.join(evidence,'sdk-browser.json'));assert.equal(sdkBrowser.producerVersion,current.version);assert.equal(sdkBrowser.checks.length,10);assert.deepEqual(sdkBrowser.pageErrors,[]);assert.deepEqual(sdkBrowser.httpRequests,[]);assert.equal(sdkBrowser.persistentWrites,0);assert.equal(sdkBrowser.downloads,10);assert.equal(sdkBrowser.captures[0].width,201);assert.equal(sdkBrowser.captures[0].height,101);
const sdk=await json(path.join(evidence,'sdk.json'));assert.equal(sdk.producerVersion,current.version);assert.equal(sdk.candidateAdmission.status,'ready');assert.equal(sdk.directNormalization.length,22);assert.equal(sdk.directNormalization.filter(r=>r.strictCanonicalValid).length,14);assert.equal(sdk.directNormalization.filter(r=>r.v2CanonicalValid).length,12);
for(const kind of ['replayed-e3a-edited','replayed-e3a-resized']){const r=sdk.directNormalization.find(r=>r.kind===kind);assert(!r.strictCanonicalValid&&!r.v2CanonicalValid);assert.deepEqual(r.diagnosticCodes,['layout.value-outside-constraints']);}
for(const [file,expected]of Object.entries(sdk.consumerSourceHashes))assert.equal((await identity(path.join(repo,file))).sha256,expected,file);
const consumer=await json(path.join(evidence,'sdk-build-identity.json'));assert.equal(consumer.published,false);assert.equal(consumer.certification,'NO-GO');assert.equal(Object.keys(consumer.sourceFiles).length,256);
for(const [file,expected]of Object.entries(consumer.sourceFiles))assert.deepEqual(await identity(path.join(repo,file)),expected,'consumer source '+file);
for(const name of ['core','browser','react']){for(const [f,id]of Object.entries(consumer.dist[name]))assert.deepEqual(await identity(path.join(repo,'packages/template-'+name+'/dist',f)),id,'dist '+f);for(const [f,id]of Object.entries(consumer.preBuildDistBackup[name]))assert.deepEqual(await identity(path.join(evidence,'sdk-dist-before',name,f)),id,'backup '+f);}
const compatibility=await json(path.join(evidence,'compatibility.json'));assert.equal(compatibility.producerBefore,old.version);assert.equal(compatibility.producerAfter,current.version);assert.equal(compatibility.rows.length,2);assert(compatibility.rows.every(r=>r.completePackageEqualExceptVersion&&r.exactResourcesPreviewAndManifestEqual&&r.sourceTraversals===2));
const perf=await json(path.join(evidence,'sdk-performance.json'));assert.equal(perf.rows.length,7);assert(perf.acceptance.preliminaryPass);assert(perf.rows.every(r=>r.importRatio<=1.1));
const scaling=await json(path.join(evidence,'scaling.json'));assert.equal(scaling.rows.length,2);assert(scaling.rows.every(r=>r.sourceTraversals===2&&r.fontCalls===1&&r.previewCalls===1&&r.resourceCalls===0));
const producer=await json(path.join(evidence,'producer-performance.json'));assert.equal(producer.rows.length,9);assert(producer.acceptance.results.every(r=>r.passed));assert.equal(producer.producerCodeHashes.rc1,before.files['dist-next/code.js'].sha256);assert.equal(producer.producerCodeHashes.rc,build.files['code.js'].sha256);
for(const r of producer.rows){assert.equal(r.sourceTraversals,2);assert.equal(r.documentScans,0);assert.equal(r.bindingLookups,0);assert.equal(r.medians.rc.compactBytes,r.medians.rc1.compactBytes);assert.equal(r.medians.rc.zipBytes,r.medians.rc1.zipBytes);for(const k of ['bytes','svg','size','font','preview','segmentCalls','nameGetterReads'])assert.equal(r.hostCalls.rc[k],r.hostCalls.rc1[k]);assert.equal(r.hostCalls.rc.pageReads,2);assert(r.hostCalls.rc.maxReadsPerCapturedProperty<=2);}
assert.match(await log('repository-portable'),/Template Package test suite passed/);assert.match(await log('repository-realistic-zip'),/Missing fixture exporter-061-carrousel/);
const gates=await json(path.join(evidence,'guarded-gates.json'));assert.equal(gates.length,13);assert(gates.filter(r=>r.label.startsWith('after-')||r.label==='sdk-gate').every(r=>r.exitCode===1));
const regressions=await json(path.join(evidence,'guarded-browser-gates.json'));assert.equal(regressions.length,7);
for(const label of ['fonts','core-routing','text-trim','layout-scenarios','primitive-browser'])assert.equal(regressions.find(r=>r.label===label).exitCode,0,'browser regression '+label);
assert.equal(regressions.find(r=>r.label==='mask-browser').exitCode,1);assert.match(await log('mask-browser-regression'),/TimeoutError/);
assert.equal(regressions.find(r=>r.label==='media').exitCode,1);assert.match(await log('media-regression'),/strict mode violation/);
const live=await json(path.join(projectRoot,'docs/evidence/e5a-live/receipt-20261124.json'));assert.equal(live.inputs.length,3);for(const r of live.inputs){assert.equal((await identity(r.archivePath)).sha256,r.archiveSha256??r.sha256,'real RC.1 '+r.sourceId);assert.equal((await identity(r.originalPath)).sha256,r.sha256,'original input '+r.sourceId);}
const currentInputHashes={};for(const f of [...sdkChanges,...sdkNew,...docsChanges,'docs/renderer-fidelity/decisions/0100-rc2-axis-aligned-geometry-and-png-viewport.md'])currentInputHashes[f]=await identity(path.join(repo,f));
for(const f of [...pluginChanges].filter(f=>!f.startsWith('dist-next/')).concat(['scripts/verify-e5b.mjs','scripts/e5b-build-evidence.mjs','test/e5b-sdk.mjs','test/e5b.test.mjs','test/e5b-browser.mjs','test/e5b-performance.mjs','test/e5b-producer-performance.mjs','test/e5b-scaling.mjs','docs/e5b-contract.md','docs/e5b-handoff.md']))currentInputHashes['tools/figma-exporter/'+f]=await identity(path.join(projectRoot,f));
const evidenceHashes={};async function collect(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){if(!prefix&&['before','sdk-before','sdk-dist-before','verification.json','verification.log'].includes(e.name))continue;const f=prefix+e.name;if(e.isDirectory())await collect(path.join(dir,e.name),f+'/');else evidenceHashes[f]=await identity(path.join(dir,e.name));}}await collect(evidence);
const report={schemaVersion:'exporter-e5b-verification-v1',date:new Date().toISOString(),producerVersion:current.version,localImplementation:'complete with recorded qualification/historical harness gates',certification:'NO-GO',repositoryHead:before.head,checks:{fullTests:586,focusedCases:48,failingBefore:3,typechecks:['producer','core','browser','react'],browserChecks:{exporterHtml:16,syntheticSdk:10},sdkDirectSamples:22,strictV1Successes:14,strictV2Successes:12,legacyExactCanonicalSceneResolvedParityInputs:7,rejectedSourceBeforeWrites:true,deterministicProducerBuild:true,producerSourceVersionOnly:true,legacySdkPerformanceWithin10Percent:true,producerHostCallsAndSizeUnchanged:true,pairedProducerTimingWithin10Percent:true,portable:'passed (direct installed Node equivalent)',realisticZip:'blocked: missing exact Carrousel',historicalFidelity:'NO-GO: missing exact Carrousel/current capture candidates',historicalBrowserRegressions:regressions.map(r=>({label:r.label,exitCode:r.exitCode})),frozenPluginFiles:75941,copiedActiveFiles:923,hashReferencedHistoryFiles:75018,preservedExistingPluginFiles:preserved,frozenSdkSources:254,preservedOtherTrackedFiles:5194-rootChanges.size,protectedFiles:Object.keys(audit.protectedFiles).length,protectedAuditFiles:Object.keys(audit.auditFiles).length,dependenciesChanged:false,referencesOrTolerancesChanged:false,publishedArtifactsChanged:false,figmaMutations:false},remaining:['Fresh real RC.2 Baseline → Edited → Resized/source and PNG qualification','F08 background ownership and broader transformed geometry','Missing original Matrix 2 source; exact historical Carrousel ZIP','Historical media browser selector ambiguity and mask editor-panel timeout; neither is a passed gate','Known optional imageTransform strict incompatibility; effects/typography/release hardening','Material RC.2 import/scene metadata overhead, reported separately'],currentInputHashes,evidenceHashes,candidate:{manifest:path.join(projectRoot,'dist-next/manifest.json'),files:candidate},trackedDiff};
await writeFile(path.join(evidence,'verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({producerVersion:report.producerVersion,localImplementation:report.localImplementation,certification:report.certification,checks:report.checks,candidate:report.candidate},null,2));
