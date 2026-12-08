// Integrity/report verification; reruns the deterministic build, not the evidence-producing suites.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
import {buildPlugin,projectRoot,sha256,verifyBaseline} from './build-lib.mjs';
const repo=path.resolve(projectRoot,'../..'),evidence=path.join(projectRoot,'docs/evidence/e3a');
const json=async f=>JSON.parse(await readFile(f,'utf8'));
const before=await json(path.join(evidence,'before.json'));
const mutable=new Set(['AGENTS.md','README.md','src/code.ts','package.json','test/resource-harness.mjs','test/e2c.test.mjs','test/e2b.test.mjs','test/baseline.test.mjs','test/sdk-admission-smoke.mjs','test/browser-smoke.mjs','docs/export-jobs-contract.md',...['code.js','ui.html','manifest.json','build-identity.json'].map(f=>'dist-next/'+f)]);
let preserved=0;
for(const [file,expected] of Object.entries(before.files)){
 const bytes=await readFile(path.join(evidence,'before',file));assert.deepEqual({bytes:bytes.length,sha256:sha256(bytes)},expected,file);
 if(!mutable.has(file)){assert.equal(sha256(await readFile(path.join(projectRoot,file))),expected.sha256,file);preserved++;}
}
const old=await json(path.join(evidence,'before/package.json')),current=await json(path.join(projectRoot,'package.json'));
assert.equal(current.version,'0.6.2-dev.6');assert.deepEqual({...current,version:old.version},old);
for(const f of ['manifest.json','src/ui.html','pnpm-lock.yaml','tsconfig.json','scripts/build-lib.mjs'])assert.equal(sha256(await readFile(path.join(projectRoot,f))),before.files[f].sha256,f);
const baseline=await verifyBaseline();const archive=await readFile('/Users/niels/Downloads/Template-package-exporter-source.zip');assert.equal(sha256(archive),baseline.archiveSha256);
const stable=await json(path.join(projectRoot,'docs/stable-061-build.json'));
for(const [file,expected] of Object.entries(stable.artifacts)){const bytes=await readFile(path.join(projectRoot,'dist',file));assert.deepEqual({bytes:bytes.length,sha256:sha256(bytes)},expected);}
const filesAt=async p=>Object.fromEntries(await Promise.all((await readdir(p)).sort().map(async file=>{const b=await readFile(path.join(p,file));return [file,{bytes:b.length,sha256:sha256(b)}];})));
const candidate=await filesAt(path.join(projectRoot,'dist-next')),identity=await buildPlugin();assert.deepEqual(await filesAt(path.join(projectRoot,'dist-next')),candidate);
assert.equal(identity.producerVersion,current.version);
for(const [file,expected] of Object.entries(identity.sources))assert.equal(sha256(await readFile(path.join(projectRoot,file))),expected,file);
const audit=await json(path.join(repo,'docs/architecture/evidence/exporter-source-audit-20261022/integrity.json'));
for(const [file,expected] of Object.entries(audit.protectedFiles))assert.equal(sha256(await readFile(path.join(repo,file))),expected.sha256,file);
for(const [file,expected] of Object.entries(audit.auditFiles))assert.equal(sha256(await readFile(path.join(repo,file))),expected,file);
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),before.head);
assert.equal(execFileSync('git',['diff','--name-only','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),'');
const tests=await readFile(path.join(evidence,'tests.log'),'utf8'),testsPassed=Number(tests.match(/pass (\d+)/)?.[1]);assert(testsPassed===185);assert.match(tests,/fail 0\b/);assert.equal(await readFile(path.join(evidence,'typecheck.log'),'utf8'),'');
assert.match(await readFile(path.join(evidence,'regressions-before.log'),'utf8'),/fail 4\b/);
const jobs=await json(path.join(evidence,'jobs.json'));assert.equal(jobs.interruptedJobs.length,28);assert(jobs.interruptedJobs.every(j=>j.subsequentApiOrConversionCalls===0));assert.equal(jobs.interruptedJobs.filter(j=>j.phase==='zip-size').length,4);
const browser=await json(path.join(evidence,'browser.json'));assert.equal(browser.producerVersion,current.version);assert.equal(browser.checks.length,10);assert.deepEqual(browser.pageErrors,[]);
const sdk=await json(path.join(evidence,'sdk.json'));assert.equal(sdk.producerVersion,current.version);assert.equal(sdk.syntheticZipSha256,sha256(await readFile(path.join(evidence,'geometry-candidate.zip'))));assert.equal(sdk.candidateAdmission.status,'blocked');assert.equal(sdk.candidateAdmission.persistentWrites,0);assert(sdk.resourceRegistryReferenceClosure);
assert.equal(sdk.directNormalization.length,8);assert(sdk.directNormalization.every(r=>r.capturePreserved && r.resourceCapturePreserved && r.geometryCapturePreserved));assert.equal(sdk.directNormalization.filter(r=>r.strictCanonicalValid && r.v2CanonicalValid).length,5);
assert.equal(sdk.fixtures.length,4);assert(sdk.fixtures.every(f=>f.sourceValid && f.canonicalValid));
for(const [file,expected] of Object.entries(sdk.consumerSourceHashes))assert.equal(sha256(await readFile(path.join(repo,file))),expected,file);
const apiAudit=await json(path.join(evidence,'api-audit.json'));assert.equal(apiAudit.sourceSha256,identity.sources['src/code.ts']);assert.equal(apiAudit.typings.sha256,sha256(await readFile(path.join(projectRoot,'node_modules/@figma/plugin-typings/plugin-api.d.ts'))));
const perf=await json(path.join(evidence,'performance.json'));assert.equal(perf.producerCodeHashes.dev6,identity.files['code.js'].sha256);assert.equal(perf.producerCodeHashes.dev5,before.files['dist-next/code.js'].sha256);assert.equal(perf.rows.length,17);assert(perf.rows.every(r=>r.sourceTraversals===2 && r.bindingLookups===0 && r.documentScans===0 && r.hostCalls.dev6.bytes===r.hostCalls.dev5.bytes && r.hostCalls.dev6.svg===r.hostCalls.dev5.svg && r.hostCalls.dev6.size===r.hostCalls.dev5.size && r.hostCalls.dev6.maxReadsPerCapturedProperty<=2));
assert.match(await readFile(path.join(evidence,'repository-portable.log'),'utf8'),/fail 0\b/);assert.match(await readFile(path.join(evidence,'repository-realistic-zip.log'),'utf8'),/Missing fixture exporter-061-carrousel/);
const source=await json(path.join(evidence,'figma-preparation/source.json'));assert.equal(source.rootId,'1315:29');assert.equal(source.nodes.length,9);assert((await readFile(path.join(evidence,'figma-preparation/figma.png'))).length>0);
const currentInputHashes={...identity.sources};
for(const f of ['AGENTS.md','README.md','docs/export-jobs-contract.md','docs/e3a-contract.md','docs/e3a-handoff.md','test/baseline.test.mjs','test/resource-harness.mjs','test/e2b.test.mjs','test/e3a-performance.mjs','test/e3a.test.mjs','test/e2c.test.mjs','test/browser-smoke.mjs','test/sdk-admission-smoke.mjs','scripts/verify-e3a.mjs'])currentInputHashes[f]=sha256(await readFile(path.join(projectRoot,f)));
const evidenceHashes={};
async function collect(directory,prefix=''){for(const entry of await readdir(directory,{withFileTypes:true})){if(!prefix && ['before','verification.json','verification.log'].includes(entry.name))continue;const relative=prefix+entry.name;if(entry.isDirectory())await collect(path.join(directory,entry.name),relative+'/');else evidenceHashes[relative]=sha256(await readFile(path.join(directory,entry.name)));}}
await collect(evidence);
const checks={testsPassed,f04BeforeFailures:4,typecheck:true,browserChecks:10,interruptionCases:{current:24,historicalRemovedZipSizeAwait:4,lateSubsequentCalls:0},supportedStrictSamples:5,canonicalNegativeSamples:3,historicalSdkFixtures:4,publicAdmission:sdk.candidateAdmission,deterministicBuild:true,
 immutableOriginalMembers:Object.keys(baseline.members).length,dev5SnapshotFiles:Object.keys(before.files).length,unchangedExistingProjectFiles:preserved,protectedRendererFiles:Object.keys(audit.protectedFiles).length,protectedAuditFiles:Object.keys(audit.auditFiles).length,dependencyChanges:false,trackedDiffFiles:[],
 portable:'passed (direct Node equivalent)',realisticZip:'blocked before lifecycle: missing exact exporter-061-carrousel ZIP',figma:'one four-case/nine-node geometry fixture created/read back and screenshot inspected; exporter baseline/edit/resize ZIPs pending',sourceFidelity:'not certified',sdkAdmission:'explicitly blocked',remaining:['E3a real-source baseline/edit/resize/re-export','E2a effects and other unrepresented appearance evidence','legacy null-transform projection compatibility','coordinated SDK admission','substantial capture/validation/JSON CPU and memory follow-up','E3b/E3c','later geometry-authority migration']};
const report={timestamp:new Date().toISOString(),milestone:'E3a local implementation; source-export acceptance pending',producerVersion:current.version,repositoryHead:before.head,environment:{node:process.version,typescript:ts.version,figmaTypings:'1.142.0',platform:process.platform,arch:process.arch},checks,currentInputHashes,evidenceHashes,candidate:{manifest:path.join(projectRoot,'dist-next/manifest.json'),files:candidate}};
await writeFile(path.join(evidence,'verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...checks,candidate:report.candidate},null,2));
