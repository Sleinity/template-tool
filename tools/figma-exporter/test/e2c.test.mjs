import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {runtime,currentCode,scene,paint,imageBytes,built,zipWriter,readStoredZip} from './resource-harness.mjs';
const frozen=await readFile(new URL('../docs/evidence/e2c/before/dist-next/code.js',import.meta.url),'utf8');
const code=process.env.EXPORTER_E2C_BASELINE?frozen:currentCode;
const a='a'.repeat(40),b='b'.repeat(40);
const image=(hash,extra={})=>paint('IMAGE',{imageHash:hash,scaleMode:'FIT',...extra});
function host(extra={}) {return runtime(code,'empty',{configureRoot:r=>{r.children=[scene('a/~',{type:'RECTANGLE',fills:[image(a,{visible:false}),paint('SOLID',{color:{r:1,g:0,b:0}}),image(b,{opacity:0,scaleMode:'CROP',imageTransform:[[.5,0,.25],[0,.5,.25]],filters:{exposure:.123456789}})],strokes:[image(a,{scaleMode:'TILE',rotation:13,scalingFactor:.7})]}),scene('stroke',{type:'RECTANGLE',strokes:[image(b)]})];},observeTraversal:true,...extra});}
const pkg=async h=>JSON.parse((await h.invoke('generate')).packageJson);
const capture=p=>p.nodes[p.rootNodeId].extensions.figma.resourceCapture;
test('F03: all IMAGE fills and strokes have ordered distinct usage links without changing the first-image adapter',async()=>{
 const h=host(),get=h.figma.getImageByHash;h.figma.getImageByHash=key=>{const handle=get(key);if(key===b){const read=handle.getBytesAsync;handle.getBytesAsync=async()=>new Uint8Array([...await read(),1]);}return handle;};
 const p=await pkg(h),c=capture(p);assert.equal(Object.keys(p.assets).length,2);assert.equal(c.schemaVersion,'figma-resource-capture-v2');assert.equal(c.imageUsages.length,4);
 assert.deepEqual(c.imageUsages.map(u=>[u.nodeId,u.family,u.sourceIndex]),[['a/~','fills',0],['a/~','fills',2],['a/~','strokes',0],['stroke','strokes',0]]);
 assert.equal(new Set(c.imageUsages.map(u=>u.usageId)).size,4);assert(c.imageUsages[0].usageId.includes('a~1~0'));
 assert.equal(p.nodes['a/~'].image.hash,a);assert(!p.nodes.stroke.image);assert.equal(h.calls.filter(x=>x.startsWith('image:bytes:')).length,2);assert.equal(h.context.sourceTraversals,2);
});
test('F03: missing additional IMAGE bytes block publication and permit corrected retry',async()=>{
 const h=host(),get=h.figma.getImageByHash;h.figma.getImageByHash=key=>key===b?null:get(key);
 const id=h.request('generate-zip'),t=await h.terminal(id);assert.equal(t.code,'RESOURCE_CAPTURE_FAILED');assert(!h.calls.includes('fonts'));assert(!h.calls.includes('preview'));
 assert(!h.messages.some(m=>m.operationId===id&&m.type==='zip-export-result'));assert.equal(h.pageListeners.size,0);assert.equal(h.timers.size,0);
 assert.equal(t.diagnostics.at(-1).details.resourceCapture.imageUsages.filter(u=>u.status==='unavailable').length,2);
 h.figma.getImageByHash=get;const success=await h.invoke('generate-zip');if(process.env.EXPORTER_E2C_BROWSER_MESSAGES_OUTPUT){const {writeFile}=await import('node:fs/promises');await writeFile(process.env.EXPORTER_E2C_BROWSER_MESSAGES_OUTPUT,JSON.stringify({failure:t,success},null,2)+'\n');}
});

