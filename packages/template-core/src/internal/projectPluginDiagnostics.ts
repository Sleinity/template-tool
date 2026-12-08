import type { TemplatePackageDiagnostic } from "../types";

const sourceAssetSizeAdvisories = new Set([
  "LARGE_ASSET",
  "LARGE_EMBEDDED_ASSET",
  "LARGE_EXTERNAL_ASSET",
]);

/** Classify the exporter recommendation for consumers while retaining its raw source record. */
export function projectPluginDiagnostics(
  diagnostics: TemplatePackageDiagnostic[] = [],
): TemplatePackageDiagnostic[] {
  return diagnostics.map((diagnostic) =>
    diagnostic.severity === "warning" && sourceAssetSizeAdvisories.has(diagnostic.code)
      ? {
          ...diagnostic,
          severity: "info",
          message: "A source asset exceeds the recommended size and may take longer to load.",
        }
      : diagnostic,
  );
}
