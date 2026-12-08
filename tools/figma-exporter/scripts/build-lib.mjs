import {createHash} from 'node:crypto';
import {readFile, mkdir, writeFile, rename, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export async function verifyBaseline(root = projectRoot) {
  const metadata = JSON.parse(await readFile(path.join(root, 'baseline/source.json'), 'utf8'));
  if (metadata.archiveSha256 !== '6437664b7d139770b3b4fd98a1009ff9c304b2b29d67d657ec165e3282fc9570') {
    throw new Error('The supplied baseline archive identity changed. Retain it as historical evidence.');
  }
  for (const [name, expected] of Object.entries(metadata.members)) {
    if (path.basename(name) !== name) throw new Error('Baseline member must be a filename.');
    const bytes = await readFile(path.join(root, 'baseline/0.6.1', name));
    if (bytes.length !== expected.bytes || sha256(bytes) !== expected.sha256) {
      throw new Error(`Immutable baseline member changed: ${name}`);
    }
  }
  return metadata;
}

export function compile(source, options) {
  const result = ts.transpileModule(source, {
    fileName: 'code.ts', reportDiagnostics: true,
    compilerOptions: {...options, noEmit: false, sourceMap: false, inlineSourceMap: false,
      removeComments: true, newLine: ts.NewLineKind.LineFeed},
  });
  const errors = result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? [];
  if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, diagnosticHost));
  return result.outputText;
}

const diagnosticHost = {
  getCanonicalFileName: file => file,
  getCurrentDirectory: () => projectRoot,
  getNewLine: () => '\n',
};

export async function buildPlugin({root = projectRoot, outDir} = {}) {
  const baseline = await verifyBaseline(root);
  const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
  if (diagnostics.some(d => d.category === ts.DiagnosticCategory.Error)) {
    throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, diagnosticHost));
  }
  const code = await readFile(path.join(root, 'src/code.ts'), 'utf8');
  const packageValue = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const sourceFile = ts.createSourceFile('code.ts', code, ts.ScriptTarget.Latest, true);
  let producerVersion;
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText(sourceFile) === 'PLUGIN_VERSION' && declaration.initializer && ts.isStringLiteral(declaration.initializer)) {
        producerVersion = declaration.initializer.text;
      }
    }
  }
  if (!producerVersion || producerVersion !== packageValue.version) throw new Error('Source/package producer versions disagree.');
  const outputName = packageValue.exporterBuild?.outDir;
  if (!outputName || path.basename(outputName) !== outputName) throw new Error('exporterBuild.outDir must be a local directory name.');
  outDir ??= path.join(root, outputName);
  const ui = await readFile(path.join(root, 'src/ui.html'));
  const manifestBytes = await readFile(path.join(root, 'manifest.json'));
  const manifest = JSON.parse(manifestBytes);
  if (manifest.main !== 'code.js' || manifest.ui !== 'ui.html' || manifest.documentAccess !== 'dynamic-page') {
    throw new Error('The development manifest must use local code.js, ui.html and dynamic-page.');
  }
  const js = compile(code, parsed.options);
  const files = {'code.js': js, 'ui.html': ui, 'manifest.json': manifestBytes};
  const identity = {
    schemaVersion: 1,
    reconstruction: 'Local build of supplied concatenated source; original build inputs unavailable.',
    producerVersion,
    baselineArchiveSha256: baseline.archiveSha256,
    compiler: {name: 'typescript', version: ts.version, target: ts.ScriptTarget[parsed.options.target]},
    sources: {
      'src/code.ts': sha256(code), 'src/ui.html': sha256(ui), 'manifest.json': sha256(manifestBytes),
      'tsconfig.json': sha256(await readFile(path.join(root, 'tsconfig.json'))),
      'pnpm-lock.yaml': sha256(await readFile(path.join(root, 'pnpm-lock.yaml'))),
      'scripts/build-lib.mjs': sha256(await readFile(path.join(root, 'scripts/build-lib.mjs'))),
      'scripts/build.mjs': sha256(await readFile(path.join(root, 'scripts/build.mjs'))),
      'baseline/source.json': sha256(await readFile(path.join(root, 'baseline/source.json'))),
      'package.json': sha256(await readFile(path.join(root, 'package.json'))),
    },
    files: Object.fromEntries(Object.entries(files).map(([name, value]) =>
      [name, {bytes: Buffer.byteLength(value), sha256: sha256(value)}])),
  };
  files['build-identity.json'] = JSON.stringify(identity, null, 2) + '\n';
  // Compile/type-check first. Publish only complete files; no manifest shell command is used.
  await mkdir(outDir, {recursive: true});
  for (const [name, value] of Object.entries(files)) {
    const temporary = path.join(outDir, `.${name}.tmp`);
    try {
      await writeFile(temporary, value);
      await rename(temporary, path.join(outDir, name));
    } finally { await rm(temporary, {force: true}); }
  }
  return identity;
}
