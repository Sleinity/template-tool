// Local implementation ledger. Missing live inputs remain NO-GO; never changes references.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildPlugin,projectRoot,sha256,verifyBaseline} from './build-lib.mjs';

const repo=path.resolve(projectRoot,'../..'),evidence=path.join(projectRoot,'docs/evidence/e5a');
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const identity=async file=>{const b=await readFile(file);return {bytes:b.length,sha256:sha256(b)}};
const before=await json(path.join(evidence,'before.json'));
const pluginChanges=new Set(['AGENTS.md','README.md','src/code.ts','package.json','test/baseline.test.mjs','test/e2b.test.mjs','test/e4d.test.mjs','test/sdk-admission-smoke.mjs','docs/export-jobs-contract.md','dist-next/code.js','dist-next/build-identity.json']);
let preserved=0;
for(const [file,expected]of Object.entries(before.files)){
 const frozen=path.join(expected.storage==='snapshot'?path.join(evidence,'before'):projectRoot,file);
 assert.deepEqual(await identity(frozen),{bytes:expected.bytes,sha256:expected.sha256},'frozen '+file);
 if(!pluginChanges.has(file)){assert.deepEqual(await identity(path.join(projectRoot,file)),{bytes:expected.bytes,sha256:expected.sha256},'preserved '+file);preserved++;}
}
assert.equal(Object.keys(before.files).length,74637);
assert.equal(Object.values(before.files).filter(f=>f.storage==='snapshot').length,784);
assert.equal(Object.values(before.files).filter(f=>f.storage==='reference').length,73853);
const sdkChanges=new Set(['packages/template-core/src/bundle/loadTemplatePackageBundleSource.ts','packages/template-core/src/bundle/sourceContract.ts','packages/template-core/src/primitives/resolvePrimitiveAppearance.ts','packages/template-core/src/compositing/resolveSourceCompositing.ts']);
for(const [file,expected]of Object.entries(before.sdkFiles)){
 assert.deepEqual(await identity(path.join(evidence,'sdk-before',file)),expected,'SDK baseline '+file);
 if(!sdkChanges.has(file))assert.deepEqual(await identity(path.join(repo,file)),expected,'SDK preserved '+file);
}
assert.equal(Object.keys(before.sdkFiles).length,252);
const docsChanges=['STATUS.md','HANDOFF.md','CAPABILITIES.md','FIXTURES.md','decisions/README.md'].map(f=>'docs/renderer-fidelity/'+f),rootChanges=new Set([...sdkChanges,...docsChanges]);
for(const [file,expected]of Object.entries(before.trackedFiles))if(!rootChanges.has(file))assert.deepEqual(await identity(path.join(repo,file)),expected,'tracked preserved '+file);
assert.equal(Object.keys(before.trackedFiles).length,5194);
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),before.head);
const trackedDiff=execFileSync('git',['diff','--name-only','HEAD'],{cwd:repo,encoding:'utf8'}).trim().split('\n').filter(Boolean).sort();
assert.deepEqual(trackedDiff,[...rootChanges].sort());
execFileSync('git',['diff','--check'],{cwd:repo});

const current=await json(path.join(projectRoot,'package.json')),old=await json(path.join(evidence,'before/package.json'));
assert.equal(current.version,'0.6.2-rc.1');assert.deepEqual({...current,version:old.version},old);
const oldSource=await readFile(path.join(evidence,'before/src/code.ts'),'utf8'),source=await readFile(path.join(projectRoot,'src/code.ts'),'utf8');
assert.equal(source.replaceAll(current.version,old.version),oldSource,'producer source must be version-only');
for(const file of ['manifest.json','src/ui.html','pnpm-lock.yaml','tsconfig.json','scripts/build-lib.mjs'])assert.equal((await identity(path.join(projectRoot,file))).sha256,before.files[file].sha256,file);
const baseline=await verifyBaseline();assert.equal((await identity('/Users/niels/Downloads/Template-package-exporter-source.zip')).sha256,baseline.archiveSha256);
const stable=await json(path.join(projectRoot,'docs/stable-061-build.json'));
for(const [file,expected]of Object.entries(stable.artifacts))assert.deepEqual(await identity(path.join(projectRoot,'dist',file)),expected,'stable '+file);
const audit=await json(path.join(repo,'docs/architecture/evidence/exporter-source-audit-20261022/integrity.json'));
for(const [file,expected]of Object.entries(audit.protectedFiles))assert.equal((await identity(path.join(repo,file))).sha256,expected.sha256,'protected '+file);
for(const [file,expected]of Object.entries(audit.auditFiles))assert.equal((await identity(path.join(repo,file))).sha256,expected,'audit '+file);

