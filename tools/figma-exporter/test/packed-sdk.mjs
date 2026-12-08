// Resolve supported entries to the extracted qualification archives, without workspace SDK fallback.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";

export async function qualificationEntries(
  repo,
  temp,
  archiveDirectory,
  expectedHashes
) {
  const alias = [],
    hashes = {};
  const files = archiveDirectory ? await readdir(archiveDirectory) : [];
  let archiveVersion;
  for (const name of ["core", "browser", "react"]) {
    const pkg = "@sleinity/template-" + name;
    let directory = path.join(repo, "packages", "template-" + name);
    if (archiveDirectory) {
      const matches = files.filter(
        (file) =>
          file.startsWith("sleinity-template-" + name + "-") &&
          file.endsWith(".tgz")
      );
      assert.equal(matches.length, 1, "Supply exactly one archive for " + pkg);
      const file = path.resolve(archiveDirectory, matches[0]);
      hashes[name] = createHash("sha256")
        .update(await readFile(file))
        .digest("hex");
      if (expectedHashes) assert.equal(hashes[name], expectedHashes[name]);
      directory = path.join(temp, name);
      await mkdir(directory, { recursive: true });
      execFileSync("tar", [
        "-xzf",
        file,
        "--strip-components=1",
        "-C",
        directory,
      ]);
    }
    const manifest = JSON.parse(
      await readFile(path.join(directory, "package.json"))
    );
    if (archiveDirectory) {
      assert.equal(manifest.name, pkg, "Unexpected packed package identity");
      archiveVersion ??= manifest.version;
      assert.equal(
        manifest.version,
        archiveVersion,
        "SDK archives must share a release version"
      );
    }
    for (const [entry, value] of Object.entries(manifest.exports).sort(
      ([a], [b]) => b.length - a.length
    )) {
      const suffix = entry.slice(1);
      const target = archiveDirectory
        ? value.import
        : "src/" + (suffix.slice(1) || "index");
      alias.push({
        find: pkg + suffix,
        replacement: path.join(directory, target),
      });
    }
  }
  return { alias, hashes };
}
