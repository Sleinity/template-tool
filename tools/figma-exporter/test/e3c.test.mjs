import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile,writeFile} from 'node:fs/promises';
import {runtime,currentCode,scene,paint,built,zipWriter,readStoredZip} from './resource-harness.mjs';
const dev7=await readFile(new URL('../docs/evidence/e3c/before/dist-next/code.js',import.meta.url),'utf8');
const code=process.env.EXPORTER_E3C_BASELINE?dev7:currentCode;
const plain=v=>JSON.parse(JSON.stringify(v));
const solid=(opacity=1)=>paint('SOLID',{color:{r:.123456789,g:.5,b:.9},opacity});
function host(configureRoot,controls={}){return runtime(code,'empty',{observeTraversal:true,configureRoot,...controls});}
const packageOf=async h=>JSON.parse((await h.invoke('generate')).packageJson);
const bg=p=>p.nodes[p.rootNodeId].extensions.figma.backgroundCapture;
test('F08: root/page roles survive while translucent legacy duplication remains explicit',async()=>{
 const h=host(r=>{r.fills=[solid(.5)];});h.page.backgrounds=[solid(.25)];const p=await packageOf(h);assert.equal(p.canvas.background.a,.5);assert.equal(p.nodes.root.appearance.fills[0].opacity,.5);assert.equal(bg(p)?.rootPaints.capturePath,'/nodes/root/extensions/figma/appearanceCapture/fills');assert.equal(bg(p).legacyCanvas.sourceRole,'root-fill');assert.equal(bg(p).pageBackgrounds.entries[0].value.opacity,.25);
});
test('F08: page-background changes during preview invalidate even when root supplies canvas',async()=>{
 let h;h=host(undefined,{onPreview:()=>{h.page.backgrounds=[solid(.25)];}});const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'SOURCE_CHANGED');
});
test('F08: unreadable exposed page backgrounds block even when root supplies canvas',async()=>{
 const h=host();Object.defineProperty(h.page,'backgrounds',{configurable:true,get(){throw Error('unreadable page');}});const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'SOURCE_CAPTURE_FAILED');
});
function clean(h,id){assert.equal(h.timers.size,0);assert.equal(h.pageListeners.size,0);assert(!h.listeners.has('stylechange'));assert.equal(h.messages.filter(m=>m.operationId===id&&m.type==='export-job-status'&&m.state!=='running').length,1);assert(!h.messages.some(m=>m.operationId===id&&['export-result','zip-export-result'].includes(m.type)));}
for(const kind of ['opaque','translucent','transparent','hidden','empty','mixed','multiple','page-empty','page-absent'])test(`E3c: ${kind} preserves dev.7 canvas/root projections and explicit roles`,async()=>{
 const configure=r=>{if(kind==='opaque')r.fills=[solid()];if(kind==='translucent')r.fills=[solid(.5123456789)];if(kind==='transparent')r.fills=[solid(0)];if(kind==='hidden')r.fills=[{...solid(),visible:false}];if(['empty','page-empty','page-absent'].includes(kind))r.fills=[];if(kind==='multiple')r.fills=[paint('GRADIENT_LINEAR',{gradientStops:[{position:0,color:{r:0,g:0,b:0,a:1}},{position:1,color:{r:1,g:1,b:1,a:1}}],gradientTransform:[[1,0,0],[0,1,0]]}),solid(.25),solid(.75)];};
 const old=runtime(dev7,'empty',{configureRoot:configure}),now=host(configure);if(kind==='mixed'){old.root.fills=old.figma.mixed;now.root.fills=now.figma.mixed;}
 for(const h of [old,now]){h.page.backgrounds=[{...solid(),visible:false},solid(.125),solid(.75)];if(kind==='page-empty')h.page.backgrounds=[];if(kind==='page-absent')delete h.page.backgrounds;}
 const a=await packageOf(old),b=await packageOf(now),c=bg(b);assert.deepEqual(b.canvas,a.canvas);assert.deepEqual(b.nodes.root.appearance,a.nodes.root.appearance);assert.deepEqual(b.nodes.root.extensions.figma.appearanceCapture,a.nodes.root.extensions.figma.appearanceCapture);
 assert.equal(c.templateCanvasIntent.status,'unresolved');assert.equal(c.zipPreviewPolicy.alphaInterpretation,'unverified');assert.deepEqual(c.zipPreviewPolicy.settings,{format:'PNG',constraint:{type:'SCALE',value:1}});
 if(kind==='page-absent'){assert.equal(c.pageBackgrounds.status,'not-exposed');assert(!('entries'in c.pageBackgrounds));}else{assert.equal(c.pageBackgrounds.status,'captured');assert.equal(c.pageBackgrounds.entries.length,kind==='page-empty'?0:3);assert.deepEqual(c.pageBackgrounds.entries.map(e=>e.sourceIndex),kind==='page-empty'?[]:[0,1,2]);}
 if(kind==='transparent'){assert.equal(c.legacyCanvas.sourceRole,'root-fill');assert.equal(c.legacyCanvas.value.a,0);}if(['hidden','empty','mixed'].includes(kind)){assert.equal(c.legacyCanvas.sourceRole,'page-background');assert.equal(c.legacyCanvas.sourceIndex,1);}if(['page-empty','page-absent'].includes(kind))assert.equal(c.legacyCanvas.sourceRole,'none');
});
test('E3c: safely copied unrecognized metadata is partial and never extracts page resources',async()=>{
 const h=host();h.page.backgrounds=[paint('FUTURE',{data:{precision:.123456789,alias:{type:'VARIABLE_ALIAS',id:'v:1'}}}),{...solid(),futureInline:'retained'},paint('IMAGE',{imageHash:'not-exported',scaleMode:'FIT'})];const p=await packageOf(h),c=bg(p);assert.equal(c.pageBackgrounds.status,'partial');assert.equal(c.pageBackgrounds.entries[0].value.data.precision,.123456789);assert.equal(c.pageBackgrounds.entries[1].value.futureInline,'retained');assert(!('opacity'in c.pageBackgrounds.entries[0].value.data));assert(p.diagnostics.some(d=>d.code==='SOURCE_BACKGROUND_CAPTURE_PARTIAL'));assert(!h.calls.some(c=>c.startsWith('image:')));assert.deepEqual(p.assets,{});
});
for(const mode of ['getter','undefined','mixed','non-array','nan','accessor','toJSON','cycle','depth','array-hole','array-extra','missing-color','bad-color'])test(`E3c: unsafe page ${mode} blocks once before extraction and corrected retry succeeds`,async()=>{
 const h=host();let invoked=false;let raw=[solid()];
 if(mode==='undefined')raw=undefined;if(mode==='mixed')raw=h.figma.mixed;if(mode==='non-array')raw={};if(mode==='nan')raw[0].color.r=NaN;
 if(mode==='accessor')raw[0].color={r:0,g:0,get b(){invoked=true;return 0;}};
 if(mode==='toJSON')raw[0].toJSON=()=>{invoked=true;return {};};if(mode==='cycle')raw[0].self=raw[0];
 if(mode==='depth'){let n=raw[0];for(let i=0;i<34;i++){n.extra={};n=n.extra;}}
 if(mode==='array-hole')raw=new Array(1);if(mode==='array-extra')raw.extra=true;if(mode==='missing-color')delete raw[0].color;if(mode==='bad-color')raw[0].color={r:0,g:0};
 if(mode==='getter')Object.defineProperty(h.page,'backgrounds',{configurable:true,get(){throw Error('page unavailable');}});else h.page.backgrounds=raw;
 const id=h.request('generate-zip'),failure=await h.terminal(id);assert.equal(failure.code,'SOURCE_CAPTURE_FAILED');assert(failure.diagnostics.some(d=>d.code==='SOURCE_BACKGROUND_CAPTURE_UNAVAILABLE'));assert.equal(invoked,false);assert(!h.calls.some(c=>c==='fonts'||c==='preview'||c.startsWith('image:')||c.startsWith('svg:')));clean(h,id);
 Object.defineProperty(h.page,'backgrounds',{configurable:true,writable:true,value:[solid(.125)]});const success=await h.invoke('generate-zip');
 if(mode==='getter'&&process.env.EXPORTER_E3C_BROWSER_MESSAGES_OUTPUT){const p=await packageOf(h);await writeFile(process.env.EXPORTER_E3C_BROWSER_MESSAGES_OUTPUT,JSON.stringify({failure,success,diagnostics:p.diagnostics.filter(d=>d.code.startsWith('SOURCE_BACKGROUND_'))},null,2)+'\n');}
});
for(const mode of ['schema','source','page-id','role','status','index','notes','entry-status','path','selection','value','conversion','preview','intent','duplicate'])test(`E3c: invalid generated ${mode} background evidence fails and retries`,async()=>{
 const h=host();h.page.backgrounds=[solid(.25)];const validate=h.context.validateBackgroundCapture;
 h.context.validateBackgroundCapture=(nodes,id,...args)=>{const c=nodes[id].extensions.figma.backgroundCapture;
 if(mode==='schema')c.schemaVersion='wrong';if(mode==='source')c.source.rootNodeId='wrong';if(mode==='page-id')c.source.pageId='wrong';if(mode==='role')c.rootPaints.role='canvas';if(mode==='status')c.pageBackgrounds.status='unavailable';if(mode==='index')c.pageBackgrounds.entries[0].sourceIndex=1;if(mode==='notes')c.pageBackgrounds.entries[0].notes=[{path:'bad',reason:'bad'}];if(mode==='entry-status')c.pageBackgrounds.entries[0].status='partial';if(mode==='path')c.rootPaints.capturePath='/wrong';if(mode==='selection')c.legacyCanvas.sourceRole='page-background';if(mode==='value')c.legacyCanvas.value.a=.234;if(mode==='conversion')c.legacyCanvas.notes=[];if(mode==='preview')c.zipPreviewPolicy.settings.contentsOnly=true;if(mode==='intent')c.templateCanvasIntent.status='transparent';if(mode==='duplicate')nodes.extra={...nodes[id],id:'extra',extensions:{figma:{...nodes[id].extensions.figma}}};return validate(nodes,id,...args);};
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'INVALID_SOURCE_CAPTURE');clean(h,id);h.context.validateBackgroundCapture=validate;await h.invoke('generate-zip');
});
for(const phase of ['onImage','onPreview'])for(const change of ['page','root'])test(`E3c: ${change} changes during ${phase} cancel publication and retry`,async()=>{
 let h,once=true;h=runtime(code,'full',{[phase]:r=>{if(!once)return;once=false;if(change==='page')h.page.backgrounds=[solid(.25)];else r.fills[0].opacity=.25;}});const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'SOURCE_CHANGED');clean(h,id);await h.invoke('generate-zip');
});
test('E3c: read page once per traversal, detached values, root-only metadata and exact preview policy',async()=>{
 const h=host(r=>{r.children=[scene('child',{type:'RECTANGLE'})];});const values=[solid(.123456789)];let reads=0;Object.defineProperty(h.page,'backgrounds',{get(){reads++;return values;}});
 const p=await packageOf(h);assert.equal(reads,2);assert.equal(h.context.sourceTraversals,2);assert.equal(h.calls.filter(c=>c==='preview').length,0);assert.equal(p.nodes.child.extensions.figma.backgroundCapture,undefined);values[0].color.r=.75;assert.equal(bg(p).pageBackgrounds.entries[0].value.color.r,.123456789);
 const requests=[],original=h.root.exportAsync;h.root.exportAsync=async settings=>{requests.push(plain(settings));return original(settings);};await h.invoke('generate-zip');assert.equal(reads,4);assert.deepEqual(requests,[{format:'PNG',constraint:{type:'SCALE',value:1}}]);assert.equal(h.calls.filter(c=>c==='preview').length,1);
});
test('E3c: JSON/ZIP evidence, dev.7 projections, resources, preview and request settings match',async()=>{
 const configure=r=>{r.fills=[solid(.5123456789)];r.children=[scene('media',{type:'RECTANGLE',fills:[paint('IMAGE',{imageHash:'a'.repeat(40),scaleMode:'CROP',imageTransform:[[1,0,0],[0,1,0]]})]}),scene('vector',{type:'VECTOR'})];};const old=runtime(dev7,'empty',{configureRoot:configure}),now=host(configure);
 for(const h of [old,now])h.page.backgrounds=[solid(.125)];const a=await packageOf(old),b=await packageOf(now);for(const id of Object.keys(a.nodes)){const n=plain(b.nodes[id]);delete n.extensions.figma.fieldCapture;delete n.extensions.figma.textCapture;delete n.extensions.figma.backgroundCapture;delete n.extensions.figma.textCapture;delete n.extensions.figma.fontCapture;delete n.extensions.figma.fontRequirementsCapture;assert.deepEqual(n,a.nodes[id]);}
 for(const key of ['canvas','assets','editableFields','fontRequirements'])assert.deepEqual(a[key],b[key]);assert.deepEqual(b.diagnostics.filter(d=>!d.code.startsWith('SOURCE_BACKGROUND_')),a.diagnostics);
 const oz=await old.invoke('generate-zip'),nz=await now.invoke('generate-zip');assert.deepEqual(oz.files.filter(f=>f.path!=='template.json'),nz.files.filter(f=>f.path!=='template.json'));for(const prefix of ['image:bytes:','image:size:','svg:export:','fonts','preview'])assert.equal(now.calls.filter(c=>c.startsWith(prefix)).length,old.calls.filter(c=>c.startsWith(prefix)).length);
 const writer=zipWriter(built.ui),bytes=writer.buildZip(nz.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))),members=readStoredZip(bytes),external=JSON.parse(new TextDecoder().decode(members.get('template.json')));assert.deepEqual(bg(b),bg(external));
 if(process.env.EXPORTER_E3C_ZIP_OUTPUT)await writeFile(process.env.EXPORTER_E3C_ZIP_OUTPUT,bytes);
 if(process.env.EXPORTER_E3C_EXAMPLES_OUTPUT)await writeFile(process.env.EXPORTER_E3C_EXAMPLES_OUTPUT,JSON.stringify([{kind:'background-supported',package:b}],null,2)+'\n');
 if(process.env.EXPORTER_E3C_COMPATIBILITY_OUTPUT)await writeFile(process.env.EXPORTER_E3C_COMPATIBILITY_OUTPUT,JSON.stringify({producerBefore:a.source.pluginVersion,producerAfter:b.source.pluginVersion,existingProjectionsEqual:true,allEarlierCaptureEvidenceEqual:true,exactResourcesPreviewAndManifestEqual:true,oldCalls:old.calls,newCalls:now.calls},null,2)+'\n');
});
test('E3c: ZIP background evidence drift fails serialization and retries',async()=>{
 const h=host(),validate=h.context.validateSerializedResources;h.context.validateSerializedResources=(p,e,...a)=>{e.nodes.root.extensions.figma.backgroundCapture.zipPreviewPolicy.alphaInterpretation='verified';return validate(p,e,...a);};const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'RESOURCE_SERIALIZATION_FAILED');clean(h,id);h.context.validateSerializedResources=validate;await h.invoke('generate-zip');
});
