// Emit common schema definitions once in the packed Core library. The checked-in
// JSON documents remain the complete inputs for validators and source tooling.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "tsup";

const sharedModule = "sdk-build:shared-schema-definitions";
const filenames = [
  "template-package-v1.schema.json",
  "template-package-v2.schema.json",
];
type Schema = { $defs: Record<string, unknown> };

export default defineConfig({
  esbuildPlugins: [
    {
      name: "share-identical-schema-definitions",
      setup(build) {
        const directory = path.resolve("src/schema");
        const files = filenames.map((filename) =>
          path.join(directory, filename)
        );
        let schemas: Schema[];
        let shared: string[];
        build.onStart(async () => {
          schemas = await Promise.all(
            files.map(async (file) => JSON.parse(await readFile(file, "utf8")))
          );
          shared = Object.keys(schemas[0].$defs).filter(
            (key) =>
              JSON.stringify(schemas[0].$defs[key]) ===
              JSON.stringify(schemas[1].$defs[key])
          );
        });
        build.onResolve(
          { filter: /^sdk-build:shared-schema-definitions$/ },
          () => ({
            path: sharedModule,
            namespace: "schema-build",
          })
        );
        build.onLoad({ filter: /.*/, namespace: "schema-build" }, () => ({
          contents: shared
            .map(
              (key, i) =>
                `export const d${i} = ${JSON.stringify(schemas[0].$defs[key])};`
            )
            .join("\n"),
          watchFiles: files,
        }));
        build.onLoad(
          { filter: /template-package-v[12]\.schema\.json$/ },
          (args) => {
            const index = files.indexOf(args.path);
            if (index === -1) return;
            const { $defs, ...header } = schemas[index];
            const definitions = Object.entries($defs).map(([key, value]) => {
              const position = shared.indexOf(key);
              return (
                JSON.stringify(key) +
                ":" +
                (position < 0 ? JSON.stringify(value) : `shared.d${position}`)
              );
            });
            return {
              contents: `import * as shared from "${sharedModule}";\nexport default {...${JSON.stringify(
                header
              )}, "$defs":{${definitions.join(",")}}};`,
              loader: "js",
              watchFiles: files,
            };
          }
        );
      },
    },
  ],
});
