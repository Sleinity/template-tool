import {installRichTextMock} from './text-mock.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile, mkdtemp, rm, readdir, mkdir, writeFile, rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {performance} from 'node:perf_hooks';
import {crc32} from 'node:zlib';
import ts from 'typescript';
import {buildPlugin, compile, projectRoot, sha256, verifyBaseline} from '../scripts/build-lib.mjs';
import {watchInputs} from '../scripts/watch.mjs';

const original = await readFile(path.join(projectRoot, 'baseline/0.6.1/code.ts'), 'utf8');
const originalUi = await readFile(path.join(projectRoot, 'baseline/0.6.1/ui.html'), 'utf8');
const dev3Js = await readFile(path.join(projectRoot, 'docs/evidence/e2b/before/dist-next/code.js'), 'utf8');
const dev2Js = await readFile(path.join(projectRoot, 'docs/evidence/e2a/before/dist-next/code.js'), 'utf8');
const dev1Js = await readFile(path.join(projectRoot, 'docs/evidence/e1-1/before/dist-next/code.js'), 'utf8');
const temporary = await mkdtemp(path.join(tmpdir(), 'figma-exporter-build-test-'));
let built;
try {
  const identity = await buildPlugin({outDir: temporary});
  built = {identity, code: await readFile(path.join(temporary, 'code.js'), 'utf8'),
    ui: await readFile(path.join(temporary, 'ui.html'), 'utf8'),
    manifest: JSON.parse(await readFile(path.join(temporary, 'manifest.json'), 'utf8'))};
  const first = await Promise.all((await readdir(temporary)).sort().map(async name => [name, sha256(await readFile(path.join(temporary, name)))]));
  await buildPlugin({outDir: temporary});
  const second = await Promise.all((await readdir(temporary)).sort().map(async name => [name, sha256(await readFile(path.join(temporary, name)))]));
  test('all build artifacts are deterministic, referenced, self-contained plain scripts', () => {
    assert.deepEqual(first, second);
    assert.deepEqual(first.map(([name]) => name), ['build-identity.json', 'code.js', 'manifest.json', 'ui.html']);
    assert.equal(built.manifest.main, 'code.js'); assert.equal(built.manifest.ui, 'ui.html');
    assert.equal(built.manifest.documentAccess, 'dynamic-page');
    assert.equal(built.manifest.build, undefined);
    assert.deepEqual(built.manifest.networkAccess, {allowedDomains: ['none']});
    assert.equal(built.manifest.isTool, undefined);
    assert.notEqual(built.manifest.id, '1792e81c-119a-4bb8-8e90-c9faeeac881a');
    assert.match(built.manifest.name, /0\.6\.2/);
    assert(built.code.includes('__html__'));
    assert(!/\b(?:require|import)\s*\(/.test(built.code));
    assert(!/^\s*(?:import|export)\s/m.test(built.code));
    new vm.Script(built.code);
  });
} finally {await rm(temporary, {recursive: true, force: true});}

test('immutable source hashes stay intact; build identity reports the actual candidate version', async () => {
  await verifyBaseline();
  assert.equal(built.identity.producerVersion, '0.6.2-rc.2');
  assert(built.ui.includes('matchesPendingOperation'));
  const stable = JSON.parse(await readFile(path.join(projectRoot, 'docs/stable-061-build.json'), 'utf8'));
  assert.equal(sha256(compile(original, {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.None, strict: true})), stable.artifacts['code.js'].sha256);
});

function comparable(input) {
  const value = JSON.parse(JSON.stringify(input));
  function normalize(v) {
    if (!v || typeof v !== 'object') return;
    if (v.extensions?.figma) delete v.extensions.figma.appearanceCapture;
    delete v.operationId; delete v.captureId; delete v.inputRevision;
    if (['0.6.2-dev.1', '0.6.2-dev.2', '0.6.2-dev.3'].includes(v.pluginVersion)) v.pluginVersion = '0.6.1';
    if (v.type === 'plugin-version') v.version = '0.6.1';
    if (v.motionFidelity === 'exact') v.motionFidelity = 'unverified';
    if (v.packageJson) {const pkg = JSON.parse(v.packageJson); normalize(pkg); v.packageJson = JSON.stringify(pkg, null, 2);}
    if (v.path === 'template.json') {const pkg = JSON.parse(v.text); normalize(pkg); v.text = JSON.stringify(pkg, null, 2);}
    for (const child of Object.values(v)) if (typeof child === 'object') normalize(child);
  }
  normalize(value); return value;
}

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
  function index(n,parent=page) {
    if(n.type==='TEXT')installRichTextMock(n);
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
const baselineJs = compile(original, {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.None, strict: true});
for (const kind of ['empty', 'full', 'media-failure']) {
  test(`${kind}: historical dev.3 controller equivalence remains preserved`, async () => {
    const before = runtime(baselineJs, kind); const after = runtime(dev3Js, kind);
    assert.deepEqual(after.shown.map(s => s.options), before.shown.map(s => s.options)); assert.deepEqual(after.rootRelaunch, before.rootRelaunch);
    const jsonBefore = await before.invoke('generate'); const jsonAfter = await after.invoke('generate');
    assert.deepEqual(comparable(jsonAfter), comparable(jsonBefore));
    const params = {mcpPaste: 'https://www.figma.com/design/test-file/Test?node-id=1-2',
      motionJson: '{"test":"café 😀"}'};
    const zipBefore = await before.invoke('generate-zip', params);
    const zipAfter = await after.invoke('generate-zip', params);
    assert.deepEqual(comparable(zipAfter), comparable(zipBefore));
    assert.equal(zipAfter.summary.motionFidelity, 'unverified');
    assert.equal(JSON.parse(jsonAfter.packageJson).source.pluginVersion, '0.6.2-dev.3');
    assert.equal(zipAfter.pluginVersion, '0.6.2-dev.3');
    assert(zipAfter.files.some(f => f.path === 'assets.json'));
    if (kind === 'full') {
      const pkg = JSON.parse(jsonAfter.packageJson);
      assert.deepEqual(pkg.editableFields.map(f => f.id), ['title', 'photo']);
      assert.equal(Object.keys(pkg.assets).length, 2);
      assert.equal(pkg.nodes.image.image.scaleMode, 'CROP');
      assert(pkg.nodes.text.text.styleRanges.length);
      assert(zipAfter.files.some(f => f.path.endsWith('.svg')));
      assert(zipAfter.files.some(f => f.path.endsWith('.png') && f.path.startsWith('assets/')));
    }
    if (kind === 'media-failure') assert(zipAfter.diagnostics.some(d => d.code === 'IMAGE_ASSET_EXTRACTION_FAILED'));
  });
}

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

test('actual UI ZIP writer round-trips Unicode JSON, embedded resources and sidecars', async () => {
  const result = await runtime(built.code).invoke('generate-zip', {
    motionJson: '{"title":"café 😀"}', mcpPaste: 'https://www.figma.com/design/test-file/Test?node-id=1-2'});
  const writer = zipWriter(built.ui);
  const entries = result.files.map(f => ({path: f.path,
    data: f.b64 == null ? writer.strToU8(f.text ?? '') : writer.b64ToU8(f.b64)}));
  const zip = writer.buildZip(entries); const unpacked = readStoredZip(zip);
  assert.equal(unpacked.size, entries.length);
  assert.equal(JSON.parse(new TextDecoder().decode(unpacked.get('motion.json'))).title, 'café 😀');
  for (const entry of entries) assert.equal(sha256(unpacked.get(entry.path)), sha256(entry.data));
  if (process.env.EXPORTER_SDK_FIXTURE_OUTPUT) await writeFile(process.env.EXPORTER_SDK_FIXTURE_OUTPUT, zip);
});

test('JSON and ZIP retain equivalent semantics and exact resource bytes after transport normalization', async () => {
  const host = runtime(built.code);
  const json = JSON.parse((await host.invoke('generate')).packageJson);
  const zip = await host.invoke('generate-zip');
  const external = JSON.parse(zip.files.find(f => f.path === 'template.json').text);
  const fileMap = new Map(zip.files.map(f => [f.path, f]));
  for (const [id, asset] of Object.entries(json.assets)) {
    const transport = external.assets[id]; const file = fileMap.get(transport.path);
    assert(file, `External resource for ${id} must be present`);
    if (asset.dataUrl) {
      assert.equal(asset.dataUrl.split(',')[1], file.b64);
      delete asset.dataUrl;
    }
    if (asset.svgString) {assert.equal(asset.svgString, file.text); delete asset.svgString;}
    delete asset.source; delete transport.source; delete transport.path; delete transport.src;
  }
  delete external.source.exportMode;
  // Diagnostic wording changes to describe externalization; semantic fields do not.
  delete json.diagnostics; delete external.diagnostics;
  assert.deepEqual(external, json);
});

test('draft persistence and restored frame association match baseline controller', async () => {
  const before = runtime(baselineJs); const after = runtime(built.code);
  for (const host of [before, after]) {
    host.figma.ui.onmessage({type: 'save-frame-input-draft', frameId: 'root', motionJson: '{"hello":1}', mcpLink: 'link'});
    await new Promise(resolve => setImmediate(resolve));
    host.figma.ui.onmessage({type: 'load-frame-input-draft', frameId: 'root'});
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.deepEqual(comparable(after.messages.filter(m => m.type !== 'frame-input-draft-loaded')), comparable(before.messages.filter(m => m.type !== 'frame-input-draft-loaded')));
  const restored = after.messages.filter(m => m.type === 'frame-input-draft-loaded').at(-1);
  assert.deepEqual(restored, before.messages.filter(m => m.type === 'frame-input-draft-loaded').at(-1));
  assert.equal(restored.frameId, 'root'); assert.equal(restored.draft.motionJson, '{"hello":1}');
  after.figma.ui.onmessage({type: 'load-frame-input-draft', frameId: 'root', inputRevision: 37});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(after.messages.filter(m => m.type === 'frame-input-draft-loaded').at(-1).inputRevision, 37);
});

test('development watcher detects an atomic source-file replacement without native OS watches', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'figma-exporter-watch-test-'));
  let close; let timeout;
  try {
    await mkdir(path.join(directory, 'src'));
    for (const name of ['src/code.ts', 'src/ui.html', 'manifest.json', 'tsconfig.json']) {
      await writeFile(path.join(directory, name), 'before');
    }
    const changed = new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error('Polling watcher missed replacement')), 3000);
      close = watchInputs(directory, resolve, {interval: 25});
    });
    // Allow the poller to take its initial observation before replacing the inode.
    await new Promise(resolve => setTimeout(resolve, 75));
    await writeFile(path.join(directory, 'src/replacement.tmp'), 'after atomic replacement');
    await rename(path.join(directory, 'src/replacement.tmp'), path.join(directory, 'src/code.ts'));
    assert.equal(await changed, 'src/code.ts');
  } finally {clearTimeout(timeout); close?.(); await rm(directory, {recursive: true, force: true});}
});

