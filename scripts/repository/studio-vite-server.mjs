import path from "node:path";
import { createServer } from "vite";
import { r07RetainedPlugin } from "../r07/retained-plugin.mjs";
import { retainedSourcePlugin } from "../text-geometry/retained-source-plugin.mjs";

export const studioRoot = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "apps",
  "studio",
);

export function createStudioViteServer({
  port = 0,
  strictPort = false,
  logLevel = "error",
  plugins = [],
} = {}) {
  return createServer({
    root: studioRoot,
    plugins: [...plugins, ...(process.env.R07_RETAINED_VARIANT ? [r07RetainedPlugin(process.env.R07_RETAINED_VARIANT)] : []), ...(process.env.EDITOR_RETAINED_SOURCE_IDENTITY
      ? [retainedSourcePlugin(process.env.EDITOR_RETAINED_SOURCE_IDENTITY)]
      : [])],
    logLevel,
    define: {
      "import.meta.env.VITE_TEMPLATE_PACKAGE_FONT_SETUP_HARNESS":
        JSON.stringify("true"),
    },
    server: {
      host: "127.0.0.1",
      port,
      strictPort,
    },
  });
}

/** Re-enter the same opt-in fidelity app after its internal navigation drops the query. */
export async function reloadSingleTemplateFidelityPage(page) {
  const route = new URL(page.url());
  route.searchParams.set("studio-mode", "single-template-fidelity");
  if (route.href === page.url()) await page.reload({waitUntil:"domcontentloaded"});
  else await page.goto(route.href, {waitUntil:"domcontentloaded"});
}
