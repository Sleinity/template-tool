import {installRichTextMock} from './text-mock.mjs';
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
// Test-only mock Figma host; excluded from the plugin build.
import vm from 'node:vm';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {buildPlugin,projectRoot} from '../scripts/build-lib.mjs';
const temporary=await mkdtemp(path.join(tmpdir(),'e2b-build-'));
let built;
try {await buildPlugin({outDir:temporary});built={code:await readFile(path.join(temporary,'code.js'),'utf8'),ui:await readFile(path.join(temporary,'ui.html'),'utf8')};}
finally {await rm(temporary,{recursive:true,force:true});}
export const dev3Code=await readFile(path.join(projectRoot,'docs/evidence/e2b/before/dist-next/code.js'),'utf8');
export const currentCode=process.env.EXPORTER_E2B_BASELINE?dev3Code:built.code;
function paint(type, extra = {}) {return {type, opacity: 1, visible: true, blendMode: 'NORMAL', ...extra};}
const solid = () => paint('SOLID', {color: {r: .123456789, g: .5, b: .9}});
const imageBytes = new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,2,128,0,0,1,224]);
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0L24 24" stroke="black"/></svg>';
function scene(id, extra = {}) {
  return {id, name: id, type: 'FRAME', width: 100.25, height: 50.75,
    absoluteBoundingBox: {x: 10, y: 20, width: 100.25, height: 50.75},
    relativeTransform: [[1,0,10],[0,1,20]], rotation: 0,
    layoutMode: 'NONE', layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED',
    visible: true, opacity: 1, blendMode: 'PASS_THROUGH', clipsContent: false,
    fills: [], strokes: [], effects: [], children: [], cornerRadius: 0,
    isMask: false, maskType: 'ALPHA', removed: false, setRelaunchData() {},
    exportAsync: async settings => settings.format === 'SVG' ? new TextEncoder().encode(svg) : imageBytes,
    ...extra};
}
function fixture(kind) {
  const root = scene('root', {name: 'Fixture café 😀', width: 640, height: 480,
    absoluteBoundingBox: {x: 10,y: 20,width: 640,height: 480}, fills: [solid()]});
  if (kind === 'empty') return root;
  const t = scene('text', {type: 'TEXT', name: 'field:text:title', characters: 'Hello café 😀',
    fontName: {family: 'Example', style: 'Regular'}, fontWeight: 400, fontSize: 20,
    lineHeight: {unit: 'AUTO'}, letterSpacing: {value: 0, unit: 'PIXELS'}, textDecoration: 'NONE',
    textCase: 'ORIGINAL', leadingTrim: 'CAP_HEIGHT', textAlignHorizontal: 'LEFT',
    textAlignVertical: 'TOP', textAutoResize: 'HEIGHT', paragraphSpacing: 0,
    hasMissingFont: false, getStyledTextSegments() {return [{start: 0, end: this.characters.length,
      fontName: this.fontName, fontWeight: 400, fontSize: 20, lineHeight: this.lineHeight,
      letterSpacing: this.letterSpacing, textCase: 'ORIGINAL', textDecoration: 'NONE'}];}});
  const media = scene('image', {type: 'RECTANGLE', name: 'field:image:photo',
    fills: [paint('IMAGE', {imageHash: '0123456789abcdef0123456789abcdef01234567', scaleMode: 'CROP',
      imageTransform: [[.5,0,.25],[0,.5,.25]]})]});
  const v = scene('vector', {type: 'VECTOR', name: 'Arrow', fills: [solid()],
    strokes: [solid()], strokeWeight: 3.2, strokeAlign: 'CENTER'});
  const gradient = scene('gradient', {type: 'RECTANGLE', fills: [solid(), paint('GRADIENT_LINEAR', {
    gradientStops: [{position: 0,color: {r: 1,g: 0,b: 0,a: .5}}, {position: 1,color: {r: 0,g: 0,b: 1,a: 1}}],
    gradientTransform: [[1,0,0],[0,1,0]], opacity: .5})]});
  root.layoutMode = 'VERTICAL'; root.itemSpacing = 8;
  root.children = kind === 'media-failure' ? [media] : [t, media, v, gradient];
  return root;
}