test('E2c: usages share identity while preserving distinct source placement at their pointers; JSON and ZIP agree',async()=>{
 const h=host(),p=await pkg(h),c=capture(p),z=await h.invoke('generate-zip');
 const writer=zipWriter(built.ui),members=readStoredZip(writer.buildZip(z.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))));
 const external=JSON.parse(new TextDecoder().decode(members.get('template.json')));assert.deepEqual(capture(external),c);
 const at=pointer=>pointer.slice(1).split('/').reduce((v,k)=>v[k.replace(/~1/g,'/').replace(/~0/g,'~')],p);
 assert.equal(Object.keys(p.assets).length,1);const resource=Object.values(c.resources)[0];assert.equal(resource.sourceIdentities.length,4);
 assert.equal(resource.compatibilityUsageId,c.imageUsages[0].usageId);
 for(const u of c.imageUsages){assert.equal(at(u.paintCapturePath).value.imageHash,u.sourceHash);assert.equal(at(u.boundsPath).width,100.25);assert(p.assets[u.resourceId]);assert(!('scaleMode' in u));}
 assert.equal(at(c.imageUsages[1].paintCapturePath).value.filters.exposure,.123456789);assert.equal(at(c.imageUsages[2].paintCapturePath).value.scaleMode,'TILE');
 assert.deepEqual(c.requests.map(r=>r.usageId),[c.imageUsages[0].usageId,c.imageUsages[1].usageId,c.imageUsages[2].usageId,c.imageUsages[3].usageId]);
 if(process.env.EXPORTER_E2C_EXAMPLES_OUTPUT){const {writeFile}=await import('node:fs/promises');h.root.children[0].fills[0].imageTransform=[[1,0,0],[0,1,0]];const supported=await pkg(h);await writeFile(process.env.EXPORTER_E2C_EXAMPLES_OUTPUT,JSON.stringify([{kind:'ordered-image-usages',package:p},{kind:'ordered-image-usages-supported',package:supported}],null,2)+'\n');}
});
for(const state of ['empty','absent','mixed','partial'])test(`E2c: ${state} families retain truthful coverage`,async()=>{
 const h=runtime(code,'empty',{configureRoot:r=>{if(state==='absent')delete r.fills;if(state==='partial')r.fills=[image(a,{filters:{exposure:.5,unsupported:()=>1}})];}});
 if(state==='mixed')h.root.fills=h.figma.mixed;
 const p=await pkg(h),c=capture(p);assert.equal(c.coverage.status,['mixed','partial'].includes(state)?'partial':'complete');assert.equal(c.imageUsages.length,state==='partial'?1:0);
 if(state==='partial'){assert(c.coverage.issues.some(i=>i.path.endsWith('/filters/unsupported')));assert.equal(c.imageUsages[0].status,'ready');}
 if(state==='mixed')assert(c.coverage.issues.some(i=>i.reason==='mixed'));
});
for(const corruption of ['missing-usage','order','duplicate','index','path','bounds','hash','resource','request-link','coverage','adapter'])test(`E2c: invalid ${corruption} usage graph fails and retries`,async()=>{
 const h=host(),validate=h.context.validateResourceCapture;h.context.validateResourceCapture=(p,...args)=>{const c=capture(p),u=c.imageUsages[0];
 if(corruption==='missing-usage')c.imageUsages.pop();if(corruption==='order')c.imageUsages.reverse();if(corruption==='duplicate')c.imageUsages[1]=u;
 if(corruption==='index')u.sourceIndex=2;if(corruption==='path')u.paintCapturePath='/wrong';if(corruption==='bounds')u.boundsPath='/wrong';if(corruption==='hash')u.sourceHash=b;
 if(corruption==='resource')u.resourceId='missing';if(corruption==='request-link')c.requests[0].usageId='wrong';if(corruption==='coverage')c.coverage.status='partial';if(corruption==='adapter')Object.values(c.resources)[0].compatibilityUsageId=c.imageUsages[1].usageId;
 return validate(p,...args);};
 const id=h.request('generate-zip'),t=await h.terminal(id);assert.equal(t.code,'INVALID_RESOURCE_CAPTURE');assert(!h.messages.some(m=>m.operationId===id&&m.type==='zip-export-result'));assert.equal(h.pageListeners.size,0);h.context.validateResourceCapture=validate;await h.invoke('generate-zip');
});
test('E2c: mutation during additional-image await rejects publication and retries at corrected revision',async()=>{
 let once=true;const h=host({onImage:(root,hash)=>{if(hash===b&&once){once=false;root.children[0].fills[2].filters.exposure=.75;}}});
 const id=h.request('generate-zip'),t=await h.terminal(id);assert.equal(t.code,'SOURCE_CHANGED');assert(!h.messages.some(m=>m.operationId===id&&m.type==='zip-export-result'));assert.equal(h.pageListeners.size,0);await h.invoke('generate-zip');
});
test('E2c: legacy-first requests keep dev.4 metadata, resources, preview and filenames stable',async()=>{
 const configureRoot=r=>{r.children=[scene('multi',{fills:[image(a,{visible:false}),image(b)]}),scene('vector',{type:'VECTOR'}),scene('later',{fills:[image(b,{scaleMode:'CROP',imageTransform:[[.5,0,.2],[0,.7,.1]]})]})];};
 const old=runtime(frozen,'empty',{configureRoot}),now=runtime(code,'empty',{configureRoot}),before=await pkg(old),after=await pkg(now);
 assert.deepEqual(before.assets,after.assets);assert.deepEqual(before.editableFields,after.editableFields);
 for(const id of Object.keys(before.nodes)){const a=structuredClone(after.nodes[id]),b=structuredClone(before.nodes[id]);delete a.extensions.figma.fieldCapture;delete a.extensions.figma.resourceCapture;delete a.extensions.figma.geometryCapture;delete a.extensions.figma.layoutCapture;delete a.extensions.figma.textCapture;delete a.extensions.figma.backgroundCapture;delete a.extensions.figma.fontCapture;delete a.extensions.figma.fontRequirementsCapture;delete b.extensions.figma.resourceCapture;assert.deepEqual(a,b);}
 const c=capture(after);assert.deepEqual(c.requests.map(r=>[r.nodeId,r.kind]),[['multi','image'],['vector','svg'],['later','image'],['multi','image']]);
 const oz=await old.invoke('generate-zip'),nz=await now.invoke('generate-zip'),resources=z=>z.files.filter(f=>f.path.startsWith('assets/')||f.path==='preview.png'||f.path==='assets.json');assert.deepEqual(resources(oz),resources(nz));
});

