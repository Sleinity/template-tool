import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const digest = value => createHash('sha256').update(value).digest('hex');
const sha256 = /^[\da-f]{64}$/;
const [archiveDirectory, evidenceFile, mode] = process.argv.slice(2);
assert(archiveDirectory && evidenceFile);
assert(mode === undefined || mode === '--candidate');
const frozen = JSON.parse(await readFile(path.join(archiveDirectory, 'FROZEN-CANDIDATE.json')));
assert.equal(frozen.version, '2.1.0');
const bytes = await readFile(evidenceFile);
if (mode !== '--candidate') {
  const approved = process.env.SDK_RELEASE_LIVE_FIDELITY_SHA256;
  assert.match(approved ?? '', sha256, 'The release environment must approve the live fidelity receipt');
  assert.equal(digest(bytes), approved, 'The live fidelity receipt differs from the approved copy');
}
const evidence = JSON.parse(bytes);
assert.equal(evidence.schemaVersion, 'sdk-2.1.0-live-fidelity-v1');
assert.equal(evidence.exporterVersion, '0.6.2');
assert.match(evidence.exporterArchiveSha256, sha256);
assert.equal(evidence.reviewedAgainstCanvas, true);
assert.equal(evidence.referencePromotion, false);
assert.deepEqual(evidence.archives, frozen.files.filter(file => file.file.endsWith('.tgz')), 'Live checks must use the exact SDK archives');
assert.deepEqual(Object.keys(evidence.cases), ['baseline', 'longer', 'narrower']);
assert.equal(new Set(Object.values(evidence.cases).map(test => test.sourceArchiveSha256)).size, 3);
for (const test of Object.values(evidence.cases)) {
  for (const hash of [test.sourceArchiveSha256, test.sourcePngSha256, test.sdkPngPixelsSha256, ...test.fontSha256]) assert.match(hash, sha256);
  assert(test.fontSha256.length > 0);
  for (const field of ['previewCompared', 'pngCompared', 'repeatable', 'reopened', 'authoredColorReset', 'renderIdentityReviewed']) assert.equal(test[field], true);
}
assert(evidence.cases.narrower.width < evidence.cases.baseline.width);
assert.deepEqual(evidence.family, { sameExporterVersion: true, switchDesigns: true, exactReopen: true, sharedHeadlineEdit: true });
assert.equal(evidence.longerEditMatchesReimportPixels, true);
console.log(`Live Exporter 0.6.2 receipt verified for SDK 2.1.0 (${digest(bytes)}).`);
