import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {runtime,scene,currentCode} from './resource-harness.mjs';
const dev5=await readFile(new URL('../docs/evidence/e3a/before/dist-next/code.js',import.meta.url),'utf8');
const code=process.env.EXPORTER_E3A_BASELINE?dev5:currentCode;
const plain=v=>JSON.parse(JSON.stringify(v));
const pkg=async h=>JSON.parse((await h.invoke('generate')).packageJson);
const geo=(p,id='root')=>p.nodes[id].extensions.figma.geometryCapture;
function host(configureRoot){return runtime(code,'empty',{configureRoot,observeTraversal:true});}
test('F04: fractional local dimensions, page boxes and limits remain separate evidence',async()=>{
 const h=host(r=>{r.width=100.25;r.height=50.75;r.absoluteBoundingBox.width=106.77;r.minWidth=80.125;r.maxWidth=400.875;});
 const p=await pkg(h),g=geo(p);assert.equal(g?.properties.width.value,100.25);assert.equal(g.properties.absoluteBoundingBox.value.width,106.77);assert.equal(g.properties.minWidth.value,80.125);assert.equal(p.nodes.root.sizing.horizontal.value,107);
});
test('F04: render bounds and absolute transform survive at exact precision',async()=>{
 const h=host(r=>{r.absoluteTransform=[[.987654321,-.1,10.125],[.1,.987654321,20.875]];r.absoluteRenderBounds={x:7.125,y:17.25,width:110.5,height:60.875};});
 const p=await pkg(h);assert.deepEqual(geo(p)?.properties.absoluteTransform.value,h.root.absoluteTransform);assert.deepEqual(geo(p).properties.absoluteRenderBounds.value,h.root.absoluteRenderBounds);
});
test('F04: GROUP and BOOLEAN parents remain hierarchy but are skipped as transform references',async()=>{
 const h=host(r=>{const b=scene('boolean',{type:'BOOLEAN_OPERATION',children:[scene('leaf')]});const g=scene('group',{type:'GROUP',children:[b]});g.parent=r;b.parent=g;b.children[0].parent=b;r.children=[g];});
 const p=await pkg(h),g=geo(p,'leaf');assert.equal(g?.source.parent.value.nodeId,'boolean');assert.equal(g.transformReference.parent.nodeId,'root');assert.deepEqual(g.transformReference.ancestors.map(n=>n.nodeId),['boolean','group','root']);
});
test('F04: a selected root retains its actual external container context',async()=>{
 const external=scene('external',{absoluteTransform:[[1,0,123.125],[0,1,234.25]]});
 const h=host(r=>{r.parent=external;});const p=await pkg(h),g=geo(p);assert.equal(p.nodes.root.parentId,null);assert.equal(g?.source.parent.value.nodeId,'external');assert.equal(g.transformReference.scope,'external');assert.deepEqual(g.transformReference.externalContext.absoluteTransform.value,external.absoluteTransform);
});
export {dev5,code,host,pkg,geo,plain};

