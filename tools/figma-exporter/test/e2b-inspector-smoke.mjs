// Exercises the receipt inspector using derived mock source values, never source certification.
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {unzipSync} from 'fflate';
const directory=await mkdtemp(path.join(tmpdir(),'e2b-inspector-'));
try {
 const bytes=await readFile('docs/evidence/e2b/synthetic-candidate.zip'),p=JSON.parse(new TextDecoder().decode(unzipSync(bytes)['template.json']));
 await writeFile(path.join(directory,'source.zip'),bytes);
 const source={fileKey:'test-file',pageId:'page',rootId:p.rootNodeId,sourceIdentity:'Derived mock source for inspector smoke only; no live-source verification',nodes:Object.values(p.nodes).map(n=>({id:n.id,type:n.type,name:n.name,children:n.children,absoluteBoundingBox:n.bounds.absolute,...Object.fromEntries(['fills','strokes','effects'].map(f=>[f,n.extensions.figma.appearanceCapture[f].entries.map(e=>e.value)]))}))};
 await writeFile(path.join(directory,'figma-source.json'),JSON.stringify(source));
 console.log(execFileSync(process.execPath,['scripts/inspect-e2b-fixture.mjs',directory],{encoding:'utf8'}));
} finally {await rm(directory,{recursive:true,force:true});}
