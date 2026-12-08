// Test-only API response completion for the separate full query. Never used by production.
export function richTextSegment(node,segment){
 return {fontStyle:/italic/i.test(segment.fontName?.style??'')?'ITALIC':'REGULAR',textDecorationStyle:null,textDecorationOffset:null,textDecorationThickness:null,textDecorationColor:null,textDecorationSkipInk:null,fills:Array.isArray(node.fills)?node.fills:[],textStyleId:'',fillStyleId:'',listOptions:{type:'NONE'},listSpacing:0,indentation:0,paragraphIndent:0,paragraphSpacing:0,textWrapStyle:'AUTO',hyperlink:null,openTypeFeatures:{},textStyleOverrides:[],...segment,characters:segment.characters??node.characters.slice(segment.start,segment.end)};
}
export function installRichTextMock(node){
 let current;const wrap=method=>function(fields,...args){const result=method.call(this,fields,...args);return fields?.includes('fills')&&Array.isArray(result)?result.map(s=>s&&typeof s==='object'?richTextSegment(this,s):s):result};
 current=wrap(node.getStyledTextSegments);Object.defineProperty(node,'getStyledTextSegments',{configurable:true,get(){return current},set(method){current=wrap(method)}});
}