function assertReleased(host) {
  assert.equal(host.pageListeners.size, 0);
  assert.equal(host.listeners.has('stylechange'), false);
  assert.equal(host.timers.size, 0);
}
function assertNoArtifact(host, operationId) {
  assert(!host.messages.some(m => m.operationId === operationId && ['export-result','zip-export-result'].includes(m.type)));
}
async function drainContinuations() {
  for (let i = 0; i < 3; i++) await new Promise(resolve => setImmediate(resolve));
}
test('E1.1 regression: a timed-out image does not start queued resources after it resolves', async () => {
  let release; let first = true;
  const host = runtime(built.code, 'full', {
    configureRoot: root => root.children.push(scene('second-image', {type: 'RECTANGLE', fills: [paint('IMAGE', {imageHash: 'second-distinct-full-hash', scaleMode: 'FIT'})]})),
    onImage: () => {if (first) {first = false; return new Promise(resolve => {release = resolve;});}},
  });
  const id = host.request('generate-zip'); await host.waitFor(() => release);
  [...host.timers.values()][0].callback();
  assert.equal((await host.terminal(id)).code, 'EXPORT_TIMEOUT'); assertReleased(host);
  const stoppedAt = [...host.calls]; release(); await drainContinuations();
  assert.deepEqual(host.calls, stoppedAt, 'An expired job must start no subsequent API calls or conversions');
  assertNoArtifact(host, id); assert.equal(host.nodeRelaunch.length, 0);
});
test('E1.1 regression: empty or absent previews fail rather than prepare a ZIP', async () => {
  for (const previewResult of [new Uint8Array(), undefined, null]) {
    const host = runtime(built.code, 'full', {previewResult});
    const id = host.request('generate-zip');
    const terminal = await host.terminal(id);
    assert.equal(terminal.state, 'failed'); assert.equal(terminal.code, 'PREVIEW_CAPTURE_FAILED');
    assertNoArtifact(host, id); assertReleased(host); assert.equal(host.nodeRelaunch.length, 0);
  }
});
test('E2a regression: ordinary fills and full unsupported metadata have actual source evidence', async () => {
  const host = runtime(built.code, 'full', {configureRoot: root => {
    root.children[1].fills.push(paint('VIDEO', {videoHash: 'source-video-hash', scaleMode: 'FIT'}));
    root.effects = [{type: 'NOISE', visible: true, color: {r: .123456789, g: .2, b: .3, a: .9}, noiseType: 'MONOTONE', blendMode: 'NORMAL', noiseSize: 2, density: .4}];
  }});
  const result = await host.invoke('generate'); const pkg = JSON.parse(result.packageJson);
  const capture = pkg.nodes.root.extensions.figma.appearanceCapture;
  assert.equal(capture?.schemaVersion, 'figma-appearance-capture-v1');
  assert.equal(capture.fills.entries[0].value.color.r, .123456789);
  assert.equal(capture.effects.entries[0].value.noiseSize, 2);
  assert.equal(pkg.nodes.image.extensions.figma.appearanceCapture.fills.entries[1].value.videoHash, 'source-video-hash');
});
test('E2a regression: radial stroke stops and transforms survive without a gradient fill', async () => {
  const transform = [[.5, 0, .25], [0, .75, .125]];
  const host = runtime(built.code, 'empty', {configureRoot: root => {
    root.strokes = [paint('GRADIENT_RADIAL', {gradientTransform: transform, gradientStops: [{position: 0, color: {r: 1, g: 0, b: 0, a: .123456789}}]})];
  }});
  const pkg = JSON.parse((await host.invoke('generate')).packageJson);
  assert.deepEqual(pkg.nodes.root.extensions.figma.appearanceCapture?.strokes.entries[0].value.gradientTransform, transform);
  assert.equal(pkg.nodes.root.extensions.figma.appearanceCapture.strokes.entries[0].value.gradientStops[0].color.a, .123456789);
});

