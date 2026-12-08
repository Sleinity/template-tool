import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile,writeFile} from 'node:fs/promises';
import {runtime,scene,currentCode,built,paint,zipWriter,readStoredZip} from './resource-harness.mjs';
const dev6=await readFile(new URL('../docs/evidence/e3b/before/dist-next/code.js',import.meta.url),'utf8');
const code=process.env.EXPORTER_E3B_BASELINE?dev6:currentCode;
const plain=v=>JSON.parse(JSON.stringify(v));
const layout=(p,id='root')=>p.nodes[id].extensions.figma.layoutCapture;
const packageOf=async h=>JSON.parse((await h.invoke('generate')).packageJson);
function wrapped(r){Object.assign(r,{layoutMode:'HORIZONTAL',layoutWrap:'WRAP',primaryAxisSizingMode:'FIXED',counterAxisSizingMode:'FIXED',primaryAxisAlignItems:'MIN',counterAxisAlignItems:'CENTER',counterAxisAlignContent:'SPACE_BETWEEN',paddingLeft:1.125,paddingRight:2.25,paddingTop:3.375,paddingBottom:4.5,itemSpacing:-2.125,counterAxisSpacing:9.875,itemReverseZIndex:true,strokesIncludedInLayout:true});r.children=[scene('child',{type:'RECTANGLE',layoutPositioning:'AUTO',layoutGrow:0,layoutAlign:'INHERIT',constraints:{horizontal:'MIN',vertical:'STRETCH'}})];}
function grid(r){Object.assign(r,{layoutMode:'GRID',gridRowCount:2,gridColumnCount:3,gridRowGap:1.125,gridColumnGap:2.25,gridRowSizes:[{type:'FIXED',value:30.125},{type:'HUG'}],gridColumnSizes:[{type:'FLEX'},{type:'FLEX',value:2.125},{type:'FIXED',value:40.25}],gridAutoTracks:'NONE',gridItemsPositioning:'MANUAL'});r.children=[scene('cell',{type:'RECTANGLE',layoutPositioning:'AUTO',gridRowAnchorIndex:0,gridColumnAnchorIndex:1,gridRowSpan:2,gridColumnSpan:1,gridChildHorizontalAlign:'AUTO',gridChildVerticalAlign:'CENTER'})];}
function host(configureRoot=wrapped,controls={}){return runtime(code,'empty',{observeTraversal:true,configureRoot,...controls});}
test('F09: ordered GRID tracks and optional track values survive capture',()=>{const h=host(grid),p=plain(h.context.captureExportSource(h.root)),c=layout(p);assert.deepEqual(c?.properties.gridColumnSizes.value,h.root.gridColumnSizes);assert.equal(c.properties.gridRowSizes.value[1].type,'HUG');assert(!('value'in c.properties.gridColumnSizes.value[0]));});
test('F09: GRID child anchors, spans and alignment retain parent context',()=>{const h=host(grid),p=plain(h.context.captureExportSource(h.root)),c=layout(p,'cell');assert.equal(c?.properties.gridRowSpan.value,2);assert.equal(c.properties.gridColumnAnchorIndex.value,1);assert.equal(c.parentContext.nodeId,'root');assert.equal(c.parentContext.scope,'exported');});
test('F09: wrapped alignment and signed fractional spacing remain exact evidence',async()=>{const p=await packageOf(host());assert.equal(layout(p)?.properties.counterAxisAlignContent.value,'SPACE_BETWEEN');assert.equal(layout(p).properties.itemSpacing.value,-2.125);assert.equal(layout(p).properties.counterAxisSpacing.value,9.875);});
test('F09: reverse stacking and strokes included in layout are preserved and diagnosed',async()=>{const p=await packageOf(host()),c=layout(p);assert.equal(c?.properties.itemReverseZIndex.value,true);assert.equal(c.properties.strokesIncludedInLayout.value,true);assert(p.diagnostics.some(d=>d.code==='SOURCE_LAYOUT_PROJECTION_LIMITATION'));});
test('F09: GRID blocks publication before resources, fonts or preview',async()=>{const h=host(grid),id=h.request('generate-zip'),t=await h.terminal(id);assert.equal(t.code,'UNSUPPORTED_SOURCE_LAYOUT');assert.equal(h.calls.filter(c=>c==='fonts'||c==='preview'||c.startsWith('image:')||c.startsWith('svg:')).length,0);assert(!h.messages.some(m=>['export-result','zip-export-result'].includes(m.type)));});
export {wrapped,grid};