const filesAt=async dir=>Object.fromEntries(await Promise.all((await readdir(dir)).sort().map(async file=>[file,await identity(path.join(dir,file))])));
const candidate=await filesAt(path.join(projectRoot,'dist-next')),build=await buildPlugin();assert.deepEqual(await filesAt(path.join(projectRoot,'dist-next')),candidate);
assert.deepEqual(await buildPlugin(),build);assert.deepEqual(await filesAt(path.join(projectRoot,'dist-next')),candidate);assert.equal(build.producerVersion,current.version);
const tests=await readFile(path.join(evidence,'tests.log'),'utf8'),focused=await readFile(path.join(evidence,'focused.log'),'utf8');
assert.match(tests,/tests 538\b/);assert.match(tests,/pass 538\b/);assert.match(tests,/fail 0\b/);assert.match(focused,/pass 74\b/);assert.match(focused,/fail 0\b/);
assert.match(await readFile(path.join(evidence,'regressions-before.log'),'utf8'),/fail 3\b/);
for(const file of ['typecheck.log','core-typecheck.log','browser-typecheck.log','react-typecheck.log'])assert.equal(await readFile(path.join(evidence,file),'utf8'),'');
assert.match(await readFile(path.join(evidence,'api.log'),'utf8'),/contract matches/);assert.match(await readFile(path.join(evidence,'boundaries.log'),'utf8'),/boundaries are clean/);
assert.match(await readFile(path.join(evidence,'package-archives.log'),'utf8'),/Verified 3 private SDK package archives/);assert.match(await readFile(path.join(evidence,'release-contract.log'),'utf8'),/release contract passed/);assert.match(await readFile(path.join(evidence,'doc-links.log'),'utf8'),/Documentation links passed/);
const commands=await json(path.join(evidence,'local-commands.json'));assert(commands.length>=10&&commands.every(c=>c.exitCode===0));
const jobs=await json(path.join(evidence,'jobs.json'));assert.equal(jobs.interruptedJobs.length,28);assert(jobs.interruptedJobs.every(j=>j.subsequentApiOrConversionCalls===0));
const blocked=await json(path.join(evidence,'blocked-grid.json'));assert.equal(blocked.failure.code,'UNSUPPORTED_SOURCE_LAYOUT');assert.equal(blocked.resourceFontPreviewCalls,0);
const compatibility=await json(path.join(evidence,'compatibility.json'));assert.equal(compatibility.producerBefore,old.version);assert.equal(compatibility.producerAfter,current.version);assert.equal(compatibility.rows.length,2);assert(compatibility.rows.every(r=>r.completePackageEqualExceptVersion&&r.allCaptureEvidenceAndDiagnosticsEqual&&r.exactResourcesPreviewAndManifestEqual&&r.sourceTraversals===2));