function runtime(js, kind = 'full', controls = {}) {
  const root = fixture(kind); const messages = []; const listeners = new Map(); const storage = new Map();
  controls.configureRoot?.(root);
  const calls = []; const sizeCounts = new Map(); const nodeRelaunch = [];
  const pageListeners = new Map(); const timers = new Map(); let timerSequence = 0; let requestSequence = 0;
  const page = {id: 'page', type:'PAGE', parent:{id:'doc',type:'DOCUMENT',parent:null}, selection: [root], backgrounds: [], on: (type, callback) => pageListeners.set(type, callback),
    off: (type, callback) => {if (pageListeners.get(type) === callback) pageListeners.delete(type);}};
  const nodes = new Map();
  function index(n, parent=page) {
    if(n.type==='TEXT'&&controls.richTextDefaults!==false)installRichTextMock(n);
    if(!Object.hasOwn(n,'parent'))n.parent=parent;
    nodes.set(n.id, n);
    const originalExport = n.exportAsync;
    n.exportAsync = async settings => {
      if (settings.format === 'SVG') {
        calls.push('svg:export:' + n.id); await controls.onSvgExport?.(root, n);
      } else {
        calls.push('preview'); await controls.onPreview?.(root);
        if (Object.hasOwn(controls, 'previewResult')) return controls.previewResult;
      }
      return originalExport(settings);
    };
    n.setRelaunchData = data => {nodeRelaunch.push({id: n.id, data}); calls.push('relaunch:' + n.id);};
    for (const child of n.children) index(child,n);
  }
  index(root);
  const rootRelaunch = []; const shown = [];
  const plain = value => JSON.parse(JSON.stringify(value));
  const figma = {mixed: Symbol('mixed'), fileKey: 'test-file',
    root: {id: 'doc', setRelaunchData: data => rootRelaunch.push(plain(data))},
    currentPage: page,
    showUI: (html, options) => shown.push({html,options: plain(options)}),
    ui: {postMessage: message => messages.push(JSON.parse(JSON.stringify(message))), resize() {}},
    on: (name, callback) => listeners.set(name, callback),
    off: (name, callback) => {if (listeners.get(name) === callback) listeners.delete(name);}, notify() {},
    listAvailableFontsAsync: async () => {calls.push('fonts'); await controls.onFonts?.(root); return [{fontName: {family: 'Example', style: 'Regular'}}];},
    getNodeByIdAsync: async id => {calls.push('svg:lookup:' + id); await controls.onSvgLookup?.(root, id); return nodes.get(id) ?? null;},
    getImageByHash: hash => {
      calls.push('image:lookup:' + hash);
      return kind === 'media-failure' ? null : {
        getBytesAsync: async () => {calls.push('image:bytes:' + hash); await controls.onImage?.(root, hash); return imageBytes;},
        getSizeAsync: async () => {
          calls.push('image:size:' + hash); const count = (sizeCounts.get(hash) || 0) + 1; sizeCounts.set(hash, count);
          await controls.onSize?.(root, hash, count); return {width: 640,height: 480};
        },
      };
    },
    clientStorage: {setAsync: async (key,value) => storage.set(key,value),
      getAsync: async key => storage.get(key)},
  };
  class FixedDate extends Date {
    constructor(...args) {super(...(args.length ? args : ['2026-10-22T12:00:00.000Z']));}
    static now() {return 1792670400000;}
  }
  class ObservedDecoder extends TextDecoder {decode(...args) {calls.push('convert:svg'); return super.decode(...args);}}
  const context = vm.createContext({figma, __html__: built.ui, Date: FixedDate,
    setTimeout: (callback, ms) => {const id = ++timerSequence; timers.set(id, {callback, ms}); return id;},
    clearTimeout: id => timers.delete(id),
    console, TextDecoder: ObservedDecoder, TextEncoder, btoa: data => {calls.push('convert:base64'); return Buffer.from(data, 'binary').toString('base64');}});
  vm.runInContext(js, context, {timeout: 3000});
  if (controls.observeTraversal) {
    vm.runInContext('globalThis.sourceTraversals = 0; const beforeTraverse = traverseNodeTree; traverseNodeTree = function(...args) { globalThis.sourceTraversals++; return beforeTraverse(...args); };', context);
  }
  function request(id, params = {}, overrides = {}) {
    const operationId = 'test:' + (++requestSequence);
    figma.ui.onmessage({type: 'action', id, params, operationId, rootNodeId: root.id, inputRevision: 0, ...overrides});
    return operationId;
  }
  async function waitFor(predicate) {
    for (let attempts = 0; attempts < 200; attempts++) {
      const result = predicate(); if (result) return result;
      await new Promise(resolve => setImmediate(resolve));
    }
    throw new Error('Mocked export did not reach expected state');
  }
  async function invoke(id, params = {}) {
    const before = messages.length;
    const operationId = request(id, params);
    const expected = id === 'generate-zip' ? 'zip-export-result' : 'export-result';
    for (let attempts = 0; attempts < 100; attempts++) {
      const result = messages.slice(before).find(m => m.type === expected);
      if (result) return result;
      const failure = messages.slice(before).find(m => m.type === 'export-job-status' && m.operationId === operationId && ['failed','cancelled'].includes(m.state));
      if (failure) throw new Error(failure.code + ': ' + failure.message);
      await new Promise(resolve => setImmediate(resolve));
    }
    throw new Error('Mocked exporter did not produce ' + expected);
  }
  return {figma, root, page, pageListeners, listeners, timers, context, messages, shown, rootRelaunch, nodeRelaunch, calls, invoke, request, waitFor,
    terminal: operationId => waitFor(() => messages.find(m => m.type === 'export-job-status' && m.operationId === operationId && m.state !== 'running'))};
}
export {runtime,scene,paint,solid,imageBytes,svg,built};

