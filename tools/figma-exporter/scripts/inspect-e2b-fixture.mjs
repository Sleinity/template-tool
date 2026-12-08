// Explicitly supplied fixture only. No Figma, renderer, reference or SDK admission writes.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {unzipSync} from 'fflate';
import {projectRoot,sha256} from './build-lib.mjs';
assert(process.argv[2],'Pass a retained directory containing source.zip and figma-source.json.');
const directory=path.resolve(process.argv[2]),archiveBytes=await readFile(path.join(directory,'source.zip')),archive=unzipSync(archiveBytes);
const pkg=JSON.parse(new TextDecoder().decode(archive['template.json'])),source=JSON.parse(await readFile(path.join(directory,'figma-source.json'),'utf8'));
assert.equal(pkg.source.pluginVersion,'0.6.2-dev.4');assert.equal(pkg.rootNodeId,source.rootId);
const identity=JSON.parse(await readFile(path.join(projectRoot,'dist-next/build-identity.json'),'utf8')),code=await readFile(path.join(projectRoot,'dist-next/code.js'),'utf8');
assert.equal(sha256(code),identity.files['code.js'].sha256);assert.equal(sha256(await readFile(path.join(projectRoot,'src/code.ts'))),identity.sources['src/code.ts']);
const startup=code.indexOf('const html = __html__;');assert(startup>0);
const context=vm.createContext({figma:{mixed:Symbol('mixed')}});vm.runInContext(code.slice(0,startup),context,{timeout:3000});
const embedded=structuredClone(pkg),resources=[];
for(const [id,asset] of Object.entries(embedded.assets)){
 const raw=archive[asset.path];assert(raw && raw.length);assert.equal(raw.length,asset.byteSize);
 asset.source='embedded';if(asset.type==='image')asset.dataUrl=`data:${asset.mimeType};base64,${Buffer.from(raw).toString('base64')}`;
 else {context.raw=raw;asset.svgString=vm.runInContext('resourceUtf8Decode(raw)',context);}
 resources.push({id,path:asset.path,bytes:raw.length,sha256:sha256(raw)});
}
context.pkg=embedded;vm.runInContext('validateResourceCapture(pkg)',context,{timeout:10000});
context.external=pkg;context.manifest=JSON.parse(new TextDecoder().decode(archive['assets.json'])).assets;
context.files=Object.entries(archive).map(([path,b])=>({path,b64:Buffer.from(b).toString('base64'),text:null}));
context.files.find(f=>f.path==='assets.json').text=new TextDecoder().decode(archive['assets.json']);
vm.runInContext('validateSerializedResources(pkg,external,manifest,files)',context,{timeout:10000});
const live=new Map(source.nodes.map(n=>[n.id,n]));assert.deepEqual([...live.keys()].sort(),Object.keys(pkg.nodes).sort());
for(const node of Object.values(pkg.nodes)){
 const n=live.get(node.id);assert.equal(n.type,node.type);assert.equal(n.name,node.name);assert.deepEqual(n.children,node.children);
 assert.deepEqual(n.absoluteBoundingBox,node.bounds.absolute);
 context.capture=node.extensions.figma.appearanceCapture;context.nodeId=node.id;vm.runInContext('validateAppearanceCapture(capture,nodeId)',context);
 for(const family of ['fills','strokes','effects']){
  const evidence=node.extensions.figma.appearanceCapture[family];
  if(family in n){assert.equal(evidence.status,'captured');assert.deepEqual(evidence.entries.map(e=>e.value),n[family]);}else assert.equal(evidence.status,'not-exposed');
 }
}
const report={producerVersion:pkg.source.pluginVersion,archive:{sha256:sha256(archiveBytes),bytes:archiveBytes.length},source:{fileKey:source.fileKey,pageId:source.pageId,rootId:source.rootId},checks:{resourceCapture:'passed',serializedClosure:'passed',appearanceAndSourceBounds:'passed'},resources,
 limitations:['Source readback is not an atomic export-time snapshot.','SDK normalization/admission must be checked separately; this inspection grants no admission or renderer support.','No pixel comparison, browser run or reference promotion.']};
await writeFile(path.join(directory,'inspection.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
