import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {runtime,scene,paint,imageBytes,currentCode} from './resource-harness.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const fullA='12345678'+'a'.repeat(32),fullB='12345678'+'b'.repeat(32);
const media=(id,sourceHash)=>scene(id,{type:'RECTANGLE',fills:[paint('IMAGE',{imageHash:sourceHash,scaleMode:'FILL'})]});
function hostFor(children) {return runtime(currentCode,'empty',{configureRoot:r=>{r.children=children;},observeTraversal:true});}
function installImages(h,values) {h.figma.getImageByHash=key=>{h.calls.push('image:lookup:'+key);const v=values[key];if(!v)return null;return {getBytesAsync:async()=>{h.calls.push('image:bytes:'+key);return v;},getSizeAsync:async()=>{h.calls.push('image:size:'+key);return {width:640,height:480};}};};}
const packageOf=async h=>JSON.parse((await h.invoke('generate')).packageJson);
test('F02 regression: equal short image prefixes never overwrite distinct resources',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullB)]);installImages(h,{[fullA]:imageBytes,[fullB]:Uint8Array.from([...imageBytes,1])});
 const p=await packageOf(h);assert.equal(Object.keys(p.assets).length,2);assert.notEqual(p.nodes.a.image.assetId,p.nodes.b.image.assetId);
});
test('F02 regression: forced old SVG hash collision never merges distinct bytes',async()=>{
 const h=hostFor([scene('a',{type:'VECTOR'}),scene('b',{type:'VECTOR',exportAsync:async()=>new TextEncoder().encode('<svg viewBox="0 0 1 1"><path d="M0 1"/></svg>')})]);
 h.context.fnv1a=()=> 'deadbeef';const p=await packageOf(h);assert.equal(Object.keys(p.assets).length,2);
});
test('F02 regression: missing required bytes cannot publish a dangling reference',async()=>{
 const h=hostFor([media('a',fullA)]);installImages(h,{});const id=h.request('generate');const t=await h.terminal(id);
 assert.equal(t.state,'failed');assert.equal(t.code,'RESOURCE_CAPTURE_FAILED');assert(!h.messages.some(m=>m.type==='export-result'));
});

import vm from 'node:vm';
import {writeFile,readFile} from 'node:fs/promises';
import {dev3Code,built,zipWriter,readStoredZip} from './resource-harness.mjs';
const plain=v=>JSON.parse(JSON.stringify(v));
function released(h){assert.equal(h.pageListeners.size,0);assert(!h.listeners.has('stylechange'));assert.equal(h.timers.size,0);}
function noArtifact(h,id){assert(!h.messages.some(m=>m.operationId===id && ['export-result','zip-export-result'].includes(m.type)));assert.equal(h.messages.filter(m=>m.operationId===id && m.type==='export-job-status' && m.state!=='running').length,1);released(h);}
const capture=p=>p.nodes[p.rootNodeId].extensions.figma.resourceCapture;