const appearanceBrowserEvidence = {diagnostics: []};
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
function captureProbe(host, node = host.root) {
  host.context.probeNode = node;
  return vm.runInContext('(() => { const diagnostics = []; const capture = captureAppearance(probeNode, diagnostics); const appearance = readAppearance(probeNode, diagnostics, capture); validateAppearanceCapture(capture, probeNode.id); return {capture, appearance, diagnostics}; })()', host.context);
}
const plainCapture = value => JSON.parse(JSON.stringify(value));
function pointerValue(root, pointer) {return pointer.split('/').slice(1).reduce((value, key) => value?.[key.replace(/~1/g, '/').replace(/~0/g, '~')], root);}
test('E2a: typed adapter inventory covers every field in pinned 1.142.0 variants', async () => {
  const typingsPath = path.join(projectRoot, 'node_modules/@figma/plugin-typings/plugin-api.d.ts');
  const program = ts.createProgram([typingsPath], {skipLibCheck: true, noEmit: true}); const checker = program.getTypeChecker();
  const declarations = new Map(program.getSourceFile(typingsPath).statements.filter(s => s.name).map(s => [s.name.text, s]));
  const host = runtime(built.code, 'empty');
  const inventories = plainCapture(vm.runInContext('({paints: PAINT_CAPTURE_VARIANTS, effects: EFFECT_CAPTURE_VARIANTS})', host.context));
  const variants = {paints: {SOLID: ['SolidPaint'], GRADIENT_LINEAR: ['GradientPaint'], GRADIENT_RADIAL: ['GradientPaint'], GRADIENT_ANGULAR: ['GradientPaint'], GRADIENT_DIAMOND: ['GradientPaint'], IMAGE: ['ImagePaint'], VIDEO: ['VideoPaint'], PATTERN: ['PatternPaint'], SHADER: ['ShaderPaint']},
    effects: {DROP_SHADOW: ['DropShadowEffect'], INNER_SHADOW: ['InnerShadowEffect'], LAYER_BLUR: ['BlurEffectNormal', 'BlurEffectProgressive'], BACKGROUND_BLUR: ['BlurEffectNormal', 'BlurEffectProgressive'], NOISE: ['NoiseEffectMonotone', 'NoiseEffectDuotone', 'NoiseEffectMultitone'], TEXTURE: ['TextureEffect'], GLASS: ['GlassEffect'], SHADER: ['ShaderEffect']}};
  for (const [family, types] of Object.entries(variants)) for (const [variant, names] of Object.entries(types)) {
    const declared = new Set(names.flatMap(name => checker.getPropertiesOfType(checker.getTypeAtLocation(declarations.get(name))).map(s => s.name)));
    assert.deepEqual([...inventories[family][variant].fields].sort(), [...declared].sort(), variant);
  }
});
test('E2a: every pinned paint/effect variant keeps declared inline fields, order and precision', async () => {
  const host = runtime(built.code, 'empty', {configureRoot: appearanceHeavy});
  const expected = plainCapture({fills: host.root.fills, strokes: host.root.strokes, effects: host.root.effects});
  const {capture, diagnostics} = plainCapture(captureProbe(host));
  for (const family of ['fills', 'strokes', 'effects']) {
    assert.equal(capture[family].status, 'captured');
    assert.deepEqual(capture[family].entries.map(e => e.sourceIndex), expected[family].map((_, i) => i));
    assert.deepEqual(capture[family].entries.map(e => e.value), expected[family]);
    assert(capture[family].entries.every(e => e.status === 'captured' && !e.omissions.length && !e.notes.length));
  }
  assert.equal(capture.effects.entries[0].value.color.r, .123456789012);
  assert(capture.effects.entries[0].projection.changes.some(c => c.sourcePath === '/color/r' && c.kind === 'approximation'));
  assert(capture.strokes.entries.every(e => e.projection.changes.some(c => c.sourcePath === '/gradientTransform' && c.kind === 'omission')));
  for (const diagnostic of diagnostics.filter(d => d.code.endsWith('_PRESERVED'))) {
    assert.equal(diagnostic.details.captureStatus, 'captured');
    assert(pointerValue({nodes: {root: {extensions: {figma: {appearanceCapture: capture}}}}}, diagnostic.details.capturePath));
    assert.match(diagnostic.message, /Resource bytes and rendering support are not certified/);
  }
  assert.equal(capture.fills.entries[0].value.boundVariables.color.id, 'VariableID:unchanged');
});
test('E2a: rawFills stays gradient-only; SOLID/IMAGE evidence survives with optional absence', async () => {
  for (const fills of [[{type: 'SOLID', color: {r: .1, g: .2, b: .3}}], [paint('IMAGE', {imageHash: null, scaleMode: 'FIT'})]]) {
    const host = runtime(built.code, 'empty', {configureRoot: root => {root.fills = fills;}});
    const pkg = JSON.parse(JSON.stringify({nodes: host.context.captureExportSource(host.root).nodes}));
    assert.equal(pkg.nodes.root.extensions.figma.rawFills, undefined);
    assert.deepEqual(pkg.nodes.root.extensions.figma.appearanceCapture.fills.entries[0].value, fills[0]);
  }
});
test('E2a: mixed, empty and not-exposed are distinct', async () => {
  const host = runtime(built.code, 'empty'); host.root.fills = host.figma.mixed; delete host.root.effects;
  const pkg = JSON.parse((await host.invoke('generate')).packageJson); const capture = pkg.nodes.root.extensions.figma.appearanceCapture;
  assert.deepEqual(capture.strokes.entries, []); assert.equal(capture.strokes.status, 'captured');
  assert.equal(capture.fills.status, 'mixed'); assert.equal(capture.fills.entries, undefined);
  assert.equal(capture.effects.status, 'not-exposed'); assert.equal(capture.effects.entries, undefined);
  assert(pkg.diagnostics.some(d => d.code === 'SOURCE_APPEARANCE_CAPTURE_MIXED' && d.details.family === 'fills'));
  appearanceBrowserEvidence.diagnostics.push(...pkg.diagnostics.filter(d => d.code === 'SOURCE_APPEARANCE_CAPTURE_MIXED'));
  host.root.strokes = host.figma.mixed;
  assert.equal(captureProbe(host).capture.strokes.status, 'mixed');
  host.root.effects = host.figma.mixed;
  const id = host.request('generate'); const terminal = await host.terminal(id);
  assert.equal(terminal.code, 'SOURCE_CAPTURE_FAILED');
  assert.equal(terminal.diagnostics[0].details.captureStatus, 'mixed'); assertNoArtifact(host, id);

});
test('E2a: partial unknown metadata is explicit and never claims full preservation', async () => {
  const host = runtime(built.code, 'empty', {configureRoot: root => {root.effects = [{type: 'FUTURE_EFFECT', visible: true, inline: {precision: .123456789, label: 'x'.repeat(20000)}}];}});
  const pkg = JSON.parse((await host.invoke('generate')).packageJson); const record = pkg.nodes.root.extensions.figma.appearanceCapture.effects;
  assert.equal(record.status, 'partial'); assert.equal(record.entries[0].value.inline.label.length, 20000);
  assert(record.entries[0].notes.some(n => n.reason === 'unrecognized-variant'));
  appearanceBrowserEvidence.diagnostics.push(...pkg.diagnostics.filter(d => d.code === 'SOURCE_APPEARANCE_CAPTURE_PARTIAL'));
  assert(!pkg.diagnostics.some(d => d.code === 'UNSUPPORTED_EFFECT_PRESERVED'));
  assert(pkg.diagnostics.some(d => d.code === 'UNSUPPORTED_EFFECT_PARTIALLY_CAPTURED' && d.details.captureStatus === 'partial'));
});
test('E2a: unsafe metadata is explicitly omitted without nulls, custom serialization or getter execution', async () => {
  let executed = 0; const cycle = {}; cycle.self = cycle;
  let deep = {}; for (let i = 0; i < 35; i++) deep = {next: deep};
  const data = {finite: .123456789, nan: NaN, inf: Infinity, negInf: -Infinity, missing: undefined, big: 1n, symbol: Symbol('x'), callback() {executed++;}, cycle, deep,
    array: [1, undefined, 3], hostNode: scene('live-node'), custom: new (class Live {})(), toJSON() {executed++; return {fabricated: true};}};
  Object.defineProperty(data, 'getter', {enumerable: true, get() {executed++; throw Error('must not execute');}});
  const host = runtime(built.code, 'empty', {configureRoot: root => {root.effects = [{type: 'FUTURE_EFFECT', visible: true, data}];}});
  const pkg = JSON.parse((await host.invoke('generate')).packageJson); const entry = pkg.nodes.root.extensions.figma.appearanceCapture.effects.entries[0];
  assert.equal(executed, 0); assert.equal(entry.status, 'partial'); assert.equal(entry.value.data.finite, .123456789);
  const reasons = new Set(entry.omissions.map(o => o.reason));
  for (const reason of ['nan', 'positive-infinity', 'negative-infinity', 'unsupported-undefined', 'unsupported-bigint', 'unsupported-symbol', 'unsupported-function', 'cycle', 'depth-limit', 'array-element-unavailable', 'non-data-object', 'live-node-reference', 'accessor']) assert(reasons.has(reason), reason);
  assert.equal(entry.value.data.array, undefined); assert.equal(entry.value.data.toJSON, undefined);
  assert.equal(entry.value.data.nan, undefined); assert.equal(entry.value.data.getter, undefined); assert.equal(entry.value.data.hostNode, undefined);
  assert(!pkg.diagnostics.some(d => d.code.endsWith('_PRESERVED')));
});
for (const family of ['fills', 'strokes', 'effects']) test(`E2a: unreadable ${family} fails once, releases jobs and permits corrected retry`, async () => {
  const host = runtime(built.code, 'empty');
  Object.defineProperty(host.root, family, {configurable: true, get() {throw Error('unreadable');}});
  const id = host.request('generate-zip'); const terminal = await host.terminal(id);
  assert.equal(terminal.state, 'failed'); assert.equal(terminal.code, 'SOURCE_CAPTURE_FAILED');
  if (family === 'fills') appearanceBrowserEvidence.failure = terminal;
  assert.equal(terminal.diagnostics[0].details.capture.status, 'unavailable');
  assertNoArtifact(host, id); assertReleased(host); assert.equal(host.calls.length, 0);
  assert.equal(host.messages.filter(m => m.operationId === id && m.state === 'failed').length, 1);
  Object.defineProperty(host.root, family, {configurable: true, value: family === 'fills' ? [solid()] : []});
  const result = await host.invoke('generate-zip'); assert.equal((await host.terminal(result.operationId)).state, 'succeeded');
});
test('E2a: unreadable array enumeration and malformed families are source failures', async () => {
  const revoked = Proxy.revocable([], {}); revoked.revoke();
  for (const fills of [null, undefined, {}, revoked.proxy, new Proxy([], {ownKeys() {throw Error('enumeration unreadable');}})]) {
    const host = runtime(built.code, 'empty'); host.root.fills = fills;
    const id = host.request('generate'); assert.equal((await host.terminal(id)).code, 'SOURCE_CAPTURE_FAILED'); assertNoArtifact(host, id); assertReleased(host);
  }
});
test('E2a: omissions needed for legacy projection fail instead of inventing defaults', async () => {
  for (const configureRoot of [root => {root.fills[0].color.r = NaN;}, root => {Object.defineProperty(root.fills[0], 'opacity', {get() {throw Error('no');}});},
    root => {root.fills = [gradientPaint('GRADIENT_LINEAR')]; root.fills[0].gradientStops[0].position = Infinity;},
    root => {root.fills = [paint('IMAGE', {imageHash: 'a', scaleMode: 'CROP', imageTransform: [[1,0,undefined],[0,1,0]]})];}]) {
    const host = runtime(built.code, 'empty', {configureRoot}); const id = host.request('generate');
    const terminal = await host.terminal(id); assert.equal(terminal.code, 'SOURCE_CAPTURE_FAILED');
    assert.equal(terminal.diagnostics[0].code, 'SOURCE_APPEARANCE_PROJECTION_UNAVAILABLE');
    assert.equal(terminal.diagnostics[0].details.captureStatus, 'partial'); assertNoArtifact(host, id);
  }
});
test('E2a: safe evidence is detached and every appearance family is read once per traversal', async () => {
  const counts = {fills: 0, strokes: 0, effects: 0}; const host = runtime(built.code, 'empty', {observeTraversal: true});
  for (const family of Object.keys(counts)) {const source = host.root[family]; Object.defineProperty(host.root, family, {get() {counts[family]++; return source;}});}
  const probe = captureProbe(host); assert.deepEqual(counts, {fills: 1, strokes: 1, effects: 1});
  host.root.fills[0].color.r = .987654321; counts.fills = 0; counts.strokes = 0; counts.effects = 0;
  assert.equal(probe.capture.fills.entries[0].value.color.r, .123456789);
  const result = await host.invoke('generate'); await host.terminal(result.operationId);
  assert.deepEqual(counts, {fills: 2, strokes: 2, effects: 2}); assert.equal(host.context.sourceTraversals, 2);
});
test('E2a: metadata added only in dev.3 invalidates publication during an await', async () => {
  let change = true; const host = runtime(built.code, 'full', {configureRoot: root => {root.children[1].fills[0].filters = {exposure: .123456789};}, onImage: root => {if (change) {change = false; root.children[1].fills[0].filters.exposure = .987654321;}}});
  const id = host.request('generate-zip'); assert.equal((await host.terminal(id)).code, 'SOURCE_CHANGED'); assertNoArtifact(host, id); assertReleased(host);
  const result = await host.invoke('generate-zip'); assert.equal((await host.terminal(result.operationId)).state, 'succeeded');
});
test('E2a: producer validator rejects malformed evidence without relaxing canonical validation', () => {
  const host = runtime(built.code, 'empty'); const valid = plainCapture(captureProbe(host).capture);
  const corruptions = [v => v.schemaVersion = 'unknown', v => delete v.fills.entries[0].value.type, v => v.fills.entries[0].value.unknown = 1, v => v.fills.status = 'unavailable', v => v.fills.entries[0].sourceIndex = 1,
    v => v.fills.entries[0].status = 'partial', v => v.fills.sourcePath = '/wrong', v => v.fills.entries[0].value.color.r = NaN,
    v => v.fills.entries[0].omissions.push({path: '/bad~escape', reason: 'bad'}), v => v.fills.entries[0].projection.path = '/wrong',
    v => v.fills.entries[0].value.toJSON = () => ({}), v => v.fills.entries[0].value.self = v,
    v => v.fills.entries[0].value.array = Object.assign([], {hidden: 1})];
  for (const corrupt of corruptions) {const value = structuredClone(valid); corrupt(value); host.context.invalidProbe = value;
    assert.throws(() => vm.runInContext('validateAppearanceCapture(invalidProbe, "root")', host.context), e => e.code === 'INVALID_SOURCE_CAPTURE');}
});
test('E2a: invalid generated evidence fails before serialization and corrected retry succeeds', async () => {
  const host = runtime(built.code, 'empty'); const originalCapture = host.context.captureExportSource; let executed = 0;
  host.context.captureExportSource = function(...args) {
    const result = originalCapture(...args); result.nodes.root.extensions.figma.appearanceCapture.fills.entries[0].value.toJSON = () => {executed++; return {};}; return result;
  };
  const id = host.request('generate-zip'); assert.equal((await host.terminal(id)).code, 'INVALID_SOURCE_CAPTURE');
  assert.equal(executed, 0); assertNoArtifact(host, id); assertReleased(host);
  host.context.captureExportSource = originalCapture;
  const result = await host.invoke('generate-zip'); assert.equal((await host.terminal(result.operationId)).state, 'succeeded');
});
test('E2a: evidence pointers escape IDs and inline keys without collisions', () => {
  const node = scene('id:/~', {effects: [{type: 'FUTURE', visible: true, 'a/b~c': NaN}]}); const host = runtime(built.code, 'empty');
  const probe = plainCapture(captureProbe(host, node));
  assert.equal(probe.capture.effects.sourcePath, '/figma/nodes/id:~1~0/effects');
  assert(probe.capture.effects.entries[0].omissions.some(o => o.path === '/a~1b~0c'));
  assert.equal(probe.capture.effects.entries[0].projection.path, '/nodes/id:~1~0/appearance/effects/0');
});
function documentedE2aLegacy(input) {
  const value = comparable(input);
  function visit(item) {
    if (!item || typeof item !== 'object') return;
    if (['UNSUPPORTED_PAINT_PRESERVED', 'UNSUPPORTED_EFFECT_PRESERVED', 'CANVAS_BACKGROUND_UNSUPPORTED_FILL'].includes(item.code)) {delete item.message; delete item.details;}
    if (item.packageJson) {const pkg = JSON.parse(item.packageJson); visit(pkg); item.packageJson = JSON.stringify(pkg, null, 2);}
    if (item.path === 'template.json') {const pkg = JSON.parse(item.text); visit(pkg); item.text = JSON.stringify(pkg, null, 2);}
    for (const child of Object.values(item)) if (typeof child === 'object') visit(child);
  }
  visit(value); return value;
}
test('Historical E2a: dev.2/dev.3 JSON/ZIP equivalence remains preserved', async () => {
  const captures = [];
  for (const kind of ['empty', 'full', 'media-failure', 'appearance-heavy', 'supported-appearance']) {
    const controls = {configureRoot: kind === 'appearance-heavy' ? appearanceHeavy : kind === 'supported-appearance' ? root => {root.children = root.children.filter(n => n.type !== 'TEXT' && n.type !== 'VECTOR');} : undefined, observeTraversal: true};
    const before = runtime(dev2Js, kind, controls); const after = runtime(dev3Js, kind, controls);
    const jsonBefore = await before.invoke('generate'); const jsonAfter = await after.invoke('generate');
    const zipBefore = await before.invoke('generate-zip'); const zipAfter = await after.invoke('generate-zip');
    assert.deepEqual(documentedE2aLegacy(jsonAfter), documentedE2aLegacy(jsonBefore));
    assert.deepEqual(documentedE2aLegacy(zipAfter), documentedE2aLegacy(zipBefore));
    assert.deepEqual(after.calls, before.calls); assert.equal(after.context.sourceTraversals, 4);
    const fromJson = JSON.parse(jsonAfter.packageJson); const fromZip = JSON.parse(zipAfter.files.find(f => f.path === 'template.json').text);
    for (const id of Object.keys(fromJson.nodes)) assert.deepEqual(fromJson.nodes[id].extensions.figma.appearanceCapture, fromZip.nodes[id].extensions.figma.appearanceCapture);
    const writer = zipWriter(built.ui); const zipped = readStoredZip(writer.buildZip(zipAfter.files.map(file => ({path: file.path, data: file.text !== undefined ? new TextEncoder().encode(file.text) : Uint8Array.from(Buffer.from(file.b64, 'base64'))}))));
    assert.deepEqual(JSON.parse(new TextDecoder().decode(zipped.get('template.json'))), fromZip);
    captures.push({kind, package: fromJson});
  }
  if (process.env.EXPORTER_BROWSER_MESSAGES_OUTPUT) await writeFile(process.env.EXPORTER_BROWSER_MESSAGES_OUTPUT, JSON.stringify(appearanceBrowserEvidence, null, 2) + '\n');
  if (process.env.EXPORTER_CAPTURE_EXAMPLES_OUTPUT) await writeFile(process.env.EXPORTER_CAPTURE_EXAMPLES_OUTPUT, JSON.stringify(captures, null, 2) + '\n');
});