function clean(h,id){assert.equal(h.timers.size,0);assert.equal(h.pageListeners.size,0);assert(!h.listeners.has('stylechange'));assert.equal(h.messages.filter(m=>m.operationId===id&&m.type==='export-job-status'&&m.state!=='running').length,1);assert(!h.messages.some(m=>m.operationId===id&&['export-result','zip-export-result'].includes(m.type)));}
for(const action of ['generate','generate-zip'])test(`E3b: ${action} collects root, nested and hidden GRID failures and retries after correction`,async()=>{
 const h=host(r=>{grid(r);const nested=scene('nested');grid(nested);nested.children[0].id='nested-cell';nested.visible=false;r.children.push(nested);});
 const id=h.request(action),t=await h.terminal(id);assert.equal(t.code,'UNSUPPORTED_SOURCE_LAYOUT');assert.equal(h.context.sourceTraversals,1);assert.deepEqual(t.diagnostics.map(d=>d.nodeId),['root','nested']);assert(t.diagnostics.every(d=>d.details.layoutCapture.properties.layoutMode.value==='GRID'));assert.equal(h.calls.filter(c=>c==='fonts'||c==='preview'||c.startsWith('image:')||c.startsWith('svg:')).length,0);clean(h,id);
 h.root.layoutMode='HORIZONTAL';h.root.children[1].layoutMode='VERTICAL';await h.invoke(action);
 if(action==='generate-zip'&&process.env.EXPORTER_E3B_BROWSER_MESSAGES_OUTPUT){wrapped(h.root);for(const child of h.root.children)child.parent=h.root;h.root.itemSpacing=2.125;const success=await h.invoke('generate-zip'),p=await packageOf(h);await writeFile(process.env.EXPORTER_E3B_BROWSER_MESSAGES_OUTPUT,JSON.stringify({failure:t,success,diagnostics:p.diagnostics.filter(d=>d.code==='SOURCE_LAYOUT_PROJECTION_LIMITATION')},null,2)+'\n');}
 if(process.env.EXPORTER_E3B_BLOCKED_OUTPUT)await writeFile(process.env.EXPORTER_E3B_BLOCKED_OUTPUT,JSON.stringify({failure:t,firstTraversalCount:1,resourceFontPreviewCalls:0,scope:'Mock host; no artifact; corrected retry succeeded'},null,2)+'\n');
});
test('E3b: unrecognized source mode blocks; external GRID alone does not block standalone root',async()=>{
 const h=host(r=>{r.layoutMode='FUTURE_GRID';});const id=h.request('generate');assert.equal((await h.terminal(id)).code,'UNSUPPORTED_SOURCE_LAYOUT');clean(h,id);
 const external=scene('external');grid(external);external.parent=null;const s=host(r=>{r.parent=external;});const p=await packageOf(s);assert.equal(layout(p).parentContext.scope,'external');assert.equal(layout(p).parentContext.layoutMode.value,'GRID');assert.equal(p.nodes.root.positioning,'ROOT');assert.equal(layout(p).properties.gridRowAnchorIndex.status,'not-exposed');
});
test('E3b: absent, inactive and captured values stay distinct; inactive getters are never read',async()=>{
 let read=0;const h=host(r=>{r.itemSpacing=0;r.layoutWrap='NO_WRAP';Object.defineProperty(r,'gridRowSizes',{get(){read++;throw Error('inactive');}});Object.defineProperty(r,'counterAxisAlignContent',{get(){read++;throw Error('inactive');}});});
 const p=await packageOf(h),c=layout(p);assert.equal(read,0);assert.equal(c.properties.layoutMode.value,'NONE');assert.equal(c.properties.itemSpacing.value,0);assert.equal(c.properties.layoutGrow.status,'not-exposed');assert.equal(c.properties.gridRowSizes.status,'not-applicable');assert.equal(c.properties.counterAxisAlignContent.status,'not-applicable');assert(!('value'in c.properties.gridRowSizes));
});
test('E3b: documented nullable counter-axis spacing is retained without inventing a number',async()=>{
 const h=host(r=>{wrapped(r);r.counterAxisSpacing=null;}),p=await packageOf(h);assert.equal(layout(p).properties.counterAxisSpacing.status,'captured');assert.equal(layout(p).properties.counterAxisSpacing.value,null);assert.equal(p.nodes.root.extensions.figma.counterAxisSpacing,null);
});
for(const alignment of ['SPACE_EVENLY','SPACE_AROUND'])test(`E3b: pinned ${alignment} alignment retains the existing projection`,async()=>{
 const configure=r=>{wrapped(r);r.primaryAxisAlignItems=alignment;};const a=await packageOf(runtime(dev6,'empty',{configureRoot:configure})),b=await packageOf(host(configure));assert.equal(layout(b).properties.primaryAxisAlignItems.value,alignment);assert.deepEqual(b.nodes.root.layout,a.nodes.root.layout);
});
for(const mode of ['getter','nan','constraints','accessor','toJSON','cycle','depth','symbol','undefined','track','track-count'])test(`E3b: unsafe ${mode} source fails once without artifact and corrected retry succeeds`,async()=>{
 const h=host(),n=h.root;let invoked=false;
 if(mode==='getter')Object.defineProperty(n,'counterAxisAlignContent',{configurable:true,get(){throw Error('blocked getter');}});
 if(mode==='nan')n.itemSpacing=NaN;
 if(mode==='constraints')n.children[0].constraints={horizontal:'MIN'};
 if(mode==='accessor')n.children[0].constraints={horizontal:'MIN',get vertical(){invoked=true;return 'MIN';}};
 if(mode==='toJSON')n.children[0].constraints={horizontal:'MIN',vertical:'MIN',toJSON(){invoked=true;return {};}};
 if(mode==='cycle'){n.children[0].constraints.self=n.children[0].constraints;}
 if(mode==='depth'){let q={};n.children[0].constraints=q;for(let i=0;i<34;i++){q.next={};q=q.next;}}
 if(mode==='symbol')n.layoutGrow=Symbol('bad');
 if(mode==='undefined')n.layoutGrow=undefined;
 if(mode==='track'||mode==='track-count'){grid(n);if(mode==='track')n.gridColumnSizes[0]={type:'FIXED'};else n.gridColumnCount=4;}
 const id=h.request('generate-zip'),failure=await h.terminal(id);assert.equal(failure.code,'SOURCE_CAPTURE_FAILED');assert(failure.diagnostics.some(d=>d.code==='SOURCE_LAYOUT_CAPTURE_UNAVAILABLE'));assert.equal(invoked,false);clean(h,id);
 delete n.counterAxisAlignContent;delete n.layoutGrow;wrapped(n);for(const child of n.children)child.parent=n;await h.invoke('generate-zip');
 if(mode==='getter'&&process.env.EXPORTER_E3B_BROWSER_MESSAGES_OUTPUT){const file=process.env.EXPORTER_E3B_BROWSER_MESSAGES_OUTPUT,messages=JSON.parse(await readFile(file,'utf8'));messages.captureFailure=failure;await writeFile(file,JSON.stringify(messages,null,2)+'\n');}
});
for(const mode of ['value','status','path','source','parent','scope','truncated','limit','projection','raw','track'])test(`E3b: corrupted generated ${mode} evidence fails INVALID_SOURCE_CAPTURE`,async()=>{
 const h=host(),validate=h.context.validateLayoutCaptures;
 h.context.validateLayoutCaptures=(nodes,id)=>{const c=nodes.root.extensions.figma.layoutCapture;
 if(mode==='value')c.properties.paddingTop.value++;if(mode==='status')c.properties.layoutMode.status='unavailable';if(mode==='path')c.properties.layoutMode.sourcePath='/bad';if(mode==='source')c.source.nodeId='wrong';if(mode==='parent')c.parentContext.nodeId='wrong';if(mode==='scope')c.parentContext.scope='exported';if(mode==='truncated')delete c.properties.gridRowCount;if(mode==='limit')c.projectionLimits=[];if(mode==='projection')nodes.root.layout.gap++;if(mode==='raw')nodes.root.extensions.figma.itemSpacing++;if(mode==='track')c.properties.gridRowSizes={sourcePath:'/figma/nodes/root/gridRowSizes',status:'captured',value:[{type:'FLEX'}]};return validate(nodes,id);};
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'INVALID_SOURCE_CAPTURE');clean(h,id);h.context.validateLayoutCaptures=validate;await h.invoke('generate-zip');
});
for(const phase of ['onImage','onPreview'])for(const change of ['layout','parent','grid'])test(`E3b: ${change} during ${phase} rejects stale publication`,async()=>{
 const external=scene('external',{parent:null});let once=true;
 const h=runtime(code,'full',{configureRoot:r=>{r.parent=external;r.layoutWrap='WRAP';r.counterAxisAlignContent='AUTO';},[phase]:r=>{if(!once)return;once=false;if(change==='layout')r.counterAxisAlignContent='SPACE_BETWEEN';if(change==='parent')external.layoutMode='HORIZONTAL';if(change==='grid')r.layoutMode='GRID';}});
 const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'SOURCE_CHANGED');clean(h,id);if(change==='grid')h.root.layoutMode='VERTICAL';await h.invoke('generate-zip');
});
test('E3b: detached capture and cached layout/actual-parent properties are read once per traversal',async()=>{
 const h=host(),counts={},external=scene('external',{parent:null}),constraint=h.root.children[0].constraints;h.root.parent=external;let capturing=false;
 const cap=h.context.captureExportSource;h.context.captureExportSource=(...a)=>{capturing=true;try{return cap(...a);}finally{capturing=false;}};
 // const bindings are lexical in the compiled main; obtain only the named inventory for instrumentation.
 h.context.inventory=Array.from((await import('node:vm')).default.runInContext('LAYOUT_PROPERTIES',h.context));
 function instrument(n){for(const key of h.context.inventory){const d=Object.getOwnPropertyDescriptor(n,key);if(d&&'value'in d)Object.defineProperty(n,key,{get(){if(capturing)counts[n.id+'/'+key]=(counts[n.id+'/'+key]??0)+1;return d.value;}});}for(const c of n.children??[])instrument(c);}
 instrument(h.root);instrument(external);const p=await packageOf(h);assert.equal(h.context.sourceTraversals,2);assert(Object.keys(counts).length>20);for(const [key,n]of Object.entries(counts))assert.equal(n,2,key);constraint.vertical='MAX';assert.equal(layout(p,'child').properties.constraints.value.vertical,'STRETCH');
});
test('E3b: JSON/ZIP evidence and all dev.6 projections, resource/preview bytes remain equivalent',async()=>{
 const configure=r=>{wrapped(r);r.itemSpacing=2.125;r.children.push(scene('media',{type:'RECTANGLE',fills:[paint('IMAGE',{imageHash:'a'.repeat(40),scaleMode:'CROP',imageTransform:[[1,0,0],[0,1,0]]})]}),scene('vector',{type:'VECTOR'}));};
 const old=runtime(dev6,'empty',{configureRoot:configure}),now=host(configure),a=await packageOf(old),b=await packageOf(now);
 for(const id of Object.keys(a.nodes)){const n=plain(b.nodes[id]);delete n.extensions.figma.layoutCapture;delete n.extensions.figma.fieldCapture;delete n.extensions.figma.textCapture;delete n.extensions.figma.backgroundCapture;delete n.extensions.figma.textCapture;delete n.extensions.figma.fontCapture;delete n.extensions.figma.fontRequirementsCapture;assert.deepEqual(n,a.nodes[id]);}
 for(const key of ['canvas','assets','editableFields','fontRequirements'])assert.deepEqual(a[key],b[key]);
 assert.deepEqual(b.diagnostics.filter(d=>d.code!=='SOURCE_LAYOUT_PROJECTION_LIMITATION'&&!d.code.startsWith('SOURCE_BACKGROUND_')),a.diagnostics);
 const oz=await old.invoke('generate-zip'),nz=await now.invoke('generate-zip');assert.deepEqual(oz.files.filter(f=>f.path!=='template.json'),nz.files.filter(f=>f.path!=='template.json'));
 const writer=zipWriter(built.ui),bytes=writer.buildZip(nz.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))),members=readStoredZip(bytes),external=JSON.parse(new TextDecoder().decode(members.get('template.json')));
 for(const id of Object.keys(b.nodes))assert.deepEqual(layout(b,id),layout(external,id));
 for(const prefix of ['image:bytes:','image:size:','svg:export:','fonts'])assert.equal(now.calls.filter(c=>c.startsWith(prefix)).length,old.calls.filter(c=>c.startsWith(prefix)).length);
 if(process.env.EXPORTER_E3B_ZIP_OUTPUT)await writeFile(process.env.EXPORTER_E3B_ZIP_OUTPUT,bytes);
 if(process.env.EXPORTER_E3B_EXAMPLES_OUTPUT)await writeFile(process.env.EXPORTER_E3B_EXAMPLES_OUTPUT,JSON.stringify([{kind:'layout-supported',package:b}],null,2)+'\n');
 if(process.env.EXPORTER_E3B_COMPATIBILITY_OUTPUT)await writeFile(process.env.EXPORTER_E3B_COMPATIBILITY_OUTPUT,JSON.stringify({producerBefore:a.source.pluginVersion,producerAfter:b.source.pluginVersion,existingNodeProjectionsEqual:true,geometryAppearanceResourceEvidenceEqual:true,exactResourceAndPreviewBytesEqual:true,oldCalls:old.calls,newCalls:now.calls},null,2)+'\n');
});
test('E3b: assembly enforces GRID policy even if initial gate is bypassed',async()=>{
 const h=host(grid),gate=h.context.assertExportLayoutSupported;let calls=0;h.context.assertExportLayoutSupported=nodes=>{if(++calls===1)return;return gate(nodes);};const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'UNSUPPORTED_SOURCE_LAYOUT');assert(!h.calls.some(c=>c==='fonts'||c==='preview'||c.startsWith('image:')||c.startsWith('svg:')));clean(h,id);
});
test('E3b: ZIP layout evidence drift fails serialization and retries',async()=>{
 const h=host(),validate=h.context.validateSerializedResources;h.context.validateSerializedResources=(p,e,...a)=>{e.nodes.root.extensions.figma.layoutCapture.properties.itemSpacing.value++;return validate(p,e,...a);};const id=h.request('generate-zip');assert.equal((await h.terminal(id)).code,'RESOURCE_SERIALIZATION_FAILED');clean(h,id);h.context.validateSerializedResources=validate;await h.invoke('generate-zip');
});
test('E3b: retained E3a geometry replays preserve the known strict constraint conflicts',async()=>{
 const examples=[];
 for(const [stage,directory]of [['baseline','baseline-c3ac56ab8158'],['edited','edited-58bba587a900'],['resized','resized-preparation']]){
  const source=JSON.parse(await readFile(new URL(`../docs/evidence/e3a-live/${directory}/figma-source.json`,import.meta.url),'utf8'));
  const configure=r=>{const nodes=new Map(source.nodes.map(n=>[n.id,scene(n.id,{...n,children:[]})]));for(const n of source.nodes){const node=nodes.get(n.id);node.children=n.children.map(id=>nodes.get(id));if(nodes.has(n.parentId))node.parent=nodes.get(n.parentId);}const replacement=nodes.get(source.rootId);Object.assign(r,replacement);for(const n of nodes.values())if(n.parent===replacement)n.parent=r;};
  const a=await packageOf(runtime(dev6,'empty',{configureRoot:configure})),b=await packageOf(host(configure));
  for(const id of Object.keys(a.nodes)){assert.deepEqual(a.nodes[id].sizing,b.nodes[id].sizing);assert.deepEqual(a.nodes[id].extensions.figma.geometryCapture,b.nodes[id].extensions.figma.geometryCapture);}
  const child=b.nodes['1315:32'];assert.equal(child.sizing.vertical.value,stage==='baseline'?79:stage==='edited'?113:131);assert.equal(child.sizing.vertical.max,stage==='baseline'?91:92);examples.push({kind:'replayed-e3a-'+stage,package:b});
 }
 if(process.env.EXPORTER_E3B_GEOMETRY_REPLAYS_OUTPUT)await writeFile(process.env.EXPORTER_E3B_GEOMETRY_REPLAYS_OUTPUT,JSON.stringify(examples,null,2)+'\n');
});
