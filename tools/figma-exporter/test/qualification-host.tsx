// Browser-only qualification host. Bundled against either released archives or current sources.
import React, { createRef } from "react";
import { createRoot } from "react-dom/client";
import {
  appendTemplateSourcesV2,
  runTemplatePackageImportPipelineV2,
} from "@sleinity/template-browser/importer";
import {
  createTemplateSessionV2,
  createTemplateFieldFamilySessionV2,
} from "@sleinity/template-browser/session";
import { uploadExactManagedFontForRequirement } from "@sleinity/template-browser/fonts";
import { IndexedDbTemplateSessionRepositoryV2 } from "@sleinity/template-browser/persistence";
import {
  TemplateFieldSessionRendererV2,
  type TemplateFieldSessionRendererV2Handle,
} from "@sleinity/template-react/editor";

const repository = new IndexedDbTemplateSessionRepositoryV2();
const sessionOptions = { repository };
const root = createRoot(document.getElementById("root")!);
const ref = createRef<TemplateFieldSessionRendererV2Handle>();
let rendererCommits = 0;
let lastImportMs = 0;
let session:
  | ReturnType<typeof createTemplateSessionV2>
  | ReturnType<typeof createTemplateFieldFamilySessionV2>;
async function ingest(id: string) {
  const buffer = await (await fetch("/" + id)).arrayBuffer();
  const started = performance.now();
  const result = await runTemplatePackageImportPipelineV2({
    format: "zip",
    sourceId: id,
    sourceName: id + ".zip",
    buffer,
  });
  lastImportMs = performance.now() - started;
  if (!result.package || result.status !== "ready") {
    result.dispose();
    throw Error("Import failed for " + id);
  }
  const staging = createTemplateSessionV2();
  try {
    const pkg = structuredClone(result.package);
    const view = staging.load(pkg).rendererPackage!;
    for (const requirement of pkg.fontRequirements ?? []) {
      const upload = await uploadExactManagedFontForRequirement(
        view,
        requirement.id,
        await (await fetch("/font")).arrayBuffer(),
        { fileName: "RethinkSans-SemiBold.ttf" }
      );
      pkg.fontRequirements = upload.packageValue.fontRequirements;
      for (const [key, asset] of Object.entries(upload.packageValue.assets))
        if (asset.type === "font") pkg.assets[key] = asset;
    }
    return { id, name: id, packageValue: pkg, dispose: result.dispose };
  } catch (error) {
    result.dispose();
    throw error;
  } finally {
    staging.dispose();
  }
}
function mount(next: typeof session) {
  const old = session;
  session = next;
  root.render(
    <React.Profiler id="renderer" onRender={() => rendererCommits++}>
      <TemplateFieldSessionRendererV2
        session={session}
        ref={ref}
        mode="editor"
      />
    </React.Profiler>
  );
  old?.dispose();
}
Object.assign(window, {
  probe: {
    metrics: () => ({ rendererCommits, lastImportMs }),
    async open(ids: string[]) {
      const inputs: Awaited<ReturnType<typeof ingest>>[] = [];
      try {
        for (const id of ids) inputs.push(await ingest(id));
        if (ids.length === 1) {
          const next = createTemplateSessionV2(sessionOptions);
          next.load(inputs[0].packageValue);
          mount(next);
        } else
          mount(
            appendTemplateSourcesV2(
              null,
              [],
              inputs,
              "Qualification",
              {},
              { single: sessionOptions, family: sessionOptions }
            )
          );
      } finally {
        inputs.forEach((item) => item.dispose());
      }
    },
    set(text: string) {
      return session
        .getFieldControllers()
        .find((f) => f.type === "textarea")!
        .setValue(text).accepted;
    },
    reset() {
      return session
        .getFieldControllers()
        .find((f) => f.type === "textarea")!
        .reset().accepted;
    },
    select(id: string) {
      if ("selectVariant" in session) session.selectVariant(id);
    },
    ready() {
      return (
        session?.getSnapshot().readiness.exportReady &&
        ref.current?.getRenderIdentity()?.readiness === "ready"
      );
    },
    state() {
      const s = session.getSnapshot();
      return {
        readiness: s.readiness,
        fields: session
          .getFieldControllers()
          .map((f) => [f.id, f.type, f.value]),
        version: s.rendererPackage?.source?.pluginVersion,
      };
    },
    async save() {
      return (await session.save()).id;
    },
    async reopen(id: string, family: boolean) {
      const next = family
        ? createTemplateFieldFamilySessionV2(sessionOptions)
        : createTemplateSessionV2(sessionOptions);
      await next.loadSaved(id);
      mount(next);
    },
    async png() {
      const deadline = performance.now() + 20000;
      while (
        !session.getSnapshot().readiness.exportReady ||
        ref.current?.getRenderIdentity()?.readiness !== "ready"
      ) {
        if (performance.now() > deadline)
          throw Error("Timed out waiting for current renderer evidence");
        await new Promise(requestAnimationFrame);
      }
      return (await ref.current!.exportPng({ download: false })).pngDataUrl;
    },
  },
});
