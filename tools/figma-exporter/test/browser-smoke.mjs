import {unzipSync} from 'fflate';
// Optional test-only browser check. Uses the repository's installed Playwright;
// it is deliberately outside the standalone plugin's dependency/build graph.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const {version: producerVersion} = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({headless: true});
const checks = [];
try {
  const page = await browser.newPage({viewport: {width: 380, height: 900}, acceptDownloads: true});
  const errors = []; const downloads = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('download', download => downloads.push(download));
  await page.setContent(await readFile(new URL('../src/ui.html', import.meta.url), 'utf8'));
  const send = message => page.evaluate(message => window.dispatchEvent(new MessageEvent('message', {data: {pluginMessage: message}})), message);
  await send({type: 'plugin-version', version: producerVersion});
  await send({type: 'frame-info', valid: true, nodeId: 'browser-root', name: 'Browser test', nodeType: 'FRAME', width: 100, height: 100, descendantCount: 0});
  await send({type: 'action-state', actions: {generate: {enabled: true}, 'generate-zip': {enabled: true}}});
  await page.locator('#row-motion-input').click();
  await page.locator('#motion-paste-input').fill('{}');
  assert.equal(await page.locator('#motion-input-pill').textContent(), 'Unverified');
  checks.push('Pasted JSON displays Unverified in the real DOM.');
  async function start() {
    await page.locator('#primary-btn').click();
    const getIdentity = () => page.evaluate(() => ({operationId: pendingOperationId, rootNodeId: currentFrameId, inputRevision, captureId: pendingOperationId + ':source'}));
    let identity = await getIdentity();
    assert(identity.operationId);
    await send({type: 'export-job-status', state: 'running', ...identity});
    if (await page.evaluate(() => packageState === 'generating')) {
      await send({type: 'export-result', packageJson: '{}', motionJson: '{}', diagnostics: [], summary: {}, ...identity});
      await page.locator('#primary-btn').click();
      identity = await getIdentity();
      await send({type: 'export-job-status', state: 'running', ...identity});
    }
    return identity;
  }
  const old = await start();
  await page.locator('#motion-paste-input').fill('{"new":true}');
  await send({type: 'zip-export-result', files: [], diagnostics: [], ...old});
  assert.equal(await page.evaluate(() => pendingOperationId), null);
  assert.equal(downloads.length, 0);
  checks.push('Editing an input invalidates the pending operation; its stale result does not download.');

  const failed = await start();
  await send({type: 'zip-export-result', files: [{path: 'preview.png', b64: 'invalid^'}], diagnostics: [], ...failed});
  await send({type: 'export-job-status', state: 'succeeded', ...failed});
  assert.equal(await page.evaluate(() => packageState), 'failed');
  assert.match(await page.locator('#footer-status').textContent(), /Could not build or download/);
  assert.equal(await page.locator('#primary-btn').isEnabled(), true);
  assert.equal(downloads.length, 0);
  checks.push('Native browser base64 failure stays failed after backend success and enables retry.');

  const previewFailed = await start();
  await send({type: 'export-job-status', state: 'failed', code: 'PREVIEW_CAPTURE_FAILED',
    message: 'Could not capture the source preview. Retry the export.', ...previewFailed});
  assert.equal(await page.evaluate(() => packageState), 'failed');
  assert.match(await page.locator('#footer-status').textContent(), /Could not capture the source preview/);
  assert.equal(await page.locator('#primary-btn').isEnabled(), true);
  assert.equal(downloads.length, 0);
  checks.push('A controller preview-failure message shows an actionable error, starts no download and permits retry.');

  if (process.env.EXPORTER_BROWSER_MESSAGES_INPUT) {
    const recorded = JSON.parse(await readFile(process.env.EXPORTER_BROWSER_MESSAGES_INPUT, 'utf8'));
    const operationId = await page.evaluate(() => { startExportOperation('generate', {}); return pendingOperationId; });
    const identity = {operationId, rootNodeId: 'browser-root', inputRevision: await page.evaluate(() => inputRevision), captureId: operationId + ':source'};
    await send({type: 'export-job-status', state: 'running', ...identity});
    await send({type: 'export-result', packageJson: '{}', motionJson: '{}', diagnostics: recorded.diagnostics, summary: {}, ...identity});
    assert.match(await page.locator('#pkg-notes-list').textContent(), /mixed fills/);
    assert.match(await page.locator('#pkg-notes-list').textContent(), /could not be completely captured/);
    assert.match(await page.locator('#pkg-diag-counts').textContent(), /warning/i);
    assert.equal(downloads.length, 0);
    checks.push('Current-controller mixed/partial warnings render through the existing package diagnostics display.');
    const captureFailed = await start();
    await send({...recorded.failure, ...captureFailed});
    assert.equal(await page.evaluate(() => packageState), 'failed');
    assert.match(await page.locator('#footer-status').textContent(), /Could not capture fills/);
    assert.equal(await page.locator('#primary-btn').isEnabled(), true);
    assert.equal(downloads.length, 0);
    checks.push('Current-controller SOURCE_CAPTURE_FAILED shows an actionable error with no download; the subsequent retry downloads successfully.');
  }

  let actualControllerZip;
  if(process.env.EXPORTER_RESOURCE_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_RESOURCE_BROWSER_MESSAGES_INPUT,'utf8'));
    if(process.env.EXPORTER_E2C_BROWSER_MESSAGES_INPUT){Object.assign(recorded,JSON.parse(await readFile(process.env.EXPORTER_E2C_BROWSER_MESSAGES_INPUT,'utf8')));actualControllerZip=recorded.success;}
    const operationId=await page.evaluate(()=>{startExportOperation('generate',{});return pendingOperationId;});
    const identity={operationId,rootNodeId:'browser-root',inputRevision:await page.evaluate(()=>inputRevision),captureId:operationId+':source'};
    await send({type:'export-job-status',state:'running',...identity});
    await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:recorded.diagnostics,summary:{},...identity});
    assert.match(await page.locator('#pkg-notes-list').textContent(),/intrinsic image dimensions are unknown/);
    checks.push('Current-controller dimension warnings use the existing diagnostic display.');
    const failed=await start();await send({...recorded.failure,...failed});
    assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);
    assert.match(await page.locator('#footer-status').textContent(),/Required image or SVG resources could not be captured/);
    assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);
    checks.push('Current-controller RESOURCE_CAPTURE_FAILED clears stale output, blocks downloading and enables retry.');
  }

  if(process.env.EXPORTER_E3A_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_E3A_BROWSER_MESSAGES_INPUT,'utf8'));
    const identity=await start();await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:recorded.diagnostics,summary:{},...identity});
    assert.match(await page.locator('#pkg-notes-list').textContent(),/exact source geometry is retained/);
    const failed=await start();await send({...recorded.failure,...failed});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);
    actualControllerZip=recorded.success;checks.push('Current geometry capture diagnostics display; unreadable geometry clears output, blocks download and permits retry.');
  }
  if(process.env.EXPORTER_E3B_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_E3B_BROWSER_MESSAGES_INPUT,'utf8'));
    const identity=await start();await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:recorded.diagnostics,summary:{},...identity});
    assert.match(await page.locator('#pkg-notes-list').textContent(),/Advanced layout metadata is retained/);
    const failed=await start();await send({...recorded.failure,...failed});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);assert.match(await page.locator('#footer-status').textContent(),/GRID or unrecognized layout cannot be exported/);
    checks.push('Current layout warnings display; GRID clears stale output, blocks download and enables retry.');
    const unreadable=await start();await send({...recorded.captureFailure,...unreadable});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);assert.match(await page.locator('#footer-status').textContent(),/Could not capture layout/);
    actualControllerZip=recorded.success;checks.push('Unreadable current layout capture fails without download; corrected retry is ready for exact ZIP comparison.');
  }
  if(process.env.EXPORTER_E3C_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_E3C_BROWSER_MESSAGES_INPUT,'utf8'));
    const identity=await start();await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:recorded.diagnostics,summary:{},...identity});assert.match(await page.locator('#pkg-notes-list').textContent(),/Background roles are retained/);
    const failed=await start();await send({...recorded.failure,...failed});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);assert.match(await page.locator('#footer-status').textContent(),/Could not capture page backgrounds/);
    actualControllerZip=recorded.success;checks.push('Current background-role warnings display; unreadable page capture clears output, blocks downloading and permits corrected retry.');
  }
  if(process.env.EXPORTER_E4A_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_E4A_BROWSER_MESSAGES_INPUT,'utf8'));
    const identity=await start();await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:recorded.diagnostics,summary:{},...identity});assert.match(await page.locator('#pkg-notes-list').textContent(),/available-font list does not contain/);
    const failed=await start();await send({...recorded.failure,...failed});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);assert.match(await page.locator('#footer-status').textContent(),/Could not check font availability/);
    actualControllerZip=recorded.success;checks.push('Current missing-font warnings display; unknown enumeration clears output, blocks download and permits corrected retry.');
  }
  if(process.env.EXPORTER_E4B_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_E4B_BROWSER_MESSAGES_INPUT,'utf8'));
    const identity=await start();await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:recorded.diagnostics,summary:{},...identity});assert.match(await page.locator('#pkg-notes-list').textContent(),/Rich text evidence is retained separately/);
    const failed=await start();await send({...recorded.failure,...failed});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);assert.match(await page.locator('#footer-status').textContent(),/Could not capture complete text evidence/);
    actualControllerZip=recorded.success;checks.push('Current text limitations display; failed rich capture clears output, blocks download and permits corrected retry.');
  }
  if(process.env.EXPORTER_E4C_BROWSER_MESSAGES_INPUT){
    const recorded=JSON.parse(await readFile(process.env.EXPORTER_E4C_BROWSER_MESSAGES_INPUT,'utf8'));
    const identity=await start();await send({type:'export-result',packageJson:'{}',motionJson:'{}',diagnostics:[...recorded.diagnostics,...recorded.failure.diagnostics.filter(d=>d.code.startsWith('SOURCE_FIELD_'))],summary:{},...identity});assert.match(await page.locator('#pkg-notes-list').textContent(),/field declaration evidence is retained/i);
    const failed=await start();await send({...recorded.failure,...failed});assert.equal(await page.evaluate(()=>packageState),'failed');assert.equal(await page.locator('#primary-btn').isEnabled(),true);assert.equal(await page.locator('#package-output').inputValue(),'');assert.equal(downloads.length,0);
    actualControllerZip=recorded.success;checks.push('Current field evidence displays; unchanged empty-image failure clears output, blocks download and permits corrected retry.');
  }
  const current = await start();
  const downloaded = page.waitForEvent('download');
  await send({type: 'zip-export-result', frameName: 'Browser test', pluginVersion: producerVersion,
    files: [{path: 'template.json', text: '{"browserTest":true}'}], diagnostics: [], summary: {motionStatus: 'manual'}, ...actualControllerZip, ...current});
  const download = await downloaded;
  assert.equal(await download.failure(), null);
  const bytes = await readFile(await download.path());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  if(actualControllerZip){const entries=unzipSync(bytes);assert.equal(Object.keys(entries).length,actualControllerZip.files.length);for(const f of actualControllerZip.files)assert.deepEqual(Buffer.from(entries[f.path]),f.b64==null?Buffer.from(f.text??''):Buffer.from(f.b64,'base64'));}
  assert.equal(downloads.length, 1);
  assert.equal(await page.evaluate(() => packageState), 'ready');
  assert.equal(await page.locator('#zip-pill').textContent(), 'Download started');
  assert.match(await page.locator('#zip-sublabel').textContent(), /validate the package in Studio/);
  checks.push(actualControllerZip?`Corrected retry downloads one actual ${producerVersion} ZIP; every browser-downloaded member matches controller bytes.`:'The Generate then Export ZIP workflow creates one real browser ZIP download with a local-file header and a Download started label.');
  assert.deepEqual(errors, []);
  const result = {date: new Date().toISOString(), producerVersion, browser: 'headless Chromium', version: browser.version(), surface: 'standalone production UI HTML with synthetic controller messages', checks, pageErrors: errors,
    limitations: 'Not a Figma-host run, source package, renderer import, geometry or pixel-fidelity test.'};
  if (process.env.EXPORTER_BROWSER_OUTPUT) await writeFile(process.env.EXPORTER_BROWSER_OUTPUT, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} finally {await browser.close();}
