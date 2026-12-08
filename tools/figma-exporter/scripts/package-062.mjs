// Stage the qualification builds without overwriting the installed 0.6.1 or RC.2 plugin.
import assert from "node:assert/strict";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { zipSync, strToU8 } from "fflate";
import { buildPlugin, projectRoot, sha256 } from "./build-lib.mjs";

assert(
  process.argv[2],
  "Supply an output directory for the two qualification archives."
);
const output = path.resolve(process.argv[2]);
const temp = await mkdtemp(path.join(projectRoot, ".qualification-build-"));
try {
  for (const name of [
    "baseline",
    "src",
    "tsconfig.json",
    "package.json",
    "manifest.json",
    "pnpm-lock.yaml",
    "scripts/build.mjs",
    "scripts/build-lib.mjs",
  ]) {
    await mkdir(path.dirname(path.join(temp, name)), { recursive: true });
    await cp(path.join(projectRoot, name), path.join(temp, name), {
      recursive: true,
    });
  }
  await symlink(
    path.join(projectRoot, "node_modules"),
    path.join(temp, "node_modules"),
    "dir"
  );
  await mkdir(output, { recursive: true });
  for (const version of ["0.6.2-rc.2", "0.6.2"]) {
    if (version === "0.6.2") {
      const file = path.join(temp, "src/code.ts"),
        source = await readFile(file, "utf8");
      assert(source.includes("const PLUGIN_VERSION = '0.6.2-rc.2'"));
      await writeFile(
        file,
        source.replace(
          "const PLUGIN_VERSION = '0.6.2-rc.2'",
          "const PLUGIN_VERSION = '0.6.2'"
        )
      );
      const pkgFile = path.join(temp, "package.json"),
        pkg = JSON.parse(await readFile(pkgFile));
      assert.equal(pkg.version, "0.6.2-rc.2");
      pkg.version = version;
      await writeFile(pkgFile, JSON.stringify(pkg, null, 2) + "\n");
    }
    const outDir = path.join(temp, "dist-next");
    const first = await buildPlugin({ root: temp, outDir });
    assert.deepEqual(first, await buildPlugin({ root: temp, outDir }));
    const files = {};
    for (const name of [
      "manifest.json",
      "code.js",
      "ui.html",
      "build-identity.json",
    ]) {
      files[name] = await readFile(path.join(outDir, name));
      if (version === "0.6.2-rc.2")
        assert.deepEqual(
          files[name],
          await readFile(path.join(projectRoot, "dist-next", name))
        );
    }
    files["INSTALL.txt"] = strToU8(
      "Local qualification build " +
        version +
        ". Unzip, then select Plugins > Development > Import plugin from manifest in Figma desktop. Select manifest.json in this directory. Use with the matching candidate SDK.\n"
    );
    const archive = zipSync(files, { mtime: new Date(2000, 0, 1), level: 6 });
    await writeFile(
      path.join(output, "exporter-" + version + "-qualification.zip"),
      archive
    );
    console.log(version, sha256(archive));
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