function zipWriter(ui) {
  const start = ui.indexOf(';(function()'); const end = ui.indexOf('// ── SVG icon snippets', start);
  assert(start >= 0 && end > start);
  const window = {};
  vm.runInNewContext(ui.slice(start, end), {window, TextEncoder,
    atob: s => Buffer.from(s, 'base64').toString('binary')}, {timeout: 3000});
  return window;
}
function readStoredZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = new Map(); let offset = 0;
  while (view.getUint32(offset, true) === 0x04034b50) {
    assert.equal(view.getUint16(offset + 8, true), 0);
    const size = view.getUint32(offset + 18, true); const nameSize = view.getUint16(offset + 26, true);
    const extraSize = view.getUint16(offset + 28, true);
    const name = new TextDecoder().decode(bytes.slice(offset + 30, offset + 30 + nameSize));
    const dataStart = offset + 30 + nameSize + extraSize; const data = bytes.slice(dataStart, dataStart + size);
    assert.equal(crc32(data), view.getUint32(offset + 14, true)); entries.set(name, data);
    offset = dataStart + size;
  }
  assert.equal(view.getUint32(offset, true), 0x02014b50);
  const eocd = bytes.length - 22; assert.equal(view.getUint32(eocd, true), 0x06054b50);
  assert.equal(view.getUint16(eocd + 10, true), entries.size);
  assert.equal(view.getUint32(eocd + 16, true), offset);
  return entries;
}

export {zipWriter,readStoredZip};