test('E2b: SHA-256 matches Node across standard, binary and block-boundary vectors',()=>{
 const h=hostFor([]);
 for(const n of [0,1,3,55,56,57,63,64,65,119,120,127,128,129,1000,1000000]) {
  const b=Uint8Array.from({length:n},(_,i)=>(i*179+31)%256);assert.equal(h.context.resourceDigest(b),hash(b),String(n));
 }
 for(const text of ['abc','The quick brown fox jumps over the lazy dog','café 😀']) {const b=new TextEncoder().encode(text);assert.equal(h.context.resourceDigest(b),hash(b));}
});
test('E2b: forced full digest collision fails, has no artifact and retries',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullB)]);installImages(h,{[fullA]:imageBytes,[fullB]:Uint8Array.from([...imageBytes,1])});
 const original=h.context.resourceDigest;h.context.resourceDigest=()=> 'd'.repeat(64);
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'RESOURCE_IDENTITY_CONFLICT');noArtifact(h,id);
 h.context.resourceDigest=original;await h.invoke('generate-zip');released(h);
});
test('E2b: identical bytes under different source hashes deduplicate and retain all sources',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullB),media('c',fullA)]);installImages(h,{[fullA]:imageBytes,[fullB]:imageBytes});
 const p=await packageOf(h),id='asset:image:'+hash(imageBytes);assert.deepEqual(Object.keys(p.assets),[id]);assert.equal(capture(p).requests.length,3);
 assert.deepEqual(capture(p).resources[id].sourceIdentities,['a','b','c'].map((nodeId,i)=>({nodeId,sourceHash:i===1?fullB:fullA,usageId:`/nodes/${nodeId}/extensions/figma/appearanceCapture/fills/entries/0`})));
 assert.equal(h.calls.filter(c=>c.startsWith('image:bytes:')).length,2);assert.equal(h.context.sourceTraversals,2);
 assert(!p.assets[id].aliases.includes('12345678'));assert.equal(p.nodes.c.image.assetId,id);
});
test('E2b: resource IDs do not depend on extraction order; SVG sharing compares exact bytes',async()=>{
 const children=[media('a',fullA),media('b',fullB),scene('v',{type:'VECTOR'}),scene('v2',{type:'VECTOR'})];
 const ids=[];for(const order of [children,[...children].reverse()]){const h=hostFor(order);installImages(h,{[fullA]:imageBytes,[fullB]:Uint8Array.from([...imageBytes,2])});const p=await packageOf(h);ids.push(Object.keys(p.assets).sort());assert.equal(p.nodes.v.vector.assetId,p.nodes.v2.vector.assetId);}
 assert.deepEqual(ids[0],ids[1]);
});
for(const mode of ['missing-hash','missing-handle','bytes-rejected','bytes-empty','svg-node-missing','svg-lookup-rejected','svg-rejected','svg-empty','svg-invalid-utf8']) {
 test(`E2b: ${mode} blocks JSON/ZIP, cleans up and retries`,async()=>{
  for(const action of ['generate','generate-zip']) {
   const h=hostFor([media('a',fullA),scene('v',{type:'VECTOR'})]);installImages(h,{[fullA]:imageBytes});
   const getImage=h.figma.getImageByHash,getNode=h.figma.getNodeByIdAsync,sourceExport=h.root.children[1].exportAsync;
   if(mode==='missing-hash')h.root.children[0].fills[0].imageHash=null;
   if(mode==='missing-handle')h.figma.getImageByHash=()=>null;
   if(mode==='bytes-rejected')h.figma.getImageByHash=()=>({getBytesAsync:async()=>{throw Error('unavailable');}});
   if(mode==='bytes-empty')h.figma.getImageByHash=()=>({getBytesAsync:async()=>new Uint8Array()});
   if(mode==='svg-node-missing')h.figma.getNodeByIdAsync=async()=>null;
   if(mode==='svg-lookup-rejected')h.figma.getNodeByIdAsync=async()=>{throw Error('lookup failed');};
   if(mode.startsWith('svg-') && !['svg-node-missing','svg-lookup-rejected'].includes(mode))h.root.children[1].exportAsync=async()=>{if(mode==='svg-rejected')throw Error('unavailable');return mode==='svg-empty'?new Uint8Array():new Uint8Array([0xc0,0xaf]);};
   const id=h.request(action),terminal=await h.terminal(id);assert.equal(terminal.code,'RESOURCE_CAPTURE_FAILED');noArtifact(h,id);
   assert(!h.calls.includes('fonts'));assert(!h.calls.includes('preview'));
   const evidence=terminal.diagnostics.find(d=>d.code==='RESOURCE_CAPTURE_FAILED').details.resourceCapture;
   assert.equal(evidence.requests.length,2);assert(evidence.requests.some(r=>r.status==='unavailable'));assert(!JSON.stringify(evidence).includes('dataUrl'));
   h.root.children[0].fills[0].imageHash=fullA;h.figma.getImageByHash=getImage;h.figma.getNodeByIdAsync=getNode;h.root.children[1].exportAsync=sourceExport;
   await h.invoke(action);released(h);
  }
 });
}
test('E2b: all ordinary extraction failures appear in one bounded outcome table',async()=>{
 const h=hostFor([media('a',null),media('b',fullB),scene('v',{type:'VECTOR'})]);h.figma.getImageByHash=()=>null;h.figma.getNodeByIdAsync=async()=>null;
 const id=h.request('generate-zip'),t=await h.terminal(id);assert.equal(t.code,'RESOURCE_CAPTURE_FAILED');const c=t.diagnostics.at(-1).details.resourceCapture;
 assert.deepEqual(c.requests.map(r=>r.status),['unavailable','unavailable','unavailable']);assert.deepEqual(c.resources,{});noArtifact(h,id);
});
for(const size of [null,{width:NaN,height:10},{width:0,height:10},{width:10,height:-1},{width:Infinity,height:10}]) {
 test(`E2b: unknown/invalid intrinsic dimensions warn and omit optional dimensions (${String(size?.width)})`,async()=>{
  const h=hostFor([media('a',fullA)]);h.figma.getImageByHash=()=>({getBytesAsync:async()=>imageBytes,getSizeAsync:async()=>{if(!size)throw Error('unknown');return size;}});
  const p=await packageOf(h),asset=Object.values(p.assets)[0];assert(!Object.hasOwn(asset,'width'));assert(!Object.hasOwn(asset,'height'));assert(p.diagnostics.some(d=>d.code==='RESOURCE_DIMENSIONS_UNAVAILABLE'));
  const z=await h.invoke('generate-zip'),m=JSON.parse(z.files.find(f=>f.path==='assets.json').text);assert.deepEqual(m.assets[0].file,{});assert.equal(m.assets[0].usage.width,100);
 });
}
test('E2b: image bytes are detached before the size await',async()=>{
 const original=Uint8Array.from(imageBytes),shared=Uint8Array.from(imageBytes),h=hostFor([media('a',fullA)]);
 h.figma.getImageByHash=()=>({getBytesAsync:async()=>shared,getSizeAsync:async()=>{shared.fill(0);return {width:640,height:480};}});
 const p=await packageOf(h);assert.equal(Object.keys(p.assets)[0],'asset:image:'+hash(original));assert.deepEqual(Buffer.from(Object.values(p.assets)[0].dataUrl.split(',')[1],'base64'),Buffer.from(original));
});
test('E2b: SVG Unicode/BOM bytes round-trip without TextDecoder or TextEncoder',async()=>{
 const text='\ufeff<svg viewBox="0 0 4 4"><title>café 😀</title></svg>',bytes=new TextEncoder().encode(text);
 const h=hostFor([scene('v',{type:'VECTOR',exportAsync:async()=>bytes})]);h.context.TextDecoder=undefined;h.context.TextEncoder=undefined;
 const p=await packageOf(h),id=Object.keys(p.assets)[0];assert.equal(id,'asset:svg:'+hash(bytes));assert.equal(p.assets[id].svgString,text);
 const z=await h.invoke('generate-zip');assert.equal(z.files.find(f=>f.path.endsWith('.svg')).text,text);
});
for(const mode of ['resource-digest','byte-size','alias-collision','missing-reference','request-path','request-order','request-status','source-identities','field-reference','unsafe-record','custom-serialization']) {
 test(`E2b: invalid generated ${mode} evidence fails before serialization and retries`,async()=>{
  const h=runtime(currentCode,'full');const validate=h.context.validateResourceCapture;let executed=false;
  h.context.validateResourceCapture=p=>{
   const c=capture(p),id=Object.keys(p.assets)[0];
   if(mode==='resource-digest')c.resources[id].digest='0'.repeat(64);
   if(mode==='byte-size')p.assets[id].byteSize++;
   if(mode==='alias-collision')Object.values(p.assets)[1].aliases.push(p.assets[id].aliases[0]);
   if(mode==='missing-reference')delete p.assets[id];
   if(mode==='request-path')c.requests[0].projectionPath='/wrong';
   if(mode==='request-order')c.requests.reverse();
   if(mode==='request-status')c.requests[0].status='unavailable';
   if(mode==='source-identities')c.resources[id].sourceIdentities=[];
   if(mode==='field-reference')p.editableFields.find(f=>f.type==='image').assetRef='absent';
   if(mode==='unsafe-record')c.requests[0].bad=NaN;
   if(mode==='custom-serialization')c.toJSON=()=>{executed=true;return {};};
   return validate(p);
  };
  const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'INVALID_RESOURCE_CAPTURE');assert.equal(executed,false);noArtifact(h,id);
  h.context.validateResourceCapture=validate;await h.invoke('generate-zip');released(h);
 });
}
for(const mode of ['missing-member','duplicate-member','corrupted-bytes','manifest-path']) {
 test(`E2b: ZIP ${mode} cannot publish and permits retry`,async()=>{
  const h=hostFor([media('a',fullA)]);installImages(h,{[fullA]:imageBytes});const validate=h.context.validateSerializedResources;
  h.context.validateSerializedResources=(p,e,m,f)=>{const i=f.findIndex(x=>x.path.startsWith('assets/'));
   if(mode==='missing-member')f.splice(i,1);if(mode==='duplicate-member')f.push(f[i]);if(mode==='corrupted-bytes')f[i].b64='AAAA';if(mode==='manifest-path')m[0].path='assets/wrong';return validate(p,e,m,f);};
  const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'RESOURCE_SERIALIZATION_FAILED');noArtifact(h,id);
  h.context.validateSerializedResources=validate;await h.invoke('generate-zip');released(h);
 });
}

