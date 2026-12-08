// Test-only synchronous profiling. Inclusive and exclusive timings are distinct.
import {performance} from 'node:perf_hooks';
import vm from 'node:vm';
export const validationNames=['validateFieldCapture','validateTextCaptures','validateFontCaptures','validateGeometryCaptures','validateLayoutCaptures','validateBackgroundCapture','validateAppearanceCapture','validateResourceCapture','validateFontRequirementsCapture','validateSerializedResources'];
export function observeRuntime(h,{json=false}={}){
 const stats={},stack=[];
 function wrap(target,key,name=key){const original=target[key];if(typeof original!=='function')return;target[key]=function(...args){const frame={children:0},start=performance.now();stack.push(frame);try{return original.apply(this,args)}finally{const elapsed=performance.now()-start;stack.pop();if(stack.length)stack.at(-1).children+=elapsed;const s=stats[name]??={calls:0,inclusiveMs:0,exclusiveMs:0};s.calls++;s.inclusiveMs+=elapsed;s.exclusiveMs+=elapsed-frame.children}};}
 for(const key of [...validationNames,'captureExportSource','serializeCapturedSource','validateCapturedSource','prepareExportSource','clonePreparedSource','validateAssembledPackage'])wrap(h.context,key);
 if(json){const api=vm.runInContext('JSON',h.context);for(const key of ['parse','stringify'])wrap(api,key,'JSON.'+key);}
 return stats;
}
