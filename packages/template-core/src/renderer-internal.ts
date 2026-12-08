/**
 * Package-private renderer implementation seam.
 *
 * This entry exists only for @sleinity/template-react. It is not a supported
 * host integration API and may change between patch releases with the fixed
 * SDK train.
 */
export * from "./models/packageLayoutModel";
export * from "./models/packageRenderValues";
export * from "./models/packageStrokeModel";
export * from "./models/packageTransformModel";
export * from "./models/packageVectorModel";
export * from "./assets/packageAssetResolution";
export * from "./masks/packageMaskRelationships";
export * from "./motion";
export * from "./primitives";
export * from "./compositing/resolveSourceCompositing";
export { createRendererLayoutScene } from "./scene/createCanonicalSceneGraph";