test('E2b: JSON/actual ZIP share capture evidence, exact bytes, and complete reference closure',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullB),scene('v',{type:'VECTOR'})]);installImages(h,{[fullA]:imageBytes,[fullB]:imageBytes});
 const p=await packageOf(h);const before=h.calls.filter(c=>c.startsWith('image:size:')).length,z=await h.invoke('generate-zip');
 assert.equal(h.calls.filter(c=>c.startsWith('image:size:')).length-before,2); // One per distinct source, no ZIP reread.
 const writer=zipWriter(built.ui),bytes=writer.buildZip(z.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))),members=readStoredZip(bytes);
 const external=JSON.parse(new TextDecoder().decode(members.get('template.json'))),manifest=JSON.parse(new TextDecoder().decode(members.get('assets.json')));
 assert.deepEqual(capture(p),capture(external));assert.equal(manifest.assets.length,Object.keys(p.assets).length);
 for(const [id,asset] of Object.entries(p.assets)){const payload=asset.type==='image'?Buffer.from(asset.dataUrl.split(',')[1],'base64'):new TextEncoder().encode(asset.svgString);assert.equal(hash(members.get(external.assets[id].path)),hash(payload));assert.equal(hash(payload),capture(p).resources[id].digest);assert(manifest.assets.some(e=>e.path===external.assets[id].path && e.aliases.includes(id)));}
 for(const n of Object.values(p.nodes))for(const key of ['image','vector'])if(n[key])assert(p.assets[n[key].assetId]);
 if(process.env.EXPORTER_E2B_ZIP_OUTPUT)await writeFile(process.env.EXPORTER_E2B_ZIP_OUTPUT,bytes);
});