const jobObservations = [];
const phases = ['image-bytes', 'image-size', 'svg-lookup', 'svg-export', 'fonts', 'zip-size', 'preview'];
for (const phase of phases) for (const interruption of ['timeout', 'cancel']) for (const outcome of ['resolve', 'reject']) {
  test(`E1.1: ${interruption} during ${phase}${phase === 'zip-size' ? ' (historical removed API)' : ''}, late ${outcome}, cleanup and retry`, async () => {
    let blocked = false; let settleOld; let retryRequested = false; let releaseRetry;
    const block = () => {
      if (blocked) return;
      blocked = true;
      return new Promise((resolve, reject) => {settleOld = () => outcome === 'resolve' ? resolve() : reject(Error('late host failure'));});
    };
    const controls = {
      onImage: phase === 'image-bytes' ? block : undefined,
      onSize: (_root, _hash, count) => {
        if ((phase === 'image-size' && count === 1) || (phase === 'zip-size' && count === 2)) return block();
      },
      onSvgLookup: phase === 'svg-lookup' ? block : undefined,
      onSvgExport: phase === 'svg-export' ? block : undefined,
      onPreview: phase === 'preview' ? block : undefined,
      onFonts: () => {
        if (phase === 'fonts' && !blocked) return block();
        if (retryRequested) return new Promise(resolve => {releaseRetry = resolve;});
      },
    };
    const host = runtime(phase === 'zip-size' ? dev3Js : built.code, 'full', controls);
    const id = host.request('generate-zip'); await host.waitFor(() => settleOld);
    if (interruption === 'timeout') {
      [...host.timers.values()][0].callback();
      assert.equal((await host.terminal(id)).code, 'EXPORT_TIMEOUT'); assertReleased(host);
      // Keep a newer job active while the older API finishes, checking authority isolation.
      retryRequested = true;
    } else {
      host.figma.ui.onmessage({type: 'cancel-export', operationId: id});
    }
    let retryId;
    if (retryRequested) {retryId = host.request('generate-zip'); await host.waitFor(() => releaseRetry);}
    const beforeLateCompletion = [...host.calls];
    settleOld(); await drainContinuations();
    const subsequentCalls = host.calls.length - beforeLateCompletion.length;
    assert.deepEqual(host.calls, beforeLateCompletion, 'No API call, conversion or relaunch may follow an expired result');
    const terminal = await host.terminal(id);
    assert.equal(terminal.state, interruption === 'timeout' ? 'failed' : 'cancelled');
    assert.equal(terminal.code, interruption === 'timeout' ? 'EXPORT_TIMEOUT' : 'SOURCE_CHANGED');
    assertNoArtifact(host, id); assert.equal(host.nodeRelaunch.length, 0);
    assert.equal(host.messages.filter(m => m.operationId === id && m.type === 'export-job-status' && m.state !== 'running').length, 1);
    if (retryRequested) {
      assert.equal(host.pageListeners.size, 1); assert(host.listeners.has('stylechange')); assert.equal(host.timers.size, 1);
      assertNoArtifact(host, retryId);
    } else {
      assertReleased(host);
      retryRequested = true; retryId = host.request('generate-zip'); await host.waitFor(() => releaseRetry);
    }
    releaseRetry(); assert.equal((await host.terminal(retryId)).state, 'succeeded');
    assertReleased(host); assert.equal(host.nodeRelaunch.length, 1);
    assert.equal(host.messages.filter(m => m.operationId === retryId && m.type === 'zip-export-result').length, 1);
    jobObservations.push({phase, interruption, lateOutcome: outcome, subsequentApiOrConversionCalls: subsequentCalls,
      expiredTerminal: terminal.code, expiredArtifacts: 0, retry: 'succeeded', cleanup: 'passed'});
  });
}
test('E1.1: preview failure permits a fresh successful nonempty-preview retry', async () => {
  const controls = {previewResult: new Uint8Array()}; const host = runtime(built.code, 'full', controls);
  const id = host.request('generate-zip'); assert.equal((await host.terminal(id)).code, 'PREVIEW_CAPTURE_FAILED');
  assertNoArtifact(host, id); assertReleased(host);
  delete controls.previewResult;
  const result = await host.invoke('generate-zip'); await host.terminal(result.operationId);
  assert.equal(result.summary.hasPreview, true); assert(result.files.some(f => f.path === 'preview.png' && f.b64));
  assertReleased(host); assert.equal(host.nodeRelaunch.length, 1);
});
test('Historical E1.1: healthy dev.3 semantics/resources/calls match dev.1', async () => {
  const observations = [];
  for (const kind of ['empty', 'full', 'media-failure']) for (const action of ['generate', 'generate-zip']) {
    const before = runtime(dev1Js, kind, {observeTraversal: true}); const after = runtime(dev3Js, kind, {observeTraversal: true});
    const oldResult = await before.invoke(action); await before.terminal(oldResult.operationId);
    const newResult = await after.invoke(action); await after.terminal(newResult.operationId);
    assert.deepEqual(comparable(newResult), comparable(oldResult)); assert.deepEqual(after.calls, before.calls);
    assert.equal(after.context.sourceTraversals, 2); assert.equal(after.context.sourceTraversals, before.context.sourceTraversals);
    observations.push({kind, action, apiAndConversionCalls: after.calls, sourceTraversals: after.context.sourceTraversals, semanticAndResourceEquality: true});
  }
  if (process.env.EXPORTER_JOB_EVIDENCE_OUTPUT) await writeFile(process.env.EXPORTER_JOB_EVIDENCE_OUTPUT, JSON.stringify({interruptedJobs: jobObservations, healthyJobs: observations}, null, 2) + '\n');
});
test('Historical E1.1: dev.3 ordinary API fallback behavior remains recorded', async () => {
  for (const hook of ['onImage', 'onSize', 'onSvgExport', 'onFonts']) {
    const controls = {[hook]: () => {throw Error('ordinary host failure');}};
    const before = runtime(dev1Js, 'full', controls); const after = runtime(dev3Js, 'full', controls);
    const oldResult = await before.invoke('generate-zip'); await before.terminal(oldResult.operationId);
    const newResult = await after.invoke('generate-zip'); await after.terminal(newResult.operationId);
    assert.deepEqual(comparable(newResult), comparable(oldResult)); assert.deepEqual(after.calls, before.calls);
  }
});
for (const phase of ['onImage','onFonts','onSvgLookup','onPreview']) {
  test(`E1: source changes during ${phase} reject publication, clean up and permit retry`, async () => {
    let changed = false;
    const host = runtime(built.code, 'full', {[phase]: root => {
      if (!changed) {root.name = 'edited during export'; root.absoluteBoundingBox.width += 1; changed = true;}
    }});
    const id = host.request('generate-zip');
    const terminal = await host.terminal(id);
    assert.equal(terminal.state, 'cancelled'); assert.equal(terminal.code, 'SOURCE_CHANGED');
    assertNoArtifact(host, id); assertReleased(host);
    assert.equal((await host.invoke('generate-zip')).frameName, 'edited during export');
    assertReleased(host);
  });
}
test('E1: captured paints and root metadata are detached before asynchronous extraction', () => {
  const host = runtime(built.code);
  vm.runInContext('globalThis.detached = captureExportSource(figma.currentPage.selection[0]);', host.context);
  const before = JSON.stringify(host.context.detached);
  host.root.children[3].fills[0].color.r = .987;
  host.root.name = 'later';
  assert.equal(JSON.stringify(host.context.detached), before);
});
for (const event of ['nodechange','stylechange']) {
  test(`E1: ${event} catches an ABA source edit even when final captured values agree`, async () => {
    let host;
    host = runtime(built.code, 'full', {onFonts: root => {
      const name = root.name; root.name = 'transient';
      (event === 'nodechange' ? host.pageListeners : host.listeners).get(event)({});
      root.name = name;
    }});
    const id = host.request('generate');
    assert.equal((await host.terminal(id)).code, 'SOURCE_CHANGED');
    assertNoArtifact(host, id); assertReleased(host);
  });
}
test('E1: selection changes are delivered during work and resynchronized on completion', async () => {
  let host;
  host = runtime(built.code, 'full', {onFonts: () => {
    host.figma.currentPage.selection = [scene('other')]; host.listeners.get('selectionchange')();
  }});
  const id = host.request('generate');
  assert.equal((await host.terminal(id)).state, 'cancelled'); assertNoArtifact(host, id);
  assert.equal(host.messages.filter(m => m.type === 'frame-info').at(-1).nodeId, 'other');
  assertReleased(host);
});
test('E1: a page switch without an event still rejects final source publication', async () => {
  let host;
  host = runtime(built.code, 'full', {onFonts: () => {host.figma.currentPage = {...host.page, id: 'other-page'};}});
  const id = host.request('generate'); assert.equal((await host.terminal(id)).code, 'SOURCE_CHANGED');
  assertNoArtifact(host, id); assertReleased(host);
});
test('E1: removed roots and selection changes without delivered events cannot publish', async () => {
  for (const kind of ['removed', 'selection']) {
    let host;
    host = runtime(built.code, 'full', {onFonts: root => {
      if (kind === 'removed') root.removed = true;
      else host.page.selection = [scene('other')];
    }});
    const id = host.request('generate');
    assert.equal((await host.terminal(id)).code, 'SOURCE_CHANGED');
    assertNoArtifact(host, id); assertReleased(host);
  }
});
test('E1: duplicate requests are idempotent and a busy rejection does not replace the active job', async () => {
  let release;
  const host = runtime(built.code, 'full', {onFonts: () => new Promise(resolve => {release = resolve;})});
  const first = host.request('generate');
  await host.waitFor(() => release);
  host.request('generate', {}, {operationId: first});
  const second = host.request('generate');
  assert.equal((await host.terminal(second)).code, 'EXPORT_BUSY');
  release(); assert.equal((await host.terminal(first)).state, 'succeeded');
  host.request('generate', {}, {operationId: first});
  assert.equal(host.messages.filter(m => m.operationId === first && m.type === 'export-job-status' && m.state !== 'running').length, 1);
  assert.equal(host.messages.filter(m => m.operationId === first && m.type === 'export-result').length, 1);
  assertReleased(host);
});
test('E1: deadline frees the job, retry succeeds and late completion cannot publish or overwrite retry', async () => {
  let release; let first = true;
  const host = runtime(built.code, 'full', {onFonts: () => {
    if (first) {first = false; return new Promise(resolve => {release = resolve;});}
  }});
  const id = host.request('generate'); await host.waitFor(() => release);
  assert.equal([...host.timers.values()][0].ms, 30_000);
  [...host.timers.values()][0].callback();
  assert.equal((await host.terminal(id)).code, 'EXPORT_TIMEOUT'); assertReleased(host);
  const retry = await host.invoke('generate'); assert.notEqual(retry.operationId, id);
  release(); await new Promise(resolve => setImmediate(resolve));
  assertNoArtifact(host, id);
  assert.equal(host.messages.filter(m => m.operationId === id && m.type === 'export-job-status' && m.state !== 'running').length, 1);
  assertReleased(host);
});
test('E1: cancelled input revision cannot publish after its asynchronous API completes', async () => {
  let release;
  const host = runtime(built.code, 'full', {onFonts: () => new Promise(resolve => {release = resolve;})});
  const id = host.request('generate'); await host.waitFor(() => release);
  host.figma.ui.onmessage({type: 'cancel-export', operationId: id});
  release(); assert.equal((await host.terminal(id)).state, 'cancelled');
  assertNoArtifact(host, id); assertReleased(host);
});
test('E1: invalid package, invalid motion, preview failure and missing event API each produce terminal failures', async () => {
  const invalid = runtime(built.code); invalid.root.absoluteBoundingBox.width = 0;
  const invalidId = invalid.request('generate-zip');
  assert.equal((await invalid.terminal(invalidId)).code, 'INVALID_PACKAGE');
  assertNoArtifact(invalid, invalidId); assertReleased(invalid);
  const motion = runtime(built.code);
  const motionId = motion.request('generate-zip', {motionJson: '{'});
  assert.equal((await motion.terminal(motionId)).code, 'INVALID_MOTION_JSON');
  assertNoArtifact(motion, motionId); assertReleased(motion);
  const preview = runtime(built.code, 'full', {onPreview: () => {throw Error('preview failure');}});
  const previewId = preview.request('generate-zip');
  assert.equal((await preview.terminal(previewId)).code, 'PREVIEW_CAPTURE_FAILED');
  assertNoArtifact(preview, previewId); assertReleased(preview);
  const events = runtime(built.code); events.page.on = () => {throw Error('event API unavailable');};
  const eventsId = events.request('generate');
  assert.equal((await events.terminal(eventsId)).code, 'EXPORT_FAILED');
  assertNoArtifact(events, eventsId); assertReleased(events);
});

