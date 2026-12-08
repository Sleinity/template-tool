// Local, read-only actual SDK intake. Reports never certify missing source/browser gates.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {unzipSync,strFromU8} from 'fflate';
import {sdk,rcVersion} from '../test/rc-sdk.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function assessRcInputs(inputs,{api}={}){
 if(inputs.schemaVersion!=='exporter-rc-inputs-v1'||inputs.producerVersion!==rcVersion||!Array.isArray(inputs.sources)||!Array.isArray(inputs.exports))throw Error('Invalid RC input manifest');
 api??=(await sdk()).api;const results=[],packages=new Map();
 for(const source of inputs.sources)for(const state of source.states){
  const supplied=inputs.exports.filter(v=>v.sourceId===source.id&&v.state===state),base={sourceId:source.id,state,expectedRootNodeId:source.rootNodeId,sourceUrl:source.sourceUrl};
  if(source.availability==='unavailable'){results.push({...base,status:'unavailable',reason:source.reason});continue;}
  if(!supplied.length){results.push({...base,status:'pending',reason:'Fresh RC export not supplied'});continue;}
  if(supplied.length!==1){results.push({...base,status:'failed',reason:'Duplicate source/state inputs'});continue;}
  const input=supplied[0];let imported;
  try{
   const bytes=await readFile(input.path),members=unzipSync(bytes),raw=JSON.parse(strFromU8(members['template.json'])),nodeId=new URL(input.sourceUrl).searchParams.get('node-id')?.replace(/-/g,':');
   if(raw.rootNodeId!==source.rootNodeId||nodeId!==source.rootNodeId||new URL(input.sourceUrl).pathname.split('/')[2]!==new URL(source.sourceUrl).pathname.split('/')[2])throw Error('Source URL/root identity mismatch');
   let ephemeralStorageCalls=0;
   imported=await api.runTemplatePackageImportPipelineV2({format:'zip',sourceId:source.id,sourceName:path.basename(input.path),buffer:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),fontRegistry:null,assetStorage:{async put(h,b,mime){ephemeralStorageCalls++;return {storageKey:'sha256:'+h,stableUrl:`data:${mime};base64,${Buffer.from(b).toString('base64')}`}}}});
   const capture=raw.nodes[raw.rootNodeId].extensions.figma.resourceCapture,resources=[];
   for(const [id,r]of Object.entries(capture.resources)){const payload=members[raw.assets[id]?.path];if(!payload||payload.length!==r.byteSize||hash(payload)!==r.digest)throw Error('Extracted resource payload/digest mismatch: '+id);resources.push({id,byteSize:payload.length,sha256:hash(payload)});}
   const synthetic=input.evidenceKind!=='real-figma-export';
   results.push({...base,path:path.resolve(input.path),status:imported.status==='ready'&&!synthetic?'source-package-valid':synthetic?'synthetic-only':'failed',claimedEvidenceKind:input.evidenceKind,sourceFidelityCertified:false,byteSize:bytes.length,zipSha256:hash(bytes),templateSha256:hash(members['template.json']),previewSha256:members['preview.png']?hash(members['preview.png']):null,producerVersion:raw.source?.pluginVersion,importStatus:imported.status,persistentWrites:0,ephemeralStorageCalls,resources,diagnostics:imported.importEvidence?.loadedSource?.diagnostics.map(d=>({code:d.code,severity:d.severity,path:d.path}))??[]});
   packages.set(source.id+':'+state,raw);
  }catch(error){results.push({...base,status:'failed',reason:error.message})}finally{imported?.dispose()}
 }
 const lifecycle=[],a=packages.get('now-hiring:baseline'),b=packages.get('now-hiring:edited'),c=packages.get('now-hiring:resized');
 if(a&&b&&c){const changed=a.nodes['987:6769']?.text?.characters!==b.nodes['987:6769']?.text?.characters,replaced=a.nodes['987:6763']?.image?.assetId!==b.nodes['987:6763']?.image?.assetId,stable=b.nodes['987:6763']?.image?.assetId===c.nodes['987:6763']?.image?.assetId; lifecycle.push({sourceId:'now-hiring',textChanged:changed,imageIdentityChanged:replaced,imageIdentityStableOnResize:stable,rootResized:c.canvas.width===1120&&c.canvas.height===1350,passed:changed&&replaced&&stable&&c.canvas.width===1120&&c.canvas.height===1350});}
 const pendingReasons=results.filter(r=>r.status!=='source-package-valid').map(r=>`${r.sourceId}/${r.state}: ${r.status}`);
 pendingReasons.push('Current-run exact-font four-surface repeat capture and source review required','Historical SDK renderer/scene/settlement gate required (exact Carrousel currently missing)','SDK candidate certification remains separate from intake validity');
 return {schemaVersion:'exporter-rc-intake-v1',producerVersion:rcVersion,certification:'NO-GO',results,lifecycle,pendingReasons,limitations:'Read-only SDK/package/resource checks. Submitted source labels are claims, not Figma-source authentication or visual/edit/resize/offline/PNG certification. No published SDK or approved reference changed.'};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){const args=process.argv.slice(2),get=k=>args[args.indexOf(k)+1];if(!args.includes('--inputs')||!args.includes('--output'))throw Error('Usage: node scripts/rc-admission.mjs --inputs <manifest.json> --output <report.json>');const report=await assessRcInputs(JSON.parse(await readFile(get('--inputs'),'utf8')));await writeFile(get('--output'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({certification:report.certification,results:report.results.map(r=>({sourceId:r.sourceId,state:r.state,status:r.status})),pendingReasons:report.pendingReasons},null,2));process.exitCode=1;}