test('E2b: healthy dev.3 appearance, placement, resources and previews remain equivalent',async()=>{
 const observations=[];
 for(const kind of ['empty','full','supported-appearance']) {
  const controls={configureRoot:kind==='supported-appearance'?r=>{r.children=r.children.filter(n=>n.type!=='TEXT' && n.type!=='VECTOR');}:undefined};
  const old=runtime(dev3Code,kind,controls),now=runtime(currentCode,kind,controls);
  const before=await packageOf(old),after=await packageOf(now);
  for(const id of Object.keys(before.nodes)){const a=plain(after.nodes[id]),b=plain(before.nodes[id]);delete a.extensions.figma.fieldCapture;delete a.extensions.figma.resourceCapture;delete a.extensions.figma.geometryCapture;delete a.extensions.figma.layoutCapture;delete a.extensions.figma.textCapture;delete a.extensions.figma.backgroundCapture;delete a.extensions.figma.fontCapture;delete a.extensions.figma.fontRequirementsCapture;for(const key of ['image','vector'])if(a[key]){assert(after.assets[a[key].assetId]);delete a[key].assetId;delete b[key].assetId;}assert.deepEqual(a,b);}
  const resourceShape=a=>{a=plain(a);for(const key of ['id','aliases'])delete a[key];return a;};
  assert.deepEqual(Object.values(after.assets).map(resourceShape),Object.values(before.assets).map(resourceShape));
  const fields=p=>p.editableFields.map(f=>{f=plain(f);if(f.type==='image'){delete f.defaultValue;delete f.assetRef;delete f.typedRef;}return f;});assert.deepEqual(fields(after),fields(before));
  const a=await old.invoke('generate-zip'),b=await now.invoke('generate-zip');assert.equal(a.files.find(f=>f.path==='preview.png').b64,b.files.find(f=>f.path==='preview.png').b64);
  const resources=z=>z.files.filter(f=>f.path.startsWith('assets/')).map(f=>({path:f.path,b64:f.b64,text:f.text}));assert.deepEqual(resources(a),resources(b));
  for(const prefix of ['image:bytes:','svg:export:','fonts'])assert.equal(now.calls.filter(c=>c.startsWith(prefix)).length,old.calls.filter(c=>c.startsWith(prefix)).length);
  observations.push({kind,appearanceAndPlacementEqual:true,resourceAndPreviewBytesEqual:true,oldCalls:old.calls,newCalls:now.calls});
 }
 if(process.env.EXPORTER_E2B_COMPATIBILITY_OUTPUT)await writeFile(process.env.EXPORTER_E2B_COMPATIBILITY_OUTPUT,JSON.stringify(observations,null,2)+'\n');
});