// Execute the complete production UI scripts with minimal DOM/host objects.
// This is interaction coverage, not browser rendering or Figma-host evidence.
function uiRuntime() {
  const elements = new Map(); const outgoing = []; const received = new Map();
  const element = id => {
    if (elements.has(id)) return elements.get(id);
    const handlers = new Map(); const classes = new Set();
    const el = {id, handlers, value: '', textContent: '', innerHTML: '', className: '', style: {}, disabled: false,
      classList: {add: s => classes.add(s), remove: s => classes.delete(s),
        contains: s => classes.has(s), toggle: (s,on) => on ? classes.add(s) : classes.delete(s)},
      addEventListener: (type, handler) => handlers.set(type, handler), setAttribute() {},
      getBoundingClientRect: () => ({height: 320}), select() {},
      click() {if (!el.disabled) handlers.get('click')?.call(el, {});}};
    elements.set(id, el); return el;
  };
  const context = vm.createContext({console: {error() {}, log() {}}, TextEncoder, TextDecoder, atob, btoa,
    Blob, URL, Map, document: {getElementById: element, createElement: element,
      body: {appendChild() {}, removeChild() {}}, execCommand() {}},
    parent: {postMessage: message => outgoing.push(JSON.parse(JSON.stringify(message.pluginMessage)))},
    setTimeout: () => 1, clearTimeout() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    localStorage: {getItem: () => null},
    addEventListener: (name, callback) => received.set(name, callback)});
  context.window = context;
  for (const match of built.ui.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) vm.runInContext(match[1], context, {timeout: 2000});
  let downloads = 0; context.downloadZip = () => downloads++;
  const send = message => received.get('message')({data: {pluginMessage: message}});
  send({type: 'frame-info', valid: true, nodeId: 'root', name: 'Frame', width: 100, height: 100, nodeType: 'FRAME'});
  send({type: 'action-state', actions: {generate: {enabled: true}, 'generate-zip': {enabled: true}}});
  function start() {
    context.startExportOperation('generate-zip', {});
    const request = outgoing.filter(m => m.type === 'action').at(-1);
    const identity = {operationId: request.operationId, rootNodeId: request.rootNodeId,
      inputRevision: request.inputRevision, captureId: request.operationId + ':source'};
    send({type: 'export-job-status', state: 'running', ...identity});
    return identity;
  }
  return {context, elements, outgoing, send, start, downloads: () => downloads};
}
test('E1 UI: stale operation and input/frame ABA results never download; current result does', () => {
  const ui = uiRuntime(); const old = ui.start();
  ui.send({type: 'frame-info', valid: true, nodeId: 'other', name: 'Other'});
  ui.send({type: 'frame-info', valid: true, nodeId: 'root', name: 'Frame'});
  const current = ui.start();
  ui.send({type: 'zip-export-result', files: [], diagnostics: [], ...old});
  assert.equal(ui.downloads(), 0);
  ui.send({type: 'zip-export-result', files: [], diagnostics: [], ...current});
  assert.equal(ui.downloads(), 1);
  assert.equal(ui.context.packageState, 'ready');
});
test('E1 UI: package errors, invalid base64, ZIP assembly and download errors stay failed after backend success', () => {
  for (const kind of ['diagnostic','base64','build','download']) {
    const ui = uiRuntime(); const identity = ui.start();
    if (kind === 'build') ui.context.buildZip = () => {throw Error('build');};
    if (kind === 'download') ui.context.downloadZip = () => {throw Error('download');};
    ui.send({type: 'zip-export-result', ...identity,
      diagnostics: kind === 'diagnostic' ? [{severity: 'error', code: 'INVALID_CANVAS_DIMENSIONS'}] : [],
      files: kind === 'base64' ? [{path: 'preview.png', b64: 'invalid^'}] : []});
    assert.equal(ui.downloads(), 0); assert.equal(ui.context.packageState, 'failed');
    ui.send({type: 'export-job-status', state: 'succeeded', ...identity});
    assert.equal(ui.context.packageState, 'failed');
    assert(ui.elements.get('footer-status').textContent);
    const retry = ui.start(); assert.notEqual(retry.operationId, identity.operationId);
  }
});
test('E1 UI: input edits cancel pending work and terminal backend failure allows retry', () => {
  const ui = uiRuntime(); const identity = ui.start();
  ui.elements.get('motion-paste-input').value = '{}';
  ui.elements.get('motion-paste-input').handlers.get('input')();
  assert(ui.outgoing.some(m => m.type === 'cancel-export' && m.operationId === identity.operationId));
  ui.send({type: 'zip-export-result', files: [], diagnostics: [], ...identity});
  assert.equal(ui.downloads(), 0);
  const retry = ui.start();
  ui.send({type: 'export-job-status', state: 'failed', code: 'EXPORT_TIMEOUT', message: 'Retry after loading.', ...retry});
  assert.equal(ui.context.packageState, 'failed');
  assert.equal(ui.elements.get('footer-status').textContent, 'Retry after loading.');
  ui.start(); assert.equal(ui.context.packageState, 'exporting');
});
test('E1 UI: JSON package errors never expose a ready copyable result', () => {
  const ui = uiRuntime();
  ui.elements.get('package-output').value = 'old JSON';
  ui.elements.get('zip-pill').textContent = 'old success';
  const identity = ui.start();
  assert.equal(ui.elements.get('package-output').value, '');
  assert.equal(ui.elements.get('zip-pill').textContent, 'Preparing…');
  ui.send({type: 'export-result', packageJson: '{"invalid":true}', diagnostics: [{severity: 'error', code: 'INVALID_PACKAGE'}], ...identity});
  assert.equal(ui.context.packageState, 'failed');
  assert.equal(ui.elements.get('package-output').value, '');
  assert.equal(ui.elements.get('pkg-pill').textContent, 'Failed');
  assert.equal(ui.elements.get('zip-pill').textContent, 'Failed');
});
test('E1 UI: delayed draft restoration cannot overwrite edits or a newer A-B-A selection', () => {
  const ui = uiRuntime();
  const initial = ui.outgoing.find(m => m.type === 'load-frame-input-draft');
  ui.elements.get('motion-paste-input').value = '{"newer":true}';
  ui.elements.get('motion-paste-input').handlers.get('input')();
  ui.send({...initial, type: 'frame-input-draft-loaded', draft: {motionJson: '{"old":true}'}});
  assert.equal(ui.elements.get('motion-paste-input').value, '{"newer":true}');
  ui.send({type: 'frame-info', valid: true, nodeId: 'other', name: 'Other'});
  ui.send({type: 'frame-info', valid: true, nodeId: 'root', name: 'Frame'});
  ui.send({...initial, type: 'frame-input-draft-loaded', draft: {motionJson: '{"old":true}'}});
  assert.equal(ui.elements.get('motion-paste-input').value, '');
  const current = ui.outgoing.filter(m => m.type === 'load-frame-input-draft').at(-1);
  const operation = ui.start();
  ui.send({...current, type: 'frame-input-draft-loaded', draft: {motionJson: '{"current":true}'}});
  assert.equal(ui.elements.get('motion-paste-input').value, '{"current":true}');
  assert(ui.outgoing.some(m => m.type === 'cancel-export' && m.operationId === operation.operationId));
  ui.send({type: 'zip-export-result', files: [], ...operation}); assert.equal(ui.downloads(), 0);
});
test('E1 UI: pasted motion is unverified, including syntactically valid empty JSON', () => {
  const ui = uiRuntime(); ui.elements.get('motion-paste-input').value = '{}';
  ui.context.updateMotionInputSection();
  assert.equal(ui.elements.get('motion-input-pill').textContent, 'Unverified');
  assert(!ui.elements.get('motion-auto-note').textContent.includes('higher fidelity'));
});

