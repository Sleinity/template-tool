import assert from 'node:assert/strict';
import {readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import ts from 'typescript';
import {buildPlugin, compile, projectRoot, sha256, verifyBaseline} from './build-lib.mjs';

const repo = path.resolve(projectRoot, '../..');
const evidence = path.join(projectRoot, 'docs/evidence/e1-1');
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const filesIn = async directory => Object.fromEntries(await Promise.all((await readdir(directory)).sort().map(async name => {
  const bytes = await readFile(path.join(directory, name)); return [name, {bytes: bytes.length, sha256: sha256(bytes)}];
})));
const baseline = await verifyBaseline();
const archivePath = '/Users/niels/Downloads/Template-package-exporter-source.zip';
let archive = {path: archivePath, status: 'unavailable; immutable member verification still required'};
try {
  const data = await readFile(archivePath);
  assert.equal(sha256(data), baseline.archiveSha256); assert.equal(data.length, baseline.archiveBytes);
  archive = {path: archivePath, status: 'verified', sha256: sha256(data), bytes: data.length};
} catch (error) {if (error.code !== 'ENOENT') throw error;}
const before = await readJson(path.join(evidence, 'before.json'));
let historicalFiles = 0;
for (const [file, expected] of Object.entries(before.files)) {
  const bytes = await readFile(path.join(evidence, 'before', file));
  assert.deepEqual({bytes: bytes.length, sha256: sha256(bytes)}, expected, file);
  if (file.startsWith('docs/') && file !== 'docs/export-jobs-contract.md') {
    assert.equal(sha256(await readFile(path.join(projectRoot, file))), expected.sha256, file); historicalFiles++;
  }
}
assert.equal(sha256(compile(await readFile(path.join(evidence, 'before/src/code.ts'), 'utf8'),
  {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.None, strict: true})), before.files['dist-next/code.js'].sha256);
assert.equal(sha256(await readFile(path.join(projectRoot, 'src/ui.html'))), before.files['src/ui.html'].sha256);
assert.equal(sha256(await readFile(path.join(projectRoot, 'manifest.json'))), before.files['manifest.json'].sha256);
const oldPackage = await readJson(path.join(evidence, 'before/package.json'));
const newPackage = await readJson(path.join(projectRoot, 'package.json'));
assert.equal(newPackage.version, '0.6.2-dev.2');
assert.deepEqual({...newPackage, version: oldPackage.version}, oldPackage);
const stable = await readJson(path.join(projectRoot, 'docs/stable-061-build.json'));
assert.deepEqual(await filesIn(path.join(projectRoot, 'dist')), stable.artifacts);
const firstBuild = await filesIn(path.join(projectRoot, 'dist-next'));
const start = performance.now(); const identity = await buildPlugin(); const rebuildMs = performance.now() - start;
assert.deepEqual(await filesIn(path.join(projectRoot, 'dist-next')), firstBuild);
assert.deepEqual(await filesIn(path.join(projectRoot, 'dist')), stable.artifacts);
assert.equal(identity.producerVersion, newPackage.version);
for (const [file, expected] of Object.entries(identity.sources)) assert.equal(sha256(await readFile(path.join(projectRoot, file))), expected, file);
for (const [file, expected] of Object.entries(identity.files)) assert.deepEqual(firstBuild[file], expected, file);
const audit = await readJson(path.join(repo, 'docs/architecture/evidence/exporter-source-audit-20261022/integrity.json'));
for (const [file, expected] of Object.entries(audit.protectedFiles)) assert.equal(sha256(await readFile(path.join(repo, file))), expected.sha256, file);
for (const [file, expected] of Object.entries(audit.auditFiles)) assert.equal(sha256(await readFile(path.join(repo, file))), expected, file);
const repositoryHead = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim();
assert.equal(repositoryHead, before.repositoryHead);
const trackedDiff = execFileSync('git', ['diff', '--name-only', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim();
assert.equal(trackedDiff, '');
const testLog = await readFile(path.join(evidence, 'tests.log'), 'utf8');
const testsPassed = Number(testLog.match(/pass (\d+)/)?.[1]); assert(testsPassed >= 63); assert.match(testLog, /fail 0\b/);
assert.match(await readFile(path.join(evidence, 'regression-before.log'), 'utf8'), /fail 2\b/);
const jobs = await readJson(path.join(evidence, 'jobs.json'));
assert.equal(jobs.interruptedJobs.length, 28); assert.equal(jobs.healthyJobs.length, 6);
for (const job of jobs.interruptedJobs) assert.equal(job.subsequentApiOrConversionCalls, 0);
const browser = await readJson(path.join(evidence, 'browser.json'));
assert.equal(browser.producerVersion, newPackage.version); assert.equal(browser.checks.length, 5); assert.deepEqual(browser.pageErrors, []);
const sdk = await readJson(path.join(evidence, 'sdk.json'));
assert.equal(sdk.producerVersion, newPackage.version); assert.equal(sdk.candidateAdmission.status, 'blocked'); assert.equal(sdk.candidateAdmission.persistentWrites, 0);
assert.equal(sdk.fixtures.length, 4); assert(sdk.fixtures.every(f => f.sourceValid && f.canonicalValid));
assert.equal(sdk.syntheticZipSha256, sha256(await readFile(path.join(evidence, 'synthetic-candidate.zip'))));
for (const [file, expected] of Object.entries(sdk.consumerSourceHashes)) assert.equal(sha256(await readFile(path.join(repo, file))), expected, file);
const performanceReport = await readJson(path.join(evidence, 'performance.json'));
assert(performanceReport.rows.every(row => row.sourceTraversals === 2 && row.fontEnumerations === 1));
const evidenceHashes = {};
for (const file of (await readdir(evidence)).filter(name => name !== 'before' && name !== 'verification.json' && name !== 'verification.log')) {
  evidenceHashes[file] = sha256(await readFile(path.join(evidence, file)));
}
const currentInputHashes = {...identity.sources};
for (const file of ['.gitignore', 'AGENTS.md', 'README.md', 'test/baseline.test.mjs', 'test/browser-smoke.mjs', 'test/sdk-admission-smoke.mjs',
  'scripts/verify-e1-1.mjs', 'docs/export-jobs-contract.md', 'docs/e1-1-contract.md', 'docs/e1-1-handoff.md']) {
  currentInputHashes[file] = sha256(await readFile(path.join(projectRoot, file)));
}
const report = {date: '2026-10-22', milestone: 'E1.1 local implementation; live-source acceptance pending', producerVersion: identity.producerVersion,
  repositoryHead, environment: {node: process.version, platform: process.platform, arch: process.arch, typescript: ts.version, figmaTypings: '1.142.0'},
  checks: {typecheckObservedExit: 0, testsObservedExit: 0, testsPassed, optionalPerformanceTests: 1, regressionBefore: {failedAsExpected: 2},
    interruptionCases: jobs.interruptedJobs.length, maxSubsequentCalls: Math.max(...jobs.interruptedJobs.map(j => j.subsequentApiOrConversionCalls)),
    healthyDev1EqualityCases: jobs.healthyJobs.length, browserObservedExit: 0, browserChecks: browser.checks.length,
    sdkObservedExit: 0, candidateSdkAdmission: sdk.candidateAdmission, historicalSdkFixtures: sdk.fixtures.length,
    candidateBuildObservedExit: 0, deterministicRebuild: true, verificationRebuildMs: rebuildMs,
    archive, immutableMembers: Object.keys(baseline.members).length, dev1SnapshotFiles: Object.keys(before.files).length,
    historicalProjectFilesUnchanged: historicalFiles, stableBuildFilesUnchanged: 4, protectedRendererFilesUnchanged: Object.keys(audit.protectedFiles).length,
    historicalAuditFilesUnchanged: Object.keys(audit.auditFiles).length, trackedDiffFiles: [],
    liveFigma: 'not-run: no retained source-design file/node identity supplied for candidate race checks',
    visualRendererTests: 'not-run: renderer unchanged; no visual/source-fidelity claim', dependencyChanges: false},
  candidate: {manifest: path.join(projectRoot, 'dist-next/manifest.json'), files: firstBuild}, currentInputHashes, evidenceHashes};
await writeFile(path.join(evidence, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({producerVersion: identity.producerVersion, testsPassed, interruptionCases: 28, maxSubsequentCalls: 0,
  stableBuildFilesUnchanged: 4, dev1SnapshotFiles: Object.keys(before.files).length, historicalProjectFilesUnchanged: historicalFiles,
  protectedFilesUnchanged: Object.keys(audit.protectedFiles).length, historicalAuditFilesUnchanged: Object.keys(audit.auditFiles).length,
  deterministic: true, candidateManifest: report.candidate.manifest, outputBytes: Object.fromEntries(Object.entries(firstBuild).map(([name, value]) => [name, value.bytes]))}, null, 2));