test('E2b: candidate SDK examples and resource failure messages retain actual producer identity',async()=>{
 const examples=[];
 for(const kind of ['empty','supported-appearance','full','appearance-heavy','resource-unknown-size']){
  const h=runtime(currentCode,kind==='empty'?'empty':'full',{configureRoot:r=>{
   if(kind==='supported-appearance' || kind==='resource-unknown-size')r.children=r.children.filter(n=>n.type!=='TEXT' && n.type!=='VECTOR');
   if(kind==='appearance-heavy')r.children=[scene('unsupported',{fills:[paint('VIDEO',{videoHash:'retained-metadata'})],effects:[{type:'FUTURE_EFFECT',visible:true}]})];
  }});
  if(kind==='resource-unknown-size')h.figma.getImageByHash=()=>({getBytesAsync:async()=>imageBytes,getSizeAsync:async()=>{throw Error('unknown');}});
  const p=await packageOf(h);assert.equal(p.source.pluginVersion,'0.6.2-rc.2');examples.push({kind,package:p});
 }
 if(process.env.EXPORTER_E2B_CAPTURE_EXAMPLES_OUTPUT)await writeFile(process.env.EXPORTER_E2B_CAPTURE_EXAMPLES_OUTPUT,JSON.stringify(examples,null,2)+'\n');
 const h=hostFor([media('a',null)]),id=h.request('generate-zip'),failure=await h.terminal(id);
 const messages={diagnostics:examples.at(-1).package.diagnostics.filter(d=>d.code==='RESOURCE_DIMENSIONS_UNAVAILABLE'),failure};
 if(process.env.EXPORTER_E2B_BROWSER_MESSAGES_OUTPUT)await writeFile(process.env.EXPORTER_E2B_BROWSER_MESSAGES_OUTPUT,JSON.stringify(messages,null,2)+'\n');
});