// Optional retained development observation, never a real Figma performance claim.
// Runtime initialization/compiler work is excluded; timings include mocked host awaits.
if (process.env.EXPORTER_PERFORMANCE_OUTPUT) {
  test('E1 performance: paired mocked exports retain bounded traversal work', async () => {
    const rows = [];
    for (const descendants of [10, 100, 1000]) {
      const samples = {baseline: [], candidate: []}; const traversals = {baseline: [], candidate: []};
      for (let trial = 0; trial < 6; trial++) {
        for (const label of trial % 2 ? ['candidate','baseline'] : ['baseline','candidate']) {
          const host = runtime(label === 'baseline' ? baselineJs : built.code, 'empty');
          host.root.children = Array.from({length: descendants}, (_, i) => scene('child:' + i, {type: 'RECTANGLE', fills: [solid()]}));
          vm.runInContext('globalThis.traversals = 0; const originalTraverse = traverseNodeTree; traverseNodeTree = function(...args) { globalThis.traversals++; return originalTraverse(...args); };', host.context);
          const start = performance.now();
          const result = await host.invoke('generate');
          if (label === 'candidate') await host.terminal(result.operationId);
          const duration = performance.now() - start;
          assert.equal(Object.keys(JSON.parse(result.packageJson).nodes).length, descendants + 1);
          assert.equal(host.context.traversals, label === 'baseline' ? 1 : 2);
          if (trial > 0) {samples[label].push(duration); traversals[label].push(host.context.traversals);}
        }
      }
      const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length / 2)];
      rows.push({descendants, samplesMs: samples, medianMs: Object.fromEntries(Object.entries(samples).map(([label, values]) => [label, median(values)])), sourceTraversals: traversals});
    }
    await writeFile(process.env.EXPORTER_PERFORMANCE_OUTPUT, JSON.stringify({date: '2026-10-22', environment: {node: process.version, platform: process.platform, arch: process.arch}, method: 'Alternating paired controller JSON exports in Node vm; one warm-up pair discarded, five pairs retained per flat scene; no images/fonts/preview IO; initialization excluded. Not Figma-host latency.', rows}, null, 2) + '\n');
  });
}

