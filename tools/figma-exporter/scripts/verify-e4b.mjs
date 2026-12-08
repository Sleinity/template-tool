// Current E4b integrity/check ledger. Rebuilds deterministically; does not rerun suites or alter references.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
import {buildPlugin,projectRoot,sha256,verifyBaseline} from './build-lib.mjs';
const repo=path.resolve(projectRoot,'../..'),evidence=path.join(projectRoot,'docs/evidence/e4b');
const json=async f=>JSON.parse(await readFile(f,'utf8'));
const before=await json(path.join(evidence,'before.json'));
const mutable=new Set(['AGENTS.md','README.md','src/code.ts','package.json','test/e2c.test.mjs','test/e2b.test.mjs','test/e3a.test.mjs','test/e3b.test.mjs','test/e3c.test.mjs','test/e4a.test.mjs','test/resource-harness.mjs','test/baseline.test.mjs','test/sdk-admission-smoke.mjs','test/browser-smoke.mjs','docs/export-jobs-contract.md','dist-next/code.js','dist-next/build-identity.json']);
let preserved=0;
for(const [file,expected]of Object.entries(before.files)){
  const frozen=await readFile(path.join(evidence,'before',file));assert.deepEqual({bytes:frozen.length,sha256:sha256(frozen)},expected,file);
  if(!mutable.has(file)){const current=await readFile(path.join(projectRoot,file));assert.deepEqual({bytes:current.length,sha256:sha256(current)},expected,file);preserved++;}
}
assert.equal(Object.keys(before.files).length,18416);
const old=await json(path.join(evidence,'before/package.json')),current=await json(path.join(projectRoot,'package.json'));
assert.equal(current.version,'0.6.2-dev.10');assert.deepEqual({...current,version:old.version},old);
for(const file of ['manifest.json','src/ui.html','pnpm-lock.yaml','tsconfig.json','scripts/build-lib.mjs'])assert.equal(sha256(await readFile(path.join(projectRoot,file))),before.files[file].sha256,file);
const baseline=await verifyBaseline();assert.equal(sha256(await readFile('/Users/niels/Downloads/Template-package-exporter-source.zip')),baseline.archiveSha256);
const stable=await json(path.join(projectRoot,'docs/stable-061-build.json'));
for(const [file,expected]of Object.entries(stable.artifacts)){const b=await readFile(path.join(projectRoot,'dist',file));assert.deepEqual({bytes:b.length,sha256:sha256(b)},expected,file);}
const filesAt=async p=>Object.fromEntries(await Promise.all((await readdir(p)).sort().map(async file=>{const b=await readFile(path.join(p,file));return [file,{bytes:b.length,sha256:sha256(b)}];})));
const candidate=await filesAt(path.join(projectRoot,'dist-next')),identity=await buildPlugin();assert.deepEqual(await filesAt(path.join(projectRoot,'dist-next')),candidate);
assert.equal(identity.producerVersion,current.version);
for(const [file,expected]of Object.entries(identity.sources))assert.equal(sha256(await readFile(path.join(projectRoot,file))),expected,file);
const audit=await json(path.join(repo,'docs/architecture/evidence/exporter-source-audit-20261022/integrity.json'));
for(const [file,expected]of Object.entries(audit.protectedFiles))assert.equal(sha256(await readFile(path.join(repo,file))),expected.sha256,file);
for(const [file,expected]of Object.entries(audit.auditFiles))assert.equal(sha256(await readFile(path.join(repo,file))),expected,file);
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),before.head);assert.equal(execFileSync('git',['diff','--name-only','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),'');
const tests=await readFile(path.join(evidence,'tests.log'),'utf8');assert.match(tests,/tests 391\b/);assert.match(tests,/pass 391\b/);assert.match(tests,/fail 0\b/);assert.equal(await readFile(path.join(evidence,'typecheck.log'),'utf8'),'');assert.match(await readFile(path.join(evidence,'focused.log'),'utf8'),/pass 67\b/);
assert.match(await readFile(path.join(evidence,'regressions-before.log'),'utf8'),/fail 3\b/);
const jobs=await json(path.join(evidence,'jobs.json'));assert.equal(jobs.interruptedJobs.length,28);assert(jobs.interruptedJobs.every(j=>j.subsequentApiOrConversionCalls===0));assert.equal(jobs.interruptedJobs.filter(j=>j.phase==='zip-size').length,4);
const blocked=await json(path.join(evidence,'blocked-grid.json'));assert.equal(blocked.failure.code,'UNSUPPORTED_SOURCE_LAYOUT');assert.equal(blocked.failure.diagnostics.length,2);assert.equal(blocked.firstTraversalCount,1);assert.equal(blocked.resourceFontPreviewCalls,0);
const browser=await json(path.join(evidence,'browser.json'));assert.equal(browser.producerVersion,current.version);assert.equal(browser.checks.length,15);assert.deepEqual(browser.pageErrors,[]);
const sdk=await json(path.join(evidence,'sdk.json'));assert.equal(sdk.producerVersion,current.version);assert.equal(sdk.syntheticZipSha256,sha256(await readFile(path.join(evidence,'text-candidate.zip'))));assert.equal(sdk.candidateAdmission.status,'blocked');assert.equal(sdk.candidateAdmission.persistentWrites,0);assert(sdk.resourceRegistryReferenceClosure);
assert.equal(sdk.directNormalization.length,16);assert(sdk.directNormalization.every(r=>r.capturePreserved&&r.resourceCapturePreserved&&r.geometryCapturePreserved&&r.layoutCapturePreserved&&r.backgroundCapturePreserved&&r.fontCapturePreserved&&r.fontRequirementsCapturePreserved&&r.textCapturePreserved));assert.equal(sdk.directNormalization.filter(r=>r.strictCanonicalValid&&r.v2CanonicalValid).length,11);
for(const kind of ['replayed-e3a-edited','replayed-e3a-resized']){const r=sdk.directNormalization.find(r=>r.kind===kind);assert(!r.strictCanonicalValid&&!r.v2CanonicalValid);assert.deepEqual(r.diagnosticCodes,['layout.value-outside-constraints']);assert.equal(r.sceneUnmappedRecords,0);}
assert.equal(sdk.fixtures.length,4);assert(sdk.fixtures.every(f=>f.sourceValid&&f.canonicalValid));for(const [file,expected]of Object.entries(sdk.consumerSourceHashes))assert.equal(sha256(await readFile(path.join(repo,file))),expected,file);
const compatibility=await json(path.join(evidence,'compatibility.json'));assert.equal(compatibility.producerBefore,'0.6.2-dev.9');assert.equal(compatibility.producerAfter,current.version);assert(compatibility.existingProjectionsEqual&&compatibility.allEarlierCaptureEvidenceEqual&&compatibility.exactResourcesPreviewAndManifestEqual);

const apiAudit=await json(path.join(evidence,'api-audit.json'));assert.equal(apiAudit.sourceSha256,identity.sources['src/code.ts']);assert.equal(apiAudit.typings.version,'1.142.0');assert.equal(apiAudit.typings.sha256,sha256(await readFile(path.join(projectRoot,'node_modules/@figma/plugin-typings/plugin-api.d.ts'))));
assert.deepEqual(new Set(apiAudit.requestedFields),new Set(apiAudit.typings.styledTextFields.filter(k=>!['characters','start','end'].includes(k))));assert.equal(apiAudit.requestedFields.length,26);
const perf=await json(path.join(evidence,'performance.json'));assert.equal(perf.producerCodeHashes.dev10,identity.files['code.js'].sha256);assert.equal(perf.producerCodeHashes.dev9,before.files['dist-next/code.js'].sha256);assert.equal(perf.rows.length,9);
assert(perf.rows.every(r=>r.sourceTraversals===2&&r.bindingLookups===0&&r.documentScans===0&&['bytes','svg','size','font','preview'].every(k=>r.hostCalls.dev10[k]===r.hostCalls.dev9[k])&&r.hostCalls.dev10.pageReads===2&&r.hostCalls.dev10.maxReadsPerCapturedProperty<=2));
for(const r of perf.rows){assert.equal(r.hostCalls.dev10.segmentCalls,r.hostCalls.dev9.segmentCalls*2);}
for(const v of ['dev9','dev10']){assert.equal(perf.blockedGrid.medians[v].sourceTraversals,1);assert.equal(perf.blockedGrid.medians[v].fontCalls,0);}
assert.match(await readFile(path.join(evidence,'repository-portable.log'),'utf8'),/fail 0\b/);assert.match(await readFile(path.join(evidence,'repository-realistic-zip.log'),'utf8'),/Missing fixture exporter-061-carrousel/);
const currentInputHashes={...identity.sources};for(const f of ['AGENTS.md','README.md','docs/export-jobs-contract.md','docs/e4b-contract.md','docs/e4b-handoff.md','test/baseline.test.mjs','test/e2b.test.mjs','test/e2c.test.mjs','test/e3a.test.mjs','test/e3b.test.mjs','test/e3c.test.mjs','test/e4a.test.mjs','test/resource-harness.mjs','test/text-mock.mjs','test/e4b.test.mjs','test/e4b-performance.mjs','test/browser-smoke.mjs','test/sdk-admission-smoke.mjs','scripts/verify-e4b.mjs'])currentInputHashes[f]=sha256(await readFile(path.join(projectRoot,f)));
const evidenceHashes={};async function collect(directory,prefix=''){for(const entry of await readdir(directory,{withFileTypes:true})){if(!prefix&&['before','verification.json','verification.log'].includes(entry.name))continue;const relative=prefix+entry.name;if(entry.isDirectory())await collect(path.join(directory,entry.name),relative+'/');else evidenceHashes[relative]=sha256(await readFile(path.join(directory,entry.name)));}}await collect(evidence);
const checks={testsPassed:391,e4bFocusedCases:67,f05BeforeFailures:3,typecheck:true,browserChecks:15,interruptionCases:{current:24,historicalRemovedZipSizeAwait:4,lateSubsequentCalls:0},sdkSamples:16,supportedStrictSamples:11,canonicalNegativeSamples:5,historicalSdkFixtures:4,publicAdmission:sdk.candidateAdmission,deterministicBuild:true,immutableOriginalMembers:Object.keys(baseline.members).length,dev9SnapshotFiles:18416,unchangedExistingProjectFiles:preserved,protectedRendererFiles:Object.keys(audit.protectedFiles).length,protectedAuditFiles:Object.keys(audit.auditFiles).length,dependencyChanges:false,trackedDiffFiles:[],portable:'passed (direct Node equivalent)',realisticZip:'blocked before lifecycle: missing exact exporter-061-carrousel ZIP',liveE4b:'pending by user choice; no Figma mutations or new fixtures',sourceFidelity:'not certified',remaining:['rich-text runtime/edit inheritance/axis authority','E4c descriptors','F08 background authority/PNG transparency','F04 geometry authority: strict E3a sizing conflicts','two retained E3a later render-bound discrepancies','E2a effects','optional imageTransform compatibility','substantial CPU/metadata performance overhead','typography/fields','coordinated SDK admission']};
const report={timestamp:new Date().toISOString(),milestone:'E4b local implementation; live rich-text/font acceptance pending',producerVersion:current.version,repositoryHead:before.head,environment:{node:process.version,typescript:ts.version,figmaTypings:'1.142.0',platform:process.platform,arch:process.arch},checks,currentInputHashes,evidenceHashes,candidate:{manifest:path.join(projectRoot,'dist-next/manifest.json'),files:candidate}};
await writeFile(path.join(evidence,'verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...checks,candidate:report.candidate},null,2));
