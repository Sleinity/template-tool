import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {buildPlugin, projectRoot} from './build-lib.mjs';
import {watchInputs} from './watch.mjs';

async function build() {
  const start = performance.now();
  const identity = await buildPlugin();
  const packageValue = JSON.parse(await readFile(path.join(projectRoot, 'package.json'), 'utf8'));
  console.log(`Built exporter ${identity.producerVersion} in ${Math.round(performance.now() - start)} ms: ${path.join(projectRoot, packageValue.exporterBuild.outDir, 'manifest.json')}`);
}

await build();
if (process.argv.includes('--watch')) {
  // Serialize builds and coalesce events; type-check failures retain the last good output.
  let timer; let building = false; let pending = false;
  async function rebuild() {
    if (building) { pending = true; return; }
    building = true;
    try { await build(); } catch (error) {console.error(error.message);}
    finally {
      building = false;
      if (pending) {pending = false; void rebuild();}
    }
  }
  const schedule = () => {clearTimeout(timer); timer = setTimeout(() => void rebuild(), 100);};
  watchInputs(projectRoot, schedule);
  console.log('Watching src/, manifest.json and tsconfig.json. Rerun the plugin in Figma after a build.');
}