if (process.env.EXPORTER_E1_1_PERFORMANCE_OUTPUT) {
  test('E1.1 performance: paired healthy dev.1/dev.2 exports keep identical API/traversal counts', async () => {
    const rows = [];
    for (const descendants of [10, 100, 1000]) {
      const samplesMs = {dev1: [], dev2: []};
      for (let trial = 0; trial < 6; trial++) for (const label of trial % 2 ? ['dev2', 'dev1'] : ['dev1', 'dev2']) {
        const host = runtime(label === 'dev1' ? dev1Js : built.code, 'empty', {observeTraversal: true,
          configureRoot: root => {root.children = Array.from({length: descendants}, (_, i) => scene('child:' + i, {type: 'RECTANGLE', fills: [solid()]}));}});
        const start = performance.now(); const result = await host.invoke('generate'); await host.terminal(result.operationId);
        const ms = performance.now() - start;
        assert.equal(host.context.sourceTraversals, 2); assert.deepEqual(host.calls, ['fonts', 'relaunch:root']);
        if (trial > 0) samplesMs[label].push(ms);
      }
      const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length / 2)];
      rows.push({descendants, samplesMs, medianMs: {dev1: median(samplesMs.dev1), dev2: median(samplesMs.dev2)}, sourceTraversals: 2, fontEnumerations: 1});
    }
    await writeFile(process.env.EXPORTER_E1_1_PERFORMANCE_OUTPUT, JSON.stringify({date: '2026-10-22', environment: {node: process.version, platform: process.platform, arch: process.arch},
      method: 'Alternating paired Node-vm JSON exports; initialization excluded; one warm-up pair discarded, five samples each. Synthetic flat scenes; not Figma-host latency.', rows}, null, 2) + '\n');
  });
}

