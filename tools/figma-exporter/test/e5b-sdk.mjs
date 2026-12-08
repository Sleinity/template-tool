// Test-only access to actual SDK source; never a supported entry or import bypass.
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {projectRoot,sha256} from '../scripts/build-lib.mjs';
export const repo=path.resolve(projectRoot,'../..'),rcVersion='0.6.2-rc.2';
const exportsByFile={
 'packages/template-browser/src/enrichment/captureTemplatePackagePreview.ts':['createTemplatePackageCaptureOptions','captureTemplatePackagePreview','__testSourceCaptureOptions'],
 'packages/template-browser/src/export/pngExport.ts':['exportTemplatePackagePng'],
 'packages/template-core/src/bundle/loadTemplatePackageBundleSource.ts':['loadTemplatePackageBundleSource'],
 'packages/template-core/src/bundle/zipBundleReader.ts':['ZipBundleReader'],
 'packages/template-core/src/bundle/normalizeTemplatePackageBundle.ts':['normalizeTemplatePackageBundleTemplate'],
 'packages/template-core/src/bundle/sourceContract.ts':['validateTemplatePackageBundleSource'],
 'packages/template-core/src/validateTemplatePackage.ts':['validateTemplatePackage'],
 'packages/template-core/src/parseTemplatePackageV2.ts':['parseTemplatePackageV2'],
 'packages/template-core/src/scene/createCanonicalSceneGraph.ts':['createCanonicalSceneGraph'],
 'packages/template-core/src/resolved/createResolvedRenderTree.ts':['createResolvedRenderTree'],
 'packages/template-browser/src/import/runTemplatePackageImportPipelineV2.ts':['runTemplatePackageImportPipelineV2'],
 'packages/template-browser/src/session.ts':['createTemplateSessionV2','createTemplateFieldFamilySessionV2'],
 'packages/template-browser/src/importer.ts':['appendTemplateSourcesV2','mutateTemplateFamilyV2'],
 'packages/template-browser/src/persistence.ts':['InMemoryTemplateSessionRepositoryV2'],
};
export async function sdk({before=false}={}){
 const directory=await mkdtemp(path.join(tmpdir(),'exporter-rc-sdk-'));
 try{
  const entry=path.join(directory,'entry.ts');await writeFile(entry,Object.entries(exportsByFile).map(([file,names])=>`export {${names.join(',')}} from ${JSON.stringify(path.join(repo,file))};`).join('\n'));
  const baseline=before?JSON.parse(await readFile(path.join(projectRoot,'docs/evidence/e5b/before.json'),'utf8')).sdkFiles:null;
  const result=await build({root:repo,configFile:false,logLevel:'silent',plugins:[{name:'isolated-e5b-sdk-evidence',enforce:'pre',async load(id){const rel=path.relative(repo,id);let source=before&&baseline[rel]?await readFile(path.join(projectRoot,'docs/evidence/e5b/sdk-before',rel),'utf8'):null;if(rel==='packages/template-browser/src/enrichment/captureTemplatePackagePreview.ts'){source??=await readFile(id,'utf8');source+='\nexport const __testSourceCaptureOptions = typeof createSourceCaptureOptions === "function" ? createSourceCaptureOptions : createTemplatePackageCaptureOptions;\n';}return source;}}],resolve:{alias:{'@sleinity/template-core':path.join(repo,'packages/template-core/src')}},ssr:{noExternal:true},build:{ssr:entry,write:false,minify:false,rollupOptions:{output:{format:'es',inlineDynamicImports:true}}}});
  const code=result.output.find(v=>v.type==='chunk'&&v.isEntry).code,file=path.join(directory,'sdk.mjs');await writeFile(file,code);return {api:await import(pathToFileURL(file).href),bundleSha256:sha256(code)};
 }finally{await rm(directory,{recursive:true,force:true})}
}
export async function candidate(){const bytes=await readFile(path.join(projectRoot,'docs/evidence/e4d/field-candidate.zip')),members=unzipSync(bytes),raw=JSON.parse(strFromU8(members['template.json']));raw.source.pluginVersion=rcVersion;return {raw,zip:patchZip(members,raw),members,synthetic:true}}
export function patchZip(members,raw){return zipSync({...members,'template.json':strToU8(JSON.stringify(raw,null,2))},{level:0})}
export function sourcePackage(bytes){return JSON.parse(strFromU8(unzipSync(bytes)['template.json']))}
