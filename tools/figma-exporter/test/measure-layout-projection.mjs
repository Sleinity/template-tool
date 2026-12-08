// Paired cost of the exact layout projection used on a changed renderer package.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  createZipBundleReader,
  loadTemplatePackageBundleSource,
  createCanonicalSceneGraph,
} from "@sleinity/template-core";
import { createRendererLayoutScene } from "@sleinity/template-core/renderer-internal";
const [file, output] = process.argv.slice(2);
const bytes = await readFile(file);
const source = loadTemplatePackageBundleSource(
  createZipBundleReader(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  )
);
assert(source.valid);
const pkg = source.packageValue;
const before = () => createCanonicalSceneGraph(pkg).graph,
  after = () => createRendererLayoutScene(pkg);
assert.deepEqual(after(), before());
const samples = { before: [], after: [] };
for (let i = 0; i < 42; i++) {
  const node = Object.values(pkg.nodes).find((n) => n.type === "TEXT");
  node.text.characters = "Projection sample " + i;
  for (const mode of i % 2 ? ["after", "before"] : ["before", "after"]) {
    const start = performance.now(),
      graph = (mode === "after" ? after : before)(),
      ms = performance.now() - start;
    assert.equal(
      graph.nodes[node.id].text.characters.value,
      node.text.characters
    );
    if (i >= 2) samples[mode].push(ms);
  }
}
assert.deepEqual(after(), before());
const stats = (values) => {
  const v = values.toSorted((a, b) => a - b);
  return { median: v[19], p95: v[37] };
};
const result = {
  zipSha256: createHash("sha256").update(bytes).digest("hex"),
  method:
    "40 alternating pairs after two warmups; complete layout scene projection on changing text, outside browser. No per-keystroke latency claim.",
  beforeMs: stats(samples.before),
  afterMs: stats(samples.after),
  samples,
};
await writeFile(output, JSON.stringify(result, null, 2) + "\n");
console.log(result.beforeMs, result.afterMs);
