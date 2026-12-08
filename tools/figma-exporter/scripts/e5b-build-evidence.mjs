// Frozen/current producer comparison and SDK file identity. No production mutations.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {runtime,currentCode} from '../test/resource-harness.mjs';
import {projectRoot,sha256} from './build-lib.mjs';
const evidence=path.join(projectRoot,'docs/evidence/e5b'),repo=path.resolve(projectRoot,'../..');
const identity=async file=>{const b=await readFile(file);return {bytes:b.length,sha256:sha256(b)}};
const before=await readFile(path.join(evidence,'before/dist-next/code.js'),'utf8'),rows=[];
for(const action of ['generate','generate-zip']){
 const a=runtime(before,'full',{observeTraversal:true}),b=runtime(currentCode,'full',{observeTraversal:true}),old=await a.invoke(action),now=await b.invoke(action);
 const text=x=>action==='generate'?x.packageJson:x.files.find(f=>f.path==='template.json').text;
 assert.equal(JSON.parse(text(old)).source.pluginVersion,'0.6.2-rc.1');assert.equal(JSON.parse(text(now)).source.pluginVersion,'0.6.2-rc.2');
 assert.equal(text(now).replaceAll('0.6.2-rc.2','0.6.2-rc.1'),text(old));assert.deepEqual(a.calls,b.calls);assert.equal(a.context.sourceTraversals,2);assert.equal(b.context.sourceTraversals,2);
 if(action==='generate-zip')assert.deepEqual(now.files.filter(f=>f.path!=='template.json'),old.files.filter(f=>f.path!=='template.json'));
 rows.push({action,completePackageEqualExceptVersion:true,allCaptureEvidenceAndDiagnosticsEqual:true,exactResourcesPreviewAndManifestEqual:true,hostCalls:a.calls,sourceTraversals:2});
}
await writeFile(path.join(evidence,'compatibility.json'),JSON.stringify({producerBefore:'0.6.2-rc.1',producerAfter:'0.6.2-rc.2',rows},null,2)+'\n');
async function walk(dir,prefix=''){const files={};for(const e of await readdir(dir,{withFileTypes:true})){const p=prefix+e.name;if(e.isDirectory())Object.assign(files,await walk(path.join(dir,e.name),p+'/'));else files[p]=await identity(path.join(dir,e.name));}return files;}
const sourceFiles={},dist={},preBuildDistBackup={};
for(const name of ['core','browser','react']){for(const [f,id]of Object.entries(await walk(path.join(repo,'packages/template-'+name+'/src'))))sourceFiles['packages/template-'+name+'/src/'+f]=id;dist[name]=await walk(path.join(repo,'packages/template-'+name+'/dist'));preBuildDistBackup[name]=await walk(path.join(evidence,'sdk-dist-before',name));}
const report={schemaVersion:'exporter-e5b-sdk-build-v1',producerVersion:'0.6.2-rc.2',sdkPackageVersion:'2.0.1 (unchanged manifests; unpublished worktree builds)',published:false,certification:'NO-GO',sourceFiles,dist,preBuildDistBackup};
await writeFile(path.join(evidence,'sdk-build-identity.json'),JSON.stringify(report,null,2)+'\n');console.log('RC.1/RC.2 producer compatibility and SDK source/build hashes retained.');