const browser=await json(path.join(evidence,'browser.json')),host=await json(path.join(evidence,'sdk-browser.json'));
assert.equal(browser.checks.length,16);assert.equal(host.checks.length,6);for(const r of [browser,host]){assert.equal(r.producerVersion,current.version);assert.deepEqual(r.pageErrors,[])}
assert.deepEqual(host.httpRequests,[]);assert.equal(host.pngs.length,4);assert.equal(host.pngs[0],host.pngs[1]);assert.equal(host.pngs[2],host.pngs[3]);
assert.match(host.consumerBundleSha256,/^[a-f0-9]{64}$/);assert.match(host.syntheticZipSha256,/^[a-f0-9]{64}$/);
const sdk=await json(path.join(evidence,'sdk.json'));assert.equal(sdk.producerVersion,current.version);assert.equal(sdk.candidateAdmission.status,'ready');assert(sdk.candidateAdmission.persistentWrites>0);assert.equal(sdk.directNormalization.length,22);assert.equal(sdk.fixtures.length,4);assert(sdk.fixtures.every(f=>f.sourceValid&&f.canonicalValid));
const evidenceKeys=['capturePreserved','resourceCapturePreserved','geometryCapturePreserved','layoutCapturePreserved','backgroundCapturePreserved','fontCapturePreserved','fontRequirementsCapturePreserved','textCapturePreserved','fieldCapturePreserved'];
assert(sdk.directNormalization.every(r=>evidenceKeys.every(k=>r[k])));assert.equal(sdk.directNormalization.filter(r=>r.strictCanonicalValid).length,14);assert.equal(sdk.directNormalization.filter(r=>r.v2CanonicalValid).length,12);
for(const kind of ['replayed-e3a-edited','replayed-e3a-resized']){const r=sdk.directNormalization.find(r=>r.kind===kind);assert(!r.strictCanonicalValid&&!r.v2CanonicalValid);assert.deepEqual(r.diagnosticCodes,['layout.value-outside-constraints']);}
for(const [file,expected]of Object.entries(sdk.consumerSourceHashes))assert.equal((await identity(path.join(repo,file))).sha256,expected,file);
const consumer=await json(path.join(evidence,'sdk-build-identity.json'));assert.equal(consumer.published,false);assert.equal(consumer.certification,'NO-GO');for(const [file,expected]of Object.entries(consumer.sourceFiles))assert.deepEqual(await identity(path.join(repo,file)),expected,'consumer source '+file);
for(const name of ['core','browser','react']){for(const [file,expected]of Object.entries(consumer.dist[name]))assert.deepEqual(await identity(path.join(repo,'packages/template-'+name+'/dist',file)),expected,'consumer dist '+file);for(const [file,expected]of Object.entries(consumer.preBuildDistBackup[name]))assert.deepEqual(await identity(path.join(evidence,'sdk-dist-before',name,file)),expected,'consumer pre-build backup '+file);}
const perf=await json(path.join(evidence,'sdk-performance.json'));assert(perf.acceptance.preliminaryPass);assert(perf.rows.every(r=>r.importRatio<=1.10));
const producer=await json(path.join(evidence,'producer-performance.json'));assert.equal(producer.rows.length,9);assert(producer.acceptance.results.every(r=>r.passed));assert.equal(producer.producerCodeHashes.rc,build.files['code.js'].sha256);assert.equal(producer.producerCodeHashes.dev12,before.files['dist-next/code.js'].sha256);
const versionBytes=current.version.length-old.version.length;
for(const r of producer.rows){assert.equal(r.sourceTraversals,2);assert.equal(r.documentScans,0);assert.equal(r.bindingLookups,0);assert.equal(r.medians.rc.compactBytes-r.medians.dev12.compactBytes,versionBytes);if(r.medians.rc.zipBytes!==null)assert.equal(r.medians.rc.zipBytes-r.medians.dev12.zipBytes,versionBytes);for(const k of ['bytes','svg','size','font','preview','segmentCalls','nameGetterReads'])assert.equal(r.hostCalls.rc[k],r.hostCalls.dev12[k]);assert.equal(r.hostCalls.rc.pageReads,2);assert(r.hostCalls.rc.maxReadsPerCapturedProperty<=2);}
const intake=await json(path.join(evidence,'intake.json'));assert.equal(intake.certification,'NO-GO');assert(intake.results.some(r=>r.sourceId==='matrix-2'&&r.status==='unavailable'));assert.equal(intake.results.filter(r=>r.status==='pending').length,5);
assert.match(await readFile(path.join(evidence,'repository-portable.log'),'utf8'),/Template Package test suite passed/);assert.match(await readFile(path.join(evidence,'repository-realistic-zip.log'),'utf8'),/Missing fixture exporter-061-carrousel/);
const gates=await json(path.join(evidence,'guarded-gates.json'));assert.equal(gates.length,5);assert(gates.every(g=>g.exitCode===1));
for(const label of ['after-baseline','after-renderer','sdk-gate'])assert.match(await readFile(path.join(evidence,label+'.log'),'utf8'),/Missing fixture exporter-061-carrousel/);

