// Paired synthetic measurements. Not Figma-host responsiveness or source certification.
import assert from 'node:assert/strict';
import {sha256} from '../scripts/build-lib.mjs';
import {performance} from 'node:perf_hooks';
import {writeFile,readFile} from 'node:fs/promises';
import {runtime,scene,paint,solid,imageBytes,currentCode,appearanceHeavy,zipWriter,built} from './resource-harness.mjs';
const dev5Code=await readFile(new URL('../docs/evidence/e3a/before/dist-next/code.js',import.meta.url),'utf8');
const writer=zipWriter(built.ui),rows=[];
const cases=[{name:'geometry-fractional',n:100,geometry:true},{name:'geometry-nested-depth24',n:24,nested:true},...[10,100,1000].map(n=>({name:'ordinary-'+n,n})),...[10,100].map(n=>({name:'appearance-heavy-'+n,n,heavy:true})),
 {name:'repeated-resources',n:100,resources:true},{name:'repeated-paint-usages',n:100,resources:true,usages:true},{name:'distinct-resources',n:30,resources:true,distinct:true},{name:'large-resource-2MiB',n:1,resources:true,large:true},{name:'large-svg-200KiB',n:1,resources:true,svg:true}];
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
for(const c of cases)for(const action of c.resources?['generate','generate-zip']:['generate']){
 const samples={dev5:[],dev6:[]};let counts;
 for(let trial=0;trial<6;trial++){
  const pair={};
  for(const label of trial%2?['dev6','dev5']:['dev5','dev6']){
   const payload=c.large?Uint8Array.from({length:2*1024*1024},(_,i)=>i%251):imageBytes;
   const h=runtime(label==='dev5'?dev5Code:currentCode,'empty',{observeTraversal:true,configureRoot:r=>{
    r.children=Array.from({length:c.n},(_,i)=>{
     const n=scene('child:'+i,{type:'RECTANGLE',fills:[solid()]});if(c.heavy)appearanceHeavy(n);
     if(c.svg){n.type='VECTOR';n.exportAsync=async()=>new TextEncoder().encode('<svg viewBox="0 0 24 24"><title>'+ 'x'.repeat(200*1024) +'</title></svg>');return n;}
     if(c.geometry){n.x=10.125;n.y=20.875;n.absoluteTransform=[[.99,.1,10.125],[-.1,.99,20.875]];n.absoluteRenderBounds={x:5.125,y:15.875,width:110.25,height:60.75};n.minWidth=80.125;n.maxWidth=400.875;}
     if(c.nested)n.type=i%2?'GROUP':'BOOLEAN_OPERATION';
     if(c.resources)n.fills=[paint('IMAGE',{imageHash:c.distinct?i.toString(16).padStart(8,'0')+'a'.repeat(32):'a'.repeat(40),scaleMode:'FILL'})];if(c.usages){n.fills.push({...n.fills[0],visible:false},{...n.fills[0],opacity:0});n.strokes=[{...n.fills[0],scaleMode:'FIT'}];}return n;
    });
    if(c.nested){const children=r.children;for(let i=0;i<children.length-1;i++)children[i].children=[children[i+1]];r.children=[children[0]];}
   }});
   if(c.resources)h.figma.getImageByHash=key=>{h.calls.push('image:lookup:'+key);return {getBytesAsync:async()=>{h.calls.push('image:bytes:'+key);return c.distinct?Uint8Array.from([...payload,parseInt(key.slice(0,8),16)]):payload;},getSizeAsync:async()=>{h.calls.push('image:size:'+key);return {width:640,height:480};}};};
   let scans=0,bindings=0,captureMs=0,digestMs=0,digestCalls=0,tracking=false;const getterReads={};
   function watch(n){for(const key of ['width','height','x','y','rotation','relativeTransform','absoluteTransform','absoluteBoundingBox','absoluteRenderBounds','minWidth','maxWidth','minHeight','maxHeight','parent']){const d=Object.getOwnPropertyDescriptor(n,key);if(d&&'value'in d)Object.defineProperty(n,key,{configurable:true,get(){if(tracking)getterReads[n.id+'/'+key]=(getterReads[n.id+'/'+key]??0)+1;return d.value;}});}for(const child of n.children??[])watch(child);}
   watch(h.root);
   h.figma.root.findAll=()=>{scans++;throw Error('No scans');};h.figma.variables=new Proxy({},{get(){bindings++;throw Error('No bindings');}});
   const capture=h.context.captureExportSource;h.context.captureExportSource=(...a)=>{const t=performance.now();tracking=true;try{return capture(...a);}finally{tracking=false;captureMs+=performance.now()-t;}};
   if(h.context.resourceDigest){const digest=h.context.resourceDigest;h.context.resourceDigest=b=>{const t=performance.now();try{return digest(b);}finally{digestMs+=performance.now()-t;digestCalls++;}};}
   const heapBefore=process.memoryUsage().heapUsed,t=performance.now(),result=await h.invoke(action);await h.terminal(result.operationId);const totalMs=performance.now()-t,heapAfter=process.memoryUsage().heapUsed;
   const p=JSON.parse(action==='generate'?result.packageJson:result.files.find(f=>f.path==='template.json').text),s=performance.now(),json=JSON.stringify(p),serializationMs=performance.now()-s;
   let zipBytes=null,zipSerializationMs=null;
   if(action==='generate-zip'){const t=performance.now();zipBytes=writer.buildZip(result.files.map(f=>({path:f.path,data:f.b64==null?writer.strToU8(f.text??''):writer.b64ToU8(f.b64)}))).length;zipSerializationMs=performance.now()-t;}
   assert.equal(h.context.sourceTraversals,2);assert.equal(scans,0);assert.equal(bindings,0);assert.equal(h.calls.filter(x=>x==='fonts').length,1);
   pair[label]={bytes:h.calls.filter(x=>x.startsWith('image:bytes:')).length,size:h.calls.filter(x=>x.startsWith('image:size:')).length,svg:h.calls.filter(x=>x.startsWith('svg:export:')).length,font:1,geometryGetterReads:Object.values(getterReads).reduce((a,b)=>a+b,0),maxReadsPerCapturedProperty:Math.max(0,...Object.values(getterReads))};counts=pair;if(label==='dev6')assert(pair[label].maxReadsPerCapturedProperty<=2);
   if(trial>0)samples[label].push({totalMs,captureMs,digestMs,digestCalls,serializationMs,compactBytes:Buffer.byteLength(json),zipBytes,zipSerializationMs,heapBefore,heapAfter,heapDelta:heapAfter-heapBefore});
  }
  assert.equal(pair.dev5.bytes,pair.dev6.bytes);assert.equal(pair.dev5.svg,pair.dev6.svg);assert(pair.dev6.size<=pair.dev5.size);
 }
 const medians=Object.fromEntries(Object.entries(samples).map(([label,v])=>[label,Object.fromEntries(Object.keys(v[0]).map(k=>[k,v[0][k]===null?null:median(v.map(x=>x[k]))]))]));
 rows.push({case:c.name,action,samples,medians,hostCalls:counts,sourceTraversals:2,bindingLookups:0,documentScans:0});
 console.log(c.name,action,JSON.stringify(medians));
}
const report={producerCodeHashes:{dev5:sha256(dev5Code),dev6:sha256(currentCode)},producerVersion:'0.6.2-dev.6',environment:{node:process.version,platform:process.platform,arch:process.arch},method:'Alternating paired Node-vm jobs; initialization excluded, one warm-up pair discarded, five samples each. Capture sums both traversals. Digest includes registration and producer validation. Serialization isolates JSON.stringify and actual stored-ZIP writer. Heap observations are process-wide before/after values, affected by GC; not peak memory. No real-host latency or fidelity certification.',rows};
assert(process.env.EXPORTER_E3A_PERFORMANCE_OUTPUT);await writeFile(process.env.EXPORTER_E3A_PERFORMANCE_OUTPUT,JSON.stringify(report,null,2)+'\n');
