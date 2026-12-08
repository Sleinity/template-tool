import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {runtime,currentCode} from './resource-harness.mjs';
const before=await readFile(new URL('../docs/evidence/e5a/before/dist-next/code.js',import.meta.url),'utf8');
test('RC producer: frozen dev.12 output changes only version with identical host calls and resource bytes',async()=>{
 const rows=[];
 for(const action of ['generate','generate-zip']){
  const a=runtime(before,'full',{observeTraversal:true}),b=runtime(currentCode,'full',{observeTraversal:true}),old=await a.invoke(action),now=await b.invoke(action);
  const text=x=>action==='generate'?x.packageJson:x.files.find(f=>f.path==='template.json').text,p=JSON.parse(text(old)),q=JSON.parse(text(now));
  assert.equal(p.source.pluginVersion,'0.6.2-dev.12');assert.equal(q.source.pluginVersion,'0.6.2-rc.2');q.source.pluginVersion=p.source.pluginVersion;assert.deepEqual(q,p);assert.equal(text(now).replaceAll('0.6.2-rc.2','0.6.2-dev.12'),text(old));
  assert.deepEqual(a.calls,b.calls);assert.equal(a.context.sourceTraversals,2);assert.equal(b.context.sourceTraversals,2);
  if(action==='generate-zip')assert.deepEqual(now.files.filter(f=>f.path!=='template.json'),old.files.filter(f=>f.path!=='template.json'));
  rows.push({action,completePackageEqualExceptVersion:true,allCaptureEvidenceAndDiagnosticsEqual:true,exactResourcesPreviewAndManifestEqual:true,hostCalls:a.calls,sourceTraversals:2});
 }
 if(process.env.EXPORTER_E5A_COMPATIBILITY_OUTPUT)await writeFile(process.env.EXPORTER_E5A_COMPATIBILITY_OUTPUT,JSON.stringify({producerBefore:'0.6.2-dev.12',producerAfter:'0.6.2-rc.2',rows},null,2)+'\n');
});