const rgba = () => ({r: .123456789012, g: .234567890123, b: .345678901234, a: .456789012345, colorSpace: 'DISPLAY_P3'});
const transform = () => [[.5123456789, -.123456789, .345678901], [.234567891, .678901234, -.0987654321]];
const gradientPaint = type => paint(type, {gradientTransform: transform(), gradientStops: [
  {position: .1234567890123, color: rgba(), boundVariables: {color: {type: 'VARIABLE_ALIAS', id: 'VariableID:alias'}}},
  {position: .8765432109876, color: rgba()}]});
function appearanceHeavy(root) {
  root.fills = [solid(), ...['GRADIENT_LINEAR', 'GRADIENT_RADIAL', 'GRADIENT_ANGULAR', 'GRADIENT_DIAMOND'].map(gradientPaint),
    paint('IMAGE', {imageHash: '0123456789abcdef0123456789abcdef01234567', scaleMode: 'CROP', imageTransform: transform(), scalingFactor: .5123456789, rotation: 12.3456789,
      filters: {exposure: .1, contrast: -.2, saturation: .3, temperature: -.4, tint: .5, highlights: -.6, shadows: .7}}),
    paint('VIDEO', {videoHash: 'retained-hash-no-video-bytes', scaleMode: 'FIT', videoTransform: transform(), scalingFactor: .7, rotation: 13, filters: {exposure: .123}}),
    paint('PATTERN', {sourceNodeId: 'source:123', tileType: 'RECTANGULAR', scalingFactor: .7, spacing: {x: .123456789, y: 2}, horizontalAlignment: 'CENTER'}),
    paint('SHADER', {id: 'shader:123', properties: {uNumber: .123456789, uColor: rgba()}, propertyMetadata: {uNumber: {label: 'Number'}}})];
  root.fills[0].color.colorSpace = 'DISPLAY_P3';
  root.fills[0].boundVariables = {color: {type: 'VARIABLE_ALIAS', id: 'VariableID:unchanged'}};
  root.fills[1].visible = false; root.fills[2].opacity = 0;
  root.strokes = ['GRADIENT_RADIAL', 'GRADIENT_ANGULAR', 'GRADIENT_DIAMOND'].map(gradientPaint);
  root.effects = ['DROP_SHADOW', 'INNER_SHADOW'].map(type => ({type, visible: true, color: rgba(), offset: {x: .123456789, y: -.987654321}, radius: 2.345678901, spread: .123456789, blendMode: 'NORMAL', boundVariables: {radius: {type: 'VARIABLE_ALIAS', id: 'VariableID:effect'}}}));
  root.effects[0].showShadowBehindNode = false;
  for (const type of ['LAYER_BLUR', 'BACKGROUND_BLUR']) for (const blurType of ['NORMAL', 'PROGRESSIVE']) root.effects.push({type, visible: false, radius: 2.123456789, blurType,
    ...(blurType === 'PROGRESSIVE' ? {startRadius: .123456789, startOffset: {x: .1, y: .2}, endOffset: {x: .8, y: .9}} : {})});
  for (const noiseType of ['MONOTONE', 'DUOTONE', 'MULTITONE']) root.effects.push({type: 'NOISE', visible: true, noiseType, color: rgba(), blendMode: 'NORMAL', noiseSize: .123456789, noiseSizeVector: {x: 1, y: 2}, density: .3456789,
    ...(noiseType === 'DUOTONE' ? {secondaryColor: rgba()} : {}), ...(noiseType === 'MULTITONE' ? {opacity: .5} : {})});
  root.effects.push({type: 'TEXTURE', visible: true, noiseSize: .123456789, noiseSizeVector: {x: 1, y: 2}, radius: .3456789, clipToShape: true},
    {type: 'GLASS', visible: true, lightIntensity: .123456789, lightAngle: 12.3456789, refraction: .2, depth: .3, dispersion: .4, radius: 2.3456789},
    {type: 'SHADER', visible: true, id: 'effect-shader', properties: {number: .123456789}, propertyMetadata: {number: {label: 'N'}}});
}

export {appearanceHeavy};
