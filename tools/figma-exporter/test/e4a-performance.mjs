// Paired synthetic measurements. Not Figma-host responsiveness or source certification.
import assert from 'node:assert/strict';
import {sha256} from '../scripts/build-lib.mjs';
import vm from 'node:vm';
import {performance} from 'node:perf_hooks';
import {writeFile,readFile} from 'node:fs/promises';
import {runtime,scene,paint,solid,imageBytes,currentCode,appearanceHeavy,zipWriter,built} from './resource-harness.mjs';
const dev8Code=await readFile(new URL('../docs/evidence/e4a/before/dist-next/code.js',import.meta.url),'utf8');
const writer=zipWriter(built.ui),rows=[];
const cases=[{name:'ordinary-10',n:10},{name:'ordinary-1000',n:1000},{name:'text-shared-100',n:100,text:true},{name:'text-shared-1000',n:1000,text:true},{name:'text-distinct-30',n:30,text:true,distinctFaces:true},{name:'text-mixed-100',n:100,text:true,mixed:true},{name:'repeated-resources',n:100,resources:true}];
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
for(const c of cases)for(const action of c.resources?['generate','generate-zip']:['generate']){
 const samples={dev8:[],dev9:[]};let counts;
 for(let trial=0;trial<6;trial++){
  const pair={};
  for(const label of trial%2?['dev9','dev8']:['dev8','dev9']){
   const payload=c.large?Uint8Array.from({length:2*1024*1024},(_,i)=>i%251):imageBytes;
   const h=runtime(label==='dev8'?dev8Code:currentCode,'empty',{observeTraversal:true,configureRoot:r=>{
    r.children=Array.from({length:c.n},(_,i)=>{
     const n=scene('child:'+i,{type:'RECTANGLE',fills:[solid()]});if(c.text)Object.assign(n,{type:'TEXT',name:'field:text:t'+i,characters:'Hello café 😀',fontName:{family:c.distinctFaces?'Example '+i:'Example',style:'Book'},fontWeight:350,fontSize:20,lineHeight:{unit:'AUTO'},letterSpacing:{unit:'PIXELS',value:0},textDecoration:'NONE',textCase:'ORIGINAL',leadingTrim:'NONE',textAlignHorizontal:'LEFT',textAlignVertical:'TOP',textAutoResize:'HEIGHT',paragraphSpacing:0,hasMissingFont:false,getStyledTextSegments(){const base={fontName:this.fontName,fontWeight:350,fontSize:20,lineHeight:this.lineHeight,letterSpacing:this.letterSpacing,textDecoration:'NONE',textCase:'ORIGINAL'};return c.mixed?[{...base,start:0,end:6},{...base,start:6,end:this.characters.length,fontWeight:375}]:[{...base,start:0,end:this.characters.length}]}});if(c.heavy)appearanceHeavy(n);if(c.wrapped)Object.assign(n,{layoutMode:'HORIZONTAL',layoutWrap:'WRAP',counterAxisAlignContent:'SPACE_BETWEEN',counterAxisSpacing:5.125,itemSpacing:-2.125,itemReverseZIndex:true,strokesIncludedInLayout:true});
     if(c.svg){n.type='VECTOR';n.exportAsync=async()=>new TextEncoder().encode('<svg viewBox="0 0 24 24"><title>'+ 'x'.repeat(200*1024) +'</title></svg>');return n;}
     if(c.geometry){n.x=10.125;n.y=20.875;n.absoluteTransform=[[.99,.1,10.125],[-.1,.99,20.875]];n.absoluteRenderBounds={x:5.125,y:15.875,width:110.25,height:60.75};n.minWidth=80.125;n.maxWidth=400.875;}
     if(c.nested)n.type=i%2?'GROUP':'BOOLEAN_OPERATION';
     if(c.resources)n.fills=[paint('IMAGE',{imageHash:c.distinct?i.toString(16).padStart(8,'0')+'a'.repeat(32):'a'.repeat(40),scaleMode:'FILL'})];if(c.usages){n.fills.push({...n.fills[0],visible:false},{...n.fills[0],opacity:0});n.strokes=[{...n.fills[0],scaleMode:'FIT'}];}return n;
    });
    if(c.nested){const children=r.children;for(let i=0;i<children.length-1;i++)children[i].children=[children[i+1]];r.children=[children[0]];}
   }});
   if(c.background){h.page.backgrounds=c.background==='ordered'?[{...solid(),visible:false},solid(),{...solid(),opacity:0}]:[solid()];if(c.background==='page')h.root.fills=[];else h.root.fills[0].opacity=.5123456789;}
   let pageReads=0;const pageValues=h.page.backgrounds;Object.defineProperty(h.page,'backgrounds',{get(){pageReads++;return pageValues;}});
   if(c.resources)h.figma.getImageByHash=key=>{h.calls.push('image:lookup:'+key);return {getBytesAsync:async()=>{h.calls.push('image:bytes:'+key);return c.distinct?Uint8Array.from([...payload,parseInt(key.slice(0,8),16)]):payload;},getSizeAsync:async()=>{h.calls.push('image:size:'+key);return {width:640,height:480};}};};
   let validationMs=0;for(const name of ['validateGeometryCaptures','validateAppearanceCapture','validateLayoutCaptures','validateResourceCapture','validateBackgroundCapture','validateFontCaptures','validateFontRequirementsCapture'])if(h.context[name]){const validate=h.context[name];h.context[name]=(...a)=>{const t=performance.now();try{return validate(...a);}finally{validationMs+=performance.now()-t;}};}
   let scans=0,bindings=0,captureMs=0,digestMs=0,digestCalls=0,tracking=false;const getterReads={};
   const layoutKeys=vm.runInContext('LAYOUT_PROPERTIES',h.context);
   let segmentCalls=0;function watch(n){if(n.getStyledTextSegments){const original=n.getStyledTextSegments;n.getStyledTextSegments=function(...a){segmentCalls++;const was=tracking;tracking=false;try{return original.apply(this,a)}finally{tracking=was}}}for(const key of new Set(['width','height','x','y','rotation','relativeTransform','absoluteTransform','absoluteBoundingBox','absoluteRenderBounds','minWidth','maxWidth','minHeight','maxHeight','parent','fontName','fontWeight','hasMissingFont',...layoutKeys])){const d=Object.getOwnPropertyDescriptor(n,key);if(d&&'value'in d)Object.defineProperty(n,key,{configurable:true,get(){if(tracking)getterReads[n.id+'/'+key]=(getterReads[n.id+'/'+key]??0)+1;return d.value;}});}for(const child of n.children??[])watch(child);}
   watch(h.root);
   h.figma.loadFontAsync=()=>{throw Error('No loading')};h.figma.root.findAll=()=>{scans++;throw Error('No scans');};h.figma.variables=new Proxy({},{get(){bindings++;throw Error('No bindings');}});
   const capture=h.context.captureExportSource;h.context.captureExportSource=(...a)=>{const t=performance.now();tracking=true;try{return capture(...a);}finally{tracking=false;captureMs+=performance.now()-t;}};
   if(h.context.resourceDigest){const digest=h.context.resourceDigest;h.context.resourceDigest=b=>{const t=performance.now();try{return digest(b);}finally{digestMs+=performance.now()-t;digestCalls++;}};}
   const heapBefore=process.memoryUsage().heapUsed,t=performance.now(),result=await h.invoke(action);await h.terminal(result.operationId);const totalMs=performance.now()-t,heapAfter=process.memoryUsage().heapUsed;
   const p=JSON.parse(action==='generate'?result.packageJson:result.files.find(f=>f.path==='template.json').text),s=performance.now(),json=JSON.stringify(p),serializationMs=performance.now()-s;
   let zipBytes=null,zipSerializationMs=null;
   if(action==='generate-zip'){const t=performance.now();zipBytes=writer.buildZip(result.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))).length;zipSerializationMs=performance.now()-t;}
   assert.equal(h.context.sourceTraversals,2);assert.equal(scans,0);assert.equal(bindings,0);assert.equal(segmentCalls,c.text?c.n*2:0);assert.equal(h.calls.filter(x=>x==='fonts').length,1);if(label==='dev9'){assert.equal(pageReads,2);assert.equal(Object.values(p.nodes).filter(n=>n.extensions.figma.backgroundCapture).length,1);}
   pair[label]={bytes:h.calls.filter(x=>x.startsWith('image:bytes:')).length,size:h.calls.filter(x=>x.startsWith('image:size:')).length,svg:h.calls.filter(x=>x.startsWith('svg:export:')).length,font:1,segmentCalls,preview:h.calls.filter(x=>x==='preview').length,pageReads,geometryGetterReads:Object.values(getterReads).reduce((a,b)=>a+b,0),maxReadsPerCapturedProperty:Math.max(0,...Object.values(getterReads))};counts=pair;if(label==='dev9')assert(pair[label].maxReadsPerCapturedProperty<=2);
   if(trial>0)samples[label].push({totalMs,captureMs,validationMs,digestMs,digestCalls,serializationMs,compactBytes:Buffer.byteLength(json),zipBytes,zipSerializationMs,heapBefore,heapAfter,heapDelta:heapAfter-heapBefore});
  }
  assert.equal(pair.dev8.bytes,pair.dev9.bytes);assert.equal(pair.dev8.svg,pair.dev9.svg);assert.equal(pair.dev9.size,pair.dev8.size);assert.equal(pair.dev9.preview,pair.dev8.preview);
 }
 const medians=Object.fromEntries(Object.entries(samples).map(([label,v])=>[label,Object.fromEntries(Object.keys(v[0]).map(k=>[k,v[0][k]===null?null:median(v.map(x=>x[k]))]))]));
 rows.push({case:c.name,action,samples,medians,hostCalls:counts,sourceTraversals:2,bindingLookups:0,documentScans:0});
 console.log(c.name,action,JSON.stringify(medians));
}
const blockedSamples={dev8:[],dev9:[]};for(let trial=0;trial<6;trial++)for(const label of trial%2?['dev9','dev8']:['dev8','dev9']){const h=runtime(label==='dev8'?dev8Code:currentCode,'empty',{observeTraversal:true,configureRoot:r=>{r.layoutMode='GRID';Object.assign(r,{gridRowCount:1,gridColumnCount:2,gridRowSizes:[{type:'HUG'}],gridColumnSizes:[{type:'FLEX'},{type:'FIXED',value:40.125}],gridRowGap:1.125,gridColumnGap:2.125,gridAutoTracks:'NONE',gridItemsPositioning:'MANUAL'});}});const heapBefore=process.memoryUsage().heapUsed,t=performance.now(),id=h.request('generate-zip'),terminal=await h.terminal(id),totalMs=performance.now()-t;assert.equal(h.context.sourceTraversals,1);if(label==='dev9'||label==='dev8'){assert.equal(terminal.code,'UNSUPPORTED_SOURCE_LAYOUT');assert(!h.calls.some(c=>c==='fonts'||c==='preview'||c.startsWith('image:')||c.startsWith('svg:')));}if(trial)blockedSamples[label].push({totalMs,heapBefore,heapAfter:process.memoryUsage().heapUsed,sourceTraversals:h.context.sourceTraversals,fontCalls:h.calls.filter(c=>c==='fonts').length});}
const report={blockedGrid:{samples:blockedSamples,medians:Object.fromEntries(Object.entries(blockedSamples).map(([label,v])=>[label,{totalMs:median(v.map(x=>x.totalMs)),sourceTraversals:v[0].sourceTraversals,fontCalls:v[0].fontCalls}]))},producerCodeHashes:{dev8:sha256(dev8Code),dev9:sha256(currentCode)},producerVersion:'0.6.2-dev.9',environment:{node:process.version,platform:process.platform,arch:process.arch},method:'Alternating paired Node-vm jobs; initialization excluded, one warm-up pair discarded, five samples each. Capture sums both traversals. Validation sums explicit validator calls and is also included in capture/total; do not add timings together. Digest includes registration and producer validation. Serialization isolates JSON.stringify and actual stored-ZIP writer. Heap observations are process-wide before/after values, affected by GC; not peak memory. No real-host latency or fidelity certification.',rows};
assert(process.env.EXPORTER_E4A_PERFORMANCE_OUTPUT);await writeFile(process.env.EXPORTER_E4A_PERFORMANCE_OUTPUT,JSON.stringify(report,null,2)+'\n');