test('E2b: deduplication retains an unknown dimension outcome without blocking available bytes',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullB)]);installImages(h,{[fullA]:imageBytes,[fullB]:imageBytes});const get=h.figma.getImageByHash;
 h.figma.getImageByHash=key=>{const value=get(key);if(key===fullB)value.getSizeAsync=async()=>{throw Error('size unavailable');};return value;};
 const p=await packageOf(h);assert.equal(Object.keys(p.assets).length,1);assert.deepEqual(capture(p).requests[1].metadataWarnings,['intrinsic-dimensions-unavailable']);
});

test('Historical dev.4: only the existing first-image adapter extracts bytes, including a hidden first image',async()=>{
 const frozen=await readFile(new URL('../docs/evidence/e2c/before/dist-next/code.js',import.meta.url),'utf8');
 const h=runtime(frozen,'empty',{configureRoot:r=>r.children=([scene('a',{type:'RECTANGLE',fills:[paint('IMAGE',{imageHash:fullA,scaleMode:'CROP',visible:false}),paint('IMAGE',{imageHash:fullB,scaleMode:'FIT'})]})])});installImages(h,{[fullA]:imageBytes,[fullB]:Uint8Array.from([...imageBytes,1])});
 const p=await packageOf(h);assert.equal(p.nodes.a.image.hash,fullA);assert.equal(Object.keys(p.assets).length,1);assert(!h.calls.some(c=>c.includes(fullB)));
 assert.equal(p.nodes.a.extensions.figma.appearanceCapture.fills.entries[1].value.imageHash,fullB);
});
test('E2b: repeated unavailable source hashes are read once and each request is recorded',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullA)]);installImages(h,{});
 const id=h.request('generate'),t=await h.terminal(id);assert.equal(t.code,'RESOURCE_CAPTURE_FAILED');assert.equal(h.calls.filter(c=>c==='image:lookup:'+fullA).length,1);
 assert.equal(t.diagnostics.at(-1).details.resourceCapture.requests.length,2);noArtifact(h,id);
});
test('E2b: malformed failed-job outcome evidence is rejected before terminal serialization',async()=>{
 const h=hostFor([media('a',null)]),validate=h.context.validateResourceCapture;
 h.context.validateResourceCapture=(p,allow)=>{assert.equal(allow,true);capture(p).requests[0].reason='unrecognized';return validate(p,allow);};
 const id=h.request('generate');assert.equal((await h.terminal(id)).code,'INVALID_RESOURCE_CAPTURE');noArtifact(h,id);
 h.context.validateResourceCapture=validate;h.root.children[0].fills[0].imageHash=fullA;installImages(h,{[fullA]:imageBytes});await h.invoke('generate');released(h);
});

test('E2b: per-source intrinsic metadata survives content deduplication and cached requests',async()=>{
 const h=hostFor([media('a',fullA),media('b',fullB),media('c',fullA)]);installImages(h,{[fullA]:imageBytes,[fullB]:imageBytes});const get=h.figma.getImageByHash;
 h.figma.getImageByHash=key=>{const value=get(key);value.getSizeAsync=async()=>{if(key===fullA)throw Error('unknown');return {width:640,height:480};};return value;};
 const p=await packageOf(h),requests=capture(p).requests;assert.equal(Object.keys(p.assets).length,1);assert(!Object.hasOwn(Object.values(p.assets)[0],'width'));
 assert.equal(requests[0].intrinsicDimensions,undefined);assert.deepEqual(requests[1].intrinsicDimensions,{width:640,height:480});assert.deepEqual(requests[2].metadataWarnings,['intrinsic-dimensions-unavailable']);
});