import {writeFile} from 'node:fs/promises';
import {built,zipWriter,readStoredZip,paint,imageBytes} from './resource-harness.mjs';
function clean(h,id){assert.equal(h.timers.size,0);assert.equal(h.pageListeners.size,0);assert(!h.listeners.has('stylechange'));assert.equal(h.messages.filter(m=>m.operationId===id&&m.type==='export-job-status'&&m.state!=='running').length,1);assert(!h.messages.some(m=>m.operationId===id&&['export-result','zip-export-result'].includes(m.type)));}
test('E3a: zero line size, null bounds, absent limits and singular/skew/reflection matrices remain source observations',async()=>{
 const h=host(r=>{r.children=[scene('line',{type:'LINE',width:10.125,height:0,absoluteBoundingBox:null,absoluteRenderBounds:null,relativeTransform:[[0,.5,1],[0,-1,2]],absoluteTransform:[[-1,.25,0],[0,0,0]],minWidth:null})];});
 const p=await pkg(h),g=geo(p,'line');assert.equal(g.properties.height.value,0);assert.equal(g.properties.absoluteBoundingBox.status,'captured');assert.equal(g.properties.absoluteBoundingBox.value,null);assert.equal(g.properties.absoluteRenderBounds.value,null);assert.equal(g.properties.minWidth.value,null);assert.equal(g.properties.maxWidth.status,'not-exposed');assert(!('value'in g.properties.maxWidth));assert.equal(p.nodes.line.sizing.vertical.value,0);
});
test('E3a: unverified containers retain detached context with an explicit warning',async()=>{
 const h=host(r=>{r.parent=scene('section',{type:'SECTION',absoluteTransform:[[1,0,4],[0,1,5]]});});const p=await pkg(h),g=geo(p);assert.equal(g.transformReference.status,'unresolved');assert.equal(g.transformReference.reason,'unverified-container-type');assert.equal(g.transformReference.parent.nodeId,'section');assert(p.diagnostics.some(d=>d.code==='SOURCE_GEOMETRY_CONTEXT_UNRESOLVED'));
});
for(const mode of ['getter','nan','matrix-shape','accessor','toJSON','cycle','undefined-parent'])test(`E3a: unsafe ${mode} capture blocks once, cleans up and retries`,async()=>{
 const h=host(()=>{});let called=false;
 if(mode==='getter')Object.defineProperty(h.root,'absoluteRenderBounds',{configurable:true,get(){throw Error('unreadable');}});
 if(mode==='nan')h.root.width=NaN;
 if(mode==='matrix-shape')h.root.absoluteTransform=[[1,0],[0,1]];
 if(mode==='accessor')h.root.absoluteRenderBounds={x:0,y:0,width:10,get height(){called=true;return 5;}};
 if(mode==='toJSON')h.root.absoluteRenderBounds={x:0,y:0,width:10,height:5,toJSON(){called=true;return null;}};
 if(mode==='cycle'){const v={x:0,y:0,width:10,height:5};v.self=v;h.root.absoluteRenderBounds=v;}
 if(mode==='undefined-parent')h.root.parent=undefined;
 const id=h.request('generate-zip'),t=await h.terminal(id);assert.equal(t.code,'SOURCE_CAPTURE_FAILED');assert.equal(called,false);assert(t.diagnostics.some(d=>d.code==='SOURCE_GEOMETRY_CAPTURE_UNAVAILABLE'));clean(h,id);
 delete h.root.absoluteRenderBounds;delete h.root.absoluteTransform;h.root.width=640;h.root.parent=h.page;await h.invoke('generate-zip');
 if(mode==='getter'&&process.env.EXPORTER_E3A_BROWSER_MESSAGES_OUTPUT){h.root.width=640.125;const success=await h.invoke('generate-zip');const p=await pkg(h);await writeFile(process.env.EXPORTER_E3A_BROWSER_MESSAGES_OUTPUT,JSON.stringify({failure:t,success,diagnostics:p.diagnostics.filter(d=>d.code==='SOURCE_GEOMETRY_PROJECTION_DIFFERENCE')},null,2)+'\n');}
});
for(const mode of ['value','status','path','parent','reference','ancestry','truncated','scope','conversion','target','canvas','unsafe'])test(`E3a: corrupt generated ${mode} evidence cannot publish`,async()=>{
 const h=host(()=>{}),validate=h.context.validateGeometryCaptures;
 h.context.validateGeometryCaptures=(nodes,id,canvas)=>{const g=nodes.root.extensions.figma.geometryCapture;
 if(mode==='value')g.properties.width.value+=1;if(mode==='status')g.properties.width.status='unavailable';if(mode==='path')g.properties.width.sourcePath='/wrong';if(mode==='parent')g.source.parent.value={nodeId:'wrong',nodeType:'PAGE'};
 if(mode==='reference')g.transformReference.parent.nodeId='wrong';if(mode==='ancestry')g.transformReference.ancestors[0].nodeId='wrong';if(mode==='truncated')g.transformReference.ancestors=[];if(mode==='scope')g.transformReference.scope='exported';if(mode==='conversion')g.legacyProjection[0].value={};if(mode==='target')nodes.root.bounds.absolute.width=123;
 if(mode==='canvas')canvas.width=1;if(mode==='unsafe')g.bad=NaN;return validate(nodes,id,canvas);};
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'INVALID_SOURCE_CAPTURE');clean(h,id);h.context.validateGeometryCaptures=validate;await h.invoke('generate-zip');
});
for(const phase of ['onImage','onPreview'])for(const change of ['geometry','external-transform','reparent'])test(`E3a: ${change} during ${phase} rejects publication and permits retry`,async()=>{
 const external=scene('external',{parent:null,absoluteTransform:[[1,0,5],[0,1,6]]});let once=true;
 const h=runtime(code,'full',{configureRoot:r=>{r.parent=external;r.absoluteTransform=[[1,0,1],[0,1,2]];},[phase]:r=>{if(!once)return;once=false;if(change==='geometry')r.absoluteTransform[0][2]+=.125;if(change==='external-transform')external.absoluteTransform[0][2]+=.25;if(change==='reparent')r.parent=scene('new-parent',{parent:null,absoluteTransform:[[1,0,5],[0,1,6]]});}});
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'SOURCE_CHANGED');clean(h,id);await h.invoke('generate-zip');
});
test('E3a: values detach before awaits; every geometry property and shared ancestor is read once per traversal',async()=>{
 const h=host(()=>{}),counts={},fields=['width','height','x','y','rotation','relativeTransform','absoluteTransform','absoluteBoundingBox','absoluteRenderBounds','minWidth','maxWidth','minHeight','maxHeight'];
 const values={width:640.125,height:480.875,x:10,y:20,rotation:0,relativeTransform:[[1,0,10],[0,1,20]],absoluteTransform:[[1,0,10],[0,1,20]],absoluteBoundingBox:{x:10,y:20,width:640.125,height:480.875},absoluteRenderBounds:null,minWidth:null,maxWidth:null,minHeight:null,maxHeight:null};
 let capturing=false;const capture=h.context.captureExportSource;h.context.captureExportSource=(...args)=>{capturing=true;try{return capture(...args);}finally{capturing=false;}};
 let parentReads=0,externalReads=0;const external=scene('ext',{parent:h.page});Object.defineProperty(external,'absoluteTransform',{get(){externalReads++;return [[1,0,0],[0,1,0]];}});Object.defineProperty(h.root,'parent',{get(){parentReads++;return external;}});
 for(const f of fields)Object.defineProperty(h.root,f,{get(){if(capturing)counts[f]=(counts[f]??0)+1;return values[f];}});
 const p=await pkg(h);assert.equal(h.context.sourceTraversals,2);for(const f of fields)assert.equal(counts[f],2,f);assert.equal(parentReads,2);assert.equal(externalReads,2);
 const snapshot=geo(p).properties.absoluteTransform.value;values.absoluteTransform[0][2]=99;assert.equal(snapshot[0][2],10);
});
test('E3a: JSON and real ZIP preserve identical geometry; dev.5 projections/resources/previews remain equivalent',async()=>{
 const configureRoot=r=>{r.children=[scene('image',{type:'RECTANGLE',fills:[paint('IMAGE',{imageHash:'a'.repeat(40),scaleMode:'CROP',imageTransform:[[1,0,0],[0,1,0]]})]}),scene('vector',{type:'VECTOR'})];};
 const old=runtime(dev5,'empty',{configureRoot}),now=runtime(code,'empty',{configureRoot});const a=await pkg(old),b=await pkg(now);
 for(const id of Object.keys(a.nodes)){const n=plain(b.nodes[id]);delete n.extensions.figma.geometryCapture;delete n.extensions.figma.layoutCapture;delete n.extensions.figma.fieldCapture;delete n.extensions.figma.textCapture;delete n.extensions.figma.backgroundCapture;delete n.extensions.figma.textCapture;delete n.extensions.figma.fontCapture;delete n.extensions.figma.fontRequirementsCapture;assert.deepEqual(n,a.nodes[id]);}
 for(const key of ['canvas','assets','editableFields','fontRequirements'])assert.deepEqual(a[key],b[key]);
 const oz=await old.invoke('generate-zip'),nz=await now.invoke('generate-zip');assert.deepEqual(oz.files.filter(f=>f.path.startsWith('assets/')||f.path==='preview.png'||f.path==='assets.json'),nz.files.filter(f=>f.path.startsWith('assets/')||f.path==='preview.png'||f.path==='assets.json'));
 const writer=zipWriter(built.ui),bytes=writer.buildZip(nz.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))),members=readStoredZip(bytes),external=JSON.parse(new TextDecoder().decode(members.get('template.json')));
 for(const id of Object.keys(b.nodes))assert.deepEqual(geo(b,id),geo(external,id));
 for(const prefix of ['image:bytes:','image:size:','svg:export:','fonts'])assert.equal(now.calls.filter(c=>c.startsWith(prefix)).length,old.calls.filter(c=>c.startsWith(prefix)).length);
 if(process.env.EXPORTER_E3A_ZIP_OUTPUT)await writeFile(process.env.EXPORTER_E3A_ZIP_OUTPUT,bytes);
 if(process.env.EXPORTER_E3A_EXAMPLES_OUTPUT)await writeFile(process.env.EXPORTER_E3A_EXAMPLES_OUTPUT,JSON.stringify([{kind:'geometry-supported',package:b}],null,2)+'\n');
 if(process.env.EXPORTER_E3A_COMPATIBILITY_OUTPUT)await writeFile(process.env.EXPORTER_E3A_COMPATIBILITY_OUTPUT,JSON.stringify({producerBefore:a.source.pluginVersion,producerAfter:b.source.pluginVersion,existingNodeProjectionsEqual:true,appearanceAndResourceEvidenceEqual:true,exactResourceAndPreviewBytesEqual:true,oldCalls:old.calls,newCalls:now.calls},null,2)+'\n');
});
test('E3a: ZIP cannot serialize divergent geometry evidence',async()=>{
 const h=host(()=>{}),validate=h.context.validateSerializedResources;h.context.validateSerializedResources=(p,e,...args)=>{e.nodes.root.extensions.figma.geometryCapture.properties.width.value++;return validate(p,e,...args);};
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'RESOURCE_SERIALIZATION_FAILED');clean(h,id);h.context.validateSerializedResources=validate;await h.invoke('generate-zip');
});
