// Compare the schema modules emitted with Core's production build configuration
// against both canonical JSON files, including property order used by diagnostics.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const core = path.resolve(import.meta.dirname, "../../packages/template-core");
const temp = await mkdtemp(path.join(tmpdir(), "core-schema-check-"));
try {
  const files = [1, 2].map((version) =>
    path.join(core, "src/schema", `template-package-v${version}.schema.json`)
  );
  const entry = path.join(temp, "schemas.ts");
  await writeFile(
    entry,
    files
      .map(
        (file, i) =>
          `export {default as v${i + 1}} from ${JSON.stringify(file)};`
      )
      .join("\n")
  );
  execFileSync(
    "pnpm",
    ["exec", "tsup", entry, "--out-dir", temp, "--format", "esm"],
    { cwd: core }
  );
  const output = (await readdir(temp)).find((file) =>
    /^schemas\.m?js$/.test(file)
  );
  assert(output);
  const emitted = await import(pathToFileURL(path.join(temp, output)).href);
  for (const [i, file] of files.entries()) {
    const source = JSON.parse(await readFile(file, "utf8"));
    assert.equal(
      JSON.stringify(emitted[`v${i + 1}`]) === JSON.stringify(source),
      true,
      file
    );
  }
  console.log(
    "Both emitted schema objects exactly match the canonical JSON, including key order."
  );
} finally {
  await rm(temp, { recursive: true, force: true });
}
