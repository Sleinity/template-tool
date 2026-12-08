import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import App from "./App";
import * as bundleApi from "@sleinity/template-core";
import * as importApi from "@sleinity/template-browser/importer";
import type {TemplatePackageImportPipelineInput} from "../../../packages/template-browser/test/legacyImporter";
import type {SavedTemplateRecord} from "../../../packages/template-browser/test/legacyEntry";
import { TemplatePackageImportFlow } from "./views/TemplatePackageImportFlow";

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

type RetiredJsonImportVariantRemoved = Extract<
  TemplatePackageImportPipelineInput,
  { format: "legacy-json" }
> extends never
  ? true
  : false;
const retiredJsonImportVariantRemoved: RetiredJsonImportVariantRemoved = true;
type RetiredSavedSourceKindsRemoved = Extract<
  SavedTemplateRecord["source"]["type"],
  "figma" | "package-json" | "legacy-package-json"
> extends never
  ? true
  : false;
const retiredSavedSourceKindsRemoved: RetiredSavedSourceKindsRemoved = true;

const appMarkup = renderToStaticMarkup(createElement(App));
const importMarkup = renderToStaticMarkup(
  createElement(TemplatePackageImportFlow, {
    onCancel: () => undefined,
    onAddTemplate: () => undefined,
  }),
);

assert(
  appMarkup.includes("Library") &&
    appMarkup.includes("Add template") &&
    appMarkup.includes("mt-workspace") && appMarkup.includes("Open Library") &&
    !appMarkup.includes("studio-draft-title"),
  "Studio starts in the workspace with Library access and the Add template action.",
);
assert(
  importMarkup.includes("Template setup") &&
    importMarkup.includes("Choose template ZIP") &&
    !importMarkup.includes("Choose Import Format") &&
    !importMarkup.includes("Add JSON Package") &&
    !importMarkup.includes("Upload JSON Package"),
  "The importer should open directly as a ZIP-only package flow.",
);
assert(
  !appMarkup.includes("Legacy JSX") &&
    !importMarkup.includes("Legacy JSX") &&
    !importMarkup.includes("Paste JSX") &&
    !importMarkup.includes("Template Package JSON import"),
  "No JSX or retired package-source importer entry point should remain.",
);
assert(
  retiredJsonImportVariantRemoved &&
    retiredSavedSourceKindsRemoved &&
    !("adaptLegacyJsonTemplatePackageSource" in bundleApi) &&
    !("buildPackageImportResult" in importApi),
  "Retired package-source adapters and active source variants must not be exported.",
);
