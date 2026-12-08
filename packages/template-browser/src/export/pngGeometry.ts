import type { TemplatePackageV1 } from "@sleinity/template-core";

/** Private raster boundary, not a new renderer/placement owner or public contract. */
export function pngCaptureGeometry(packageValue: Pick<TemplatePackageV1, "canvas" | "source">) {
  const logicalWidth = packageValue.canvas.width, logicalHeight = packageValue.canvas.height;
  const fractionalViewport = packageValue.source?.type === "figma" && (packageValue.source.pluginVersion === "0.6.2-rc.2" || packageValue.source.pluginVersion === "0.6.2");
  if (fractionalViewport && (!Number.isFinite(logicalWidth) || !Number.isFinite(logicalHeight) || logicalWidth <= 0 || logicalHeight <= 0)) {
    throw new Error("PNG capture requires finite positive logical canvas dimensions.");
  }
  return { logicalWidth, logicalHeight, pixelWidth: fractionalViewport ? Math.ceil(logicalWidth) : logicalWidth,
    pixelHeight: fractionalViewport ? Math.ceil(logicalHeight) : logicalHeight, fractionalViewport };
}