const currentInputHashes={};for(const file of [...sdkChanges,'packages/template-core/src/figmaProducerPolicy.ts','packages/template-core/src/bundle/rcProducerContract.ts',...docsChanges,'docs/renderer-fidelity/decisions/0099-unpublished-exporter-062-rc-admission.md'])currentInputHashes[file]=await identity(path.join(repo,file));
for(const file of ['AGENTS.md','README.md','src/code.ts','package.json','scripts/verify-e5a.mjs','scripts/rc-admission.mjs','test/rc-sdk.mjs','test/e5a-sdk.test.mjs','test/e5a-producer.test.mjs','test/e5a-browser.mjs','test/e5a-performance.mjs','test/e5a-producer-performance.mjs','docs/e5a-contract.md','docs/e5a-handoff.md','docs/e5a-source-inputs.json'])currentInputHashes['tools/figma-exporter/'+file]=await identity(path.join(projectRoot,file));
const evidenceHashes={};async function collect(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){if(!prefix&&['before','sdk-before','sdk-dist-before','verification.json','verification.log'].includes(e.name))continue;const relative=prefix+e.name;if(e.isDirectory())await collect(path.join(dir,e.name),relative+'/');else evidenceHashes[relative]=await identity(path.join(dir,e.name));}}await collect(evidence);
const report={schemaVersion:'exporter-e5a-verification-v1',date:new Date().toISOString(),producerVersion:current.version,localImplementation:'complete',certification:'NO-GO',repositoryHead:before.head,checks:{fullTests:538,focusedRcCases:74,failingBeforeCases:3,typechecks:['producer','core','browser','react'],browserChecks:{exporterHtml:16,syntheticSdk:6},sdkDirectSamples:22,strictV1Successes:14,strictV2Successes:12,legacyExactResolvedTreeParityInputs:4,rejectedVersionsBeforeStorage:true,deterministicProducerBuild:true,producerSourceVersionOnly:true,legacySdkPerformanceWithin10Percent:true,producerPerformanceWithin10Percent:true,portable:'passed (direct Node equivalent)',realisticZip:'blocked: missing exact Carrousel',historicalSdkGate:'NO-GO: missing exact Carrousel',frozenPluginFiles:74637,copiedActiveFiles:784,hashReferencedHistoryFiles:73853,preservedExistingPluginFiles:preserved,frozenSdkSources:252,preservedOtherTrackedFiles:5194-rootChanges.size,protectedFiles:Object.keys(audit.protectedFiles).length,protectedAuditFiles:Object.keys(audit.auditFiles).length,publishedArtifactsChanged:false,dependenciesChanged:false,referencesOrTolerancesChanged:false,figmaMutations:false},sourceEvidence:intake.results.map(r=>({sourceId:r.sourceId,state:r.state,status:r.status})),remaining:intake.pendingReasons,currentInputHashes,evidenceHashes,candidate:{manifest:path.join(projectRoot,'dist-next/manifest.json'),files:candidate},trackedDiff};
await writeFile(path.join(evidence,'verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({producerVersion:report.producerVersion,localImplementation:report.localImplementation,certification:report.certification,checks:report.checks,candidate:report.candidate},null,2));