test('E2c: missing hashes and rejected or empty bytes on an additional paint fail once and retry',async()=>{
 for(const mode of ['null-hash','empty-bytes','rejected-bytes']){
  const h=host(),get=h.figma.getImageByHash;
  if(mode==='null-hash')h.root.children[0].fills[2].imageHash=null;
  else h.figma.getImageByHash=key=>key!==b?get(key):{getBytesAsync:async()=>{if(mode==='rejected-bytes')throw Error('synthetic unavailable');return new Uint8Array();}};
  const id=h.request('generate'),t=await h.terminal(id);assert.equal(t.code,'RESOURCE_CAPTURE_FAILED');assert.equal(h.messages.filter(m=>m.operationId===id&&m.type==='export-job-status'&&m.state!=='running').length,1);assert(!h.messages.some(m=>m.operationId===id&&m.type==='export-result'));assert.equal(h.timers.size,0);assert.equal(h.pageListeners.size,0);
  assert.equal(t.diagnostics.at(-1).details.resourceCapture.requests.length,4);h.root.children[0].fills[2].imageHash=b;h.figma.getImageByHash=get;await h.invoke('generate');
 }
});

test('E2c: mismatched failed usage reasons cannot become successful failure evidence',async()=>{
 const h=host(),get=h.figma.getImageByHash,validate=h.context.validateResourceCapture;h.figma.getImageByHash=key=>key===b?null:get(key);
 h.context.validateResourceCapture=(p,...args)=>{capture(p).imageUsages[1].reason='missing-source-hash';return validate(p,...args);};
 const id=h.request('generate');assert.equal((await h.terminal(id)).code,'INVALID_RESOURCE_CAPTURE');assert.equal(h.pageListeners.size,0);h.context.validateResourceCapture=validate;h.figma.getImageByHash=get;await h.invoke('generate');
});
test('E2c: serialized usage evidence cannot diverge from the validated package',async()=>{
 const h=host(),validate=h.context.validateSerializedResources;h.context.validateSerializedResources=(p,e,...args)=>{capture(e).imageUsages[0].boundsPath='/wrong';return validate(p,e,...args);};
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'RESOURCE_SERIALIZATION_FAILED');assert(!h.messages.some(m=>m.operationId===id&&m.type==='zip-export-result'));assert.equal(h.timers.size,0);h.context.validateSerializedResources=validate;await h.invoke('generate-zip');
});