if (process.env.EXPORTER_E2A_PERFORMANCE_OUTPUT) {
  test('E2a performance: paired dev.2/dev.3 capture, serialization and bytes with identical host calls', async () => {
    const rows = [];
    const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length / 2)];
    for (const [descendants, heavy] of [[10, false], [100, false], [1000, false], [10, true], [100, true]]) {
      const samples = {dev2: [], dev3: []}; let apiCalls;
      for (let trial = 0; trial < 6; trial++) {
        const pairedCalls = {};
        for (const label of trial % 2 ? ['dev3', 'dev2'] : ['dev2', 'dev3']) {
          const host = runtime(label === 'dev2' ? dev2Js : built.code, 'empty', {observeTraversal: true, configureRoot: root => {
            root.children = Array.from({length: descendants}, (_, i) => {const n = scene('child:' + i, {type: 'RECTANGLE', fills: [solid()]}); if (heavy) appearanceHeavy(n); return n;});
          }});
          let bindingLookups = 0; let documentScans = 0; let captureMs = 0;
          host.figma.variables = new Proxy({}, {get() {bindingLookups++; throw Error('E2a may not resolve bindings');}});
          host.figma.root.findAll = () => {documentScans++; throw Error('E2a may not scan documents');};
          const originalCapture = host.context.captureExportSource;
          host.context.captureExportSource = function(...args) {const start = performance.now(); try {return originalCapture(...args);} finally {captureMs += performance.now() - start;}};
          const start = performance.now(); const result = await host.invoke('generate'); await host.terminal(result.operationId);
          const totalMs = performance.now() - start;
          const pkg = JSON.parse(result.packageJson); const startSerialization = performance.now(); const json = JSON.stringify(pkg); const serializationMs = performance.now() - startSerialization;
          assert.equal(host.context.sourceTraversals, 2); assert.equal(bindingLookups, 0); assert.equal(documentScans, 0);
          assert.equal(host.calls.filter(c => c === 'fonts').length, 1);
          pairedCalls[label] = host.calls; apiCalls = host.calls;
          if (trial > 0) samples[label].push({totalMs, captureMs, serializationMs, compactBytes: Buffer.byteLength(json), prettyBytes: Buffer.byteLength(result.packageJson)});
        }
        assert.deepEqual(pairedCalls.dev3, pairedCalls.dev2);
      }
      const medians = Object.fromEntries(Object.entries(samples).map(([label, values]) => [label, Object.fromEntries(Object.keys(values[0]).map(key => [key, median(values.map(v => v[key]))]))]));
      rows.push({descendants, heavy, samples, medians, sourceTraversals: 2, fontEnumerations: 1, bindingLookups: 0, documentScans: 0,
        hostCallCounts: apiCalls.reduce((counts, call) => {counts[call] = (counts[call] || 0) + 1; return counts;}, {}),
        captureOverheadMs: medians.dev3.captureMs - medians.dev2.captureMs, compactGrowthBytes: medians.dev3.compactBytes - medians.dev2.compactBytes});
    }
    await writeFile(process.env.EXPORTER_E2A_PERFORMANCE_OUTPUT, JSON.stringify({date: '2026-10-22', environment: {node: process.version, platform: process.platform, arch: process.arch},
      method: 'Alternating paired Node-vm JSON controller exports, initialization excluded, warm-up discarded, five pairs per case. Capture time sums both source captures (traversal/normalization/detachment/fingerprint); serialization measures compact JSON.stringify on the resulting package. Total includes mocked awaits. Flat and appearance-heavy synthetic scenes; no Figma-host timing or fidelity claim.', rows}, null, 2) + '\n');
  });
}
