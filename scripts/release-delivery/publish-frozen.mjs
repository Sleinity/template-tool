import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyReleaseInputs } from '../candidate-certification/release-inputs.mjs';
import { readDeliveryArchives } from './bundle.mjs';
import { publishArchives, registryState } from './patch.mjs';

const registry = 'https://npm.pkg.github.com';
const version = '2.1.0';
const tag = 'sdk-v2.1.0';
const candidateDistTag = 'sdk-2-1-0-candidate';

function run(program, args) {
  const result = spawnSync(program, args, { encoding: 'utf8' });
  assert.equal(result.status, 0, `${program} ${args.join(' ')} failed: ${result.stderr ?? ''}`);
  return result.stdout.trim();
}

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const integrity = bytes => `sha512-${createHash('sha512').update(bytes).digest('base64')}`;
const refFor = archive => `refs/tags/${archive.name}@${version}`;

async function verifyArchives(directory, archives) {
  for (const archive of archives) {
    const bytes = await readFile(path.join(directory, archive.file));
    assert.equal(bytes.length, archive.bytes, `Archive size differs: ${archive.file}`);
    assert.equal(sha256(bytes), archive.sha256, `Archive hash differs: ${archive.file}`);
  }
}

async function loadCertifiedArchives(directory) {
  const frozen = await verifyReleaseInputs(directory, process.env.SDK_RELEASE_FROZEN_SHA256);
  assert.equal(frozen.version, version);
  const archives = await readDeliveryArchives(directory, { version });
  assert.deepEqual(archives.map(({ file, bytes, sha256 }) => ({ file, bytes, sha256 })), frozen.files.filter(file => file.file.endsWith('.tgz')), 'Archive identity differs from the frozen manifest');
  return archives;
}

function requireReleaseTag() {
  assert.equal(process.env.CI, 'true');
  assert.equal(process.env.GITHUB_ACTIONS, 'true');
  assert.equal(process.env.GITHUB_REPOSITORY, 'Sleinity/template-tool');
  assert.equal(process.env.GITHUB_REF, `refs/tags/${tag}`);
  assert.equal(run('git', ['status', '--porcelain']), '', 'Expected a clean release checkout');
  const commit = run('git', ['rev-parse', 'HEAD']);
  assert.equal(run('git', ['rev-parse', `${tag}^{commit}`]), commit);
  return commit;
}

function lookup(archive) {
  const result = spawnSync('npm', ['view', `${archive.name}@${version}`, 'dist.integrity', '--json', '--prefer-online', `--registry=${registry}`], { encoding: 'utf8' });
  return registryState(result, archive.integrity);
}

async function publish(directory, archives) {
  const commit = requireReleaseTag();
  for (const archive of archives) archive.integrity = integrity(await readFile(path.join(directory, archive.file)));
  await publishArchives(archives, {
    preflight(archive) {
      const existing = run('git', ['ls-remote', '--tags', 'origin', refFor(archive)]).split(/\s/)[0];
      assert(!existing || existing === commit, `Package tag already points elsewhere: ${refFor(archive)}`);
      return lookup(archive);
    },
    async publish(archive) {
      await verifyArchives(directory, archives);
      run('npm', ['publish', path.join(directory, archive.file), '--ignore-scripts', '--tag', candidateDistTag, `--registry=${registry}`]);
    },
    async verify(archive) {
      for (let attempt = 0; attempt < 6; attempt++) {
        if (lookup(archive) === 'matching') return;
        if (attempt < 5) await new Promise(resolve => setTimeout(resolve, 2000));
      }
      throw new Error(`Registry did not return ${archive.name}@${version}`);
    },
    tag(archive) {
      run('git', ['push', 'origin', `${commit}:${refFor(archive)}`]);
      assert.equal(run('git', ['ls-remote', '--tags', 'origin', refFor(archive)]).split(/\s/)[0], commit);
    },
  });
}

async function promote(directory, downloads, archives) {
  requireReleaseTag();
  await verifyArchives(downloads, archives);
  const pending = [];
  for (const archive of archives) {
    archive.integrity = integrity(await readFile(path.join(directory, archive.file)));
    assert.equal(lookup(archive), 'matching');
    const tags = JSON.parse(run('npm', ['view', archive.name, 'dist-tags', '--json', '--prefer-online', `--registry=${registry}`]));
    // Only the existing stable train or an idempotent retry may be advanced.
    assert(['2.0.1', version].includes(tags.latest), `Unexpected latest for ${archive.name}: ${tags.latest}`);
    if (tags.latest !== version) pending.push(archive);
  }
  for (const archive of pending) {
    run('npm', ['dist-tag', 'add', `${archive.name}@${version}`, 'latest', `--registry=${registry}`]);
    const tags = JSON.parse(run('npm', ['view', archive.name, 'dist-tags', '--json', '--prefer-online', `--registry=${registry}`]));
    assert.equal(tags.latest, version);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [action, supplied, registryDownloads] = process.argv.slice(2);
  assert(supplied, 'Supply the frozen archive directory');
  const directory = path.resolve(supplied);
  const archives = await loadCertifiedArchives(directory);
  if (action === 'publish') await publish(directory, archives);
  else if (action === 'compare' || action === 'promote') {
    assert(registryDownloads, 'Supply the downloaded registry archives');
    if (action === 'compare') await verifyArchives(path.resolve(registryDownloads), archives);
    else await promote(directory, path.resolve(registryDownloads), archives);
  } else throw new Error('Expected publish, compare, or promote');
  console.log(`SDK ${version} exact archive ${action} passed.`);
}
