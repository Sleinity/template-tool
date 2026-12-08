import assert from 'node:assert/strict';
import {readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
import {buildPlugin, compile, projectRoot, sha256, verifyBaseline} from './build-lib.mjs';

const repo = path.resolve(projectRoot, '../..');
const evidence = path.join(projectRoot, 'docs/evidence/e2a');
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const filesIn = async directory => Object.fromEntries(await Promise.all((await readdir(directory)).sort().map(async name => {
  const bytes = await readFile(path.join(directory, name)); return [name, {bytes: bytes.length, sha256: sha256(bytes)}];
})));
const baseline = await verifyBaseline();
const archivePath = '/Users/niels/Downloads/Template-package-exporter-source.zip';
const archiveBytes = await readFile(archivePath);
assert.equal(sha256(archiveBytes), baseline.archiveSha256); assert.equal(archiveBytes.length, baseline.archiveBytes);
const before = await readJson(path.join(evidence, 'before.json'));
let historicalProjectFiles = 0;
for (const [file, expected] of Object.entries(before.files)) {
  const bytes = await readFile(path.join(evidence, 'before', file));
  assert.deepEqual({bytes: bytes.length, sha256: sha256(bytes)}, expected, file);
  if (file.startsWith('docs/') && file !== 'docs/export-jobs-contract.md') {
    assert.equal(sha256(await readFile(path.join(projectRoot, file))), expected.sha256, file); historicalProjectFiles++;
  }
}
for (const [file, hash] of Object.entries(before.historical)) assert.equal(sha256(await readFile(path.join(projectRoot, file))), hash, file);
assert.equal(sha256(compile(await readFile(path.join(evidence, 'before/src/code.ts'), 'utf8'),
  {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.None, strict: true})), before.files['dist-next/code.js'].sha256);
for (const file of ['src/ui.html', 'manifest.json', 'pnpm-lock.yaml', 'tsconfig.json', 'scripts/build-lib.mjs', 'scripts/build.mjs', 'scripts/watch.mjs', 'scripts/verify-e1-1.mjs']) {
  assert.equal(sha256(await readFile(path.join(projectRoot, file))), before.files[file].sha256, file);
}
const oldPackage = await readJson(path.join(evidence, 'before/package.json'));
const newPackage = await readJson(path.join(projectRoot, 'package.json'));
assert.equal(newPackage.version, '0.6.2-dev.3'); assert.deepEqual({...newPackage, version: oldPackage.version}, oldPackage);
const stable = await readJson(path.join(projectRoot, 'docs/stable-061-build.json'));
assert.deepEqual(await filesIn(path.join(projectRoot, 'dist')), stable.artifacts);
const candidate = await filesIn(path.join(projectRoot, 'dist-next'));
const identity = await buildPlugin(); assert.deepEqual(await filesIn(path.join(projectRoot, 'dist-next')), candidate);
assert.deepEqual(await filesIn(path.join(projectRoot, 'dist')), stable.artifacts);
assert.equal(identity.producerVersion, newPackage.version);
for (const [file, expected] of Object.entries(identity.sources)) assert.equal(sha256(await readFile(path.join(projectRoot, file))), expected, file);
for (const [file, expected] of Object.entries(identity.files)) assert.deepEqual(candidate[file], expected, file);
const audit = await readJson(path.join(repo, 'docs/architecture/evidence/exporter-source-audit-20261022/integrity.json'));
for (const [file, expected] of Object.entries(audit.protectedFiles)) assert.equal(sha256(await readFile(path.join(repo, file))), expected.sha256, file);
for (const [file, expected] of Object.entries(audit.auditFiles)) assert.equal(sha256(await readFile(path.join(repo, file))), expected, file);
const repositoryHead = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim();
assert.equal(repositoryHead, before.repositoryHead);
assert.equal(execFileSync('git', ['diff', '--name-only', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim(), '');
const testLog = await readFile(path.join(evidence, 'tests.log'), 'utf8');
const testsPassed = Number(testLog.match(/pass (\d+)/)?.[1]); assert(testsPassed >= 82); assert.match(testLog, /fail 0\b/);
assert.equal(await readFile(path.join(evidence, 'typecheck.log'), 'utf8'), '');
assert.match(await readFile(path.join(evidence, 'regression-before.log'), 'utf8'), /fail 2\b/);
const jobs = await readJson(path.join(evidence, 'jobs.json'));
assert.equal(jobs.interruptedJobs.length, 28); assert.equal(jobs.healthyJobs.length, 6);
assert(jobs.interruptedJobs.every(j => j.subsequentApiOrConversionCalls === 0));
const browser = await readJson(path.join(evidence, 'browser.json'));
assert.equal(browser.producerVersion, newPackage.version); assert.equal(browser.checks.length, 7); assert.deepEqual(browser.pageErrors, []);
const sdk = await readJson(path.join(evidence, 'sdk.json'));
assert.equal(sdk.producerVersion, newPackage.version); assert.equal(sdk.candidateAdmission.status, 'blocked'); assert.equal(sdk.candidateAdmission.persistentWrites, 0);
assert.equal(sdk.fixtures.length, 4); assert(sdk.fixtures.every(f => f.sourceValid && f.canonicalValid));
assert.equal(sdk.directNormalization.length, 5); assert(sdk.directNormalization.every(r => r.capturePreserved));
assert.equal(sdk.directNormalization.filter(r => r.strictCanonicalValid && r.v2CanonicalValid).length, 2);
assert.equal(sdk.syntheticZipSha256, sha256(await readFile(path.join(evidence, 'synthetic-candidate.zip'))));
for (const [file, expected] of Object.entries(sdk.consumerSourceHashes)) assert.equal(sha256(await readFile(path.join(repo, file))), expected, file);
const performance = await readJson(path.join(evidence, 'performance.json'));
assert.equal(performance.rows.length, 5);
assert(performance.rows.every(r => r.sourceTraversals === 2 && r.fontEnumerations === 1 && r.bindingLookups === 0 && r.documentScans === 0));
const apiAudit = await readJson(path.join(evidence, 'api-audit.json'));
assert.equal(apiAudit.sourceSha256, identity.sources['src/code.ts']);
assert.equal(apiAudit.typings.sha256, sha256(await readFile(path.join(projectRoot, 'node_modules/@figma/plugin-typings/plugin-api.d.ts'))));
assert.deepEqual(apiAudit.additionalFunctionNames, []); assert.deepEqual(apiAudit.bindingOrDocumentScanIdentifiersFound, []);
assert.match(await readFile(path.join(evidence, 'repository-portable.log'), 'utf8'), /fail 0\b/);
assert.match(await readFile(path.join(evidence, 'repository-realistic-zip.log'), 'utf8'), /Missing fixture exporter-061-carrousel/);
const evidenceHashes = {};
for (const file of (await readdir(evidence)).filter(name => name !== 'before' && name !== 'verification.json' && name !== 'verification.log')) {
  evidenceHashes[file] = sha256(await readFile(path.join(evidence, file)));
}
const currentInputHashes = {...identity.sources};
for (const file of ['AGENTS.md', 'README.md', 'test/baseline.test.mjs', 'test/browser-smoke.mjs', 'test/sdk-admission-smoke.mjs',
  'scripts/verify-e2a.mjs', 'docs/export-jobs-contract.md', 'docs/e2a-contract.md', 'docs/e2a-handoff.md']) {
  currentInputHashes[file] = sha256(await readFile(path.join(projectRoot, file)));
}
const checks = {typecheckObservedExit: 0, testsPassed, regularTests: testsPassed - 1, optionalPerformanceTests: 1, f06RegressionBeforeFailed: 2,
  e1InterruptionCases: 28, maxSubsequentCalls: 0, browserChecks: 7, candidateSdkAdmission: sdk.candidateAdmission,
  directNormalizationCases: sdk.directNormalization.length, strictSupportedCases: 2, sceneUnmappedRecords: sdk.directNormalization.reduce((n, r) => n + r.sceneUnmappedRecords, 0),
  historicalSdkFixtures: 4, deterministicRebuild: true, archive: {sha256: sha256(archiveBytes), bytes: archiveBytes.length},
  immutableMembers: Object.keys(baseline.members).length, dev2SnapshotFiles: Object.keys(before.files).length,
  historicalEvidenceFiles: Object.keys(before.historical).length, historicalProjectFiles, stableBuildFilesUnchanged: 4,
  protectedRendererFilesUnchanged: Object.keys(audit.protectedFiles).length, historicalAuditFilesUnchanged: Object.keys(audit.auditFiles).length,
  trackedDiffFiles: [], dependencyChanges: false, repositoryPortableDirectNodeObservedExit: 0,
  repositoryRealisticZipDirectNodeObservedExit: 1, repositoryRealisticZipBlocker: 'Missing exact exporter-061-carrousel fixture; strict lifecycle not run', liveFigma: 'pending: no source designs or source file/node identities supplied',
  visualRendererTests: 'not run: no renderer behavior change or visual/source-fidelity certification',
  remaining: ['E2b resource identity/failure policy', 'E2c ordered image resource usage', 'later coordinated SDK producer admission', 'real Figma source/edit/resize/re-export evidence', 'appearance capture CPU/size optimization with unchanged preservation contract']};
const report = {date: '2026-10-22', milestone: 'E2a local implementation; live-source acceptance pending', producerVersion: identity.producerVersion,
  repositoryHead, environment: {node: process.version, platform: process.platform, arch: process.arch, typescript: ts.version, figmaTypings: '1.142.0'}, checks,
  candidate: {manifest: path.join(projectRoot, 'dist-next/manifest.json'), files: candidate}, currentInputHashes, evidenceHashes};
await writeFile(path.join(evidence, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({producerVersion: identity.producerVersion, ...checks, candidateManifest: report.candidate.manifest,
  outputBytes: Object.fromEntries(Object.entries(candidate).map(([name, value]) => [name, value.bytes]))}, null, 2));
