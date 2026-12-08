import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TemplatePackageV1 } from "@sleinity/template-core";
import type { CanonicalSceneGraphV1 } from "@sleinity/template-core";
import { createRendererLayoutScene } from "@sleinity/template-core/renderer-internal";
import { createCoreLayoutRoute } from "./createCoreLayoutRoute";
import { settleCoreLayout } from "./settleCoreLayout";
import type { CoreLayoutRouteV1, CoreLayoutSettlementV1, IntrinsicTextMeasurementV1, RenderedTextLineObservationV1 } from "./types";
import { applyVerticalTrimCompatibilityRoute } from "./verticalTextTrim";
import { packageRuntimeFontSignature } from "@sleinity/template-browser";

export interface CoreLayoutRuntimeState {
  mode: "authoritative";
  canonicalRevision: string;
  revision: string;
  publicationGeneration: number;
  route: CoreLayoutRouteV1;
  preliminary: CoreLayoutSettlementV1;
  settled: CoreLayoutSettlementV1;
  textLineObservations: Readonly<Record<string, RenderedTextLineObservationV1>>;
  publishTextMeasurement(measurement: Omit<IntrinsicTextMeasurementV1, "revision" | "publicationGeneration">): void;
  publishTextLineObservation(observation: Omit<RenderedTextLineObservationV1, "revision" | "publicationGeneration">): void;
}

function stableSignature(value: unknown): string {
  const source = JSON.stringify(value);
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) hash = Math.imul(hash ^ source.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function renderSemanticRevisionInput(scene: CanonicalSceneGraphV1): unknown {
  const structurallyExcludedNodeIds = scene.nodeOrder.filter((nodeId) => !scene.nodes[nodeId].appearance.visible.value);
  return {
    schemaVersion: scene.schemaVersion,
    canvas: scene.canvas,
    rootNodeId: scene.rootNodeId,
    nodeOrder: scene.nodeOrder,
    nodes: scene.nodeOrder.map((nodeId) => {
      const node = scene.nodes[nodeId];
      return {
        id: nodeId,
        parentId: node.identity.parentId,
        children: node.identity.children,
        layout: {
          positioning: node.layout.positioning.value,
          mode: node.layout.autoLayout.mode.value,
          wrap: node.layout.autoLayout.wrap.value,
          gap: node.layout.autoLayout.gap.value,
          rowGap: node.layout.autoLayout.rowGap.value,
          columnGap: node.layout.autoLayout.columnGap.value,
          padding: node.layout.autoLayout.padding.value,
          primary: node.layout.autoLayout.primaryAlignment.value,
          counter: node.layout.autoLayout.counterAlignment.value,
          horizontal: { mode: node.layout.sizing.horizontal.mode.value, value: node.layout.sizing.horizontal.value.value, min: node.layout.sizing.horizontal.min.value, max: node.layout.sizing.horizontal.max.value },
          vertical: { mode: node.layout.sizing.vertical.mode.value, value: node.layout.sizing.vertical.value.value, min: node.layout.sizing.vertical.min.value, max: node.layout.sizing.vertical.max.value },
        },
        bounds: node.geometry.relativeBounds.value,
        text: node.text ? {
          characters: node.text.characters.value,
          family: node.text.fontFamily.value,
          style: node.text.fontStyle.value,
          weight: node.text.fontWeight.value,
          size: node.text.fontSize.value,
          lineHeight: node.text.lineHeight.value,
          letterSpacing: node.text.letterSpacing.value,
          paragraphSpacing: node.text.paragraphSpacing.value,
          leadingTrim: node.text.leadingTrim.value,
          autoResize: node.text.autoResize.value,
          styleRanges: node.text.styleRanges,
        } : null,
        media: node.media ? { assetId: node.media.assetId.value, scaleMode: node.media.scaleMode.value, transform: node.media.imageTransform.value, focal: node.media.focalPosition.value, activePlacementState: node.media.activePlacementState.value, placementRevision: node.media.placementRevision.value, replacementMode: node.media.replacementMode.value, intrinsic: node.media.intrinsicSize } : null,
        clipsContent: node.appearance.clipping.clipsContent.value,
        mask: node.relationships.maskRelationship,
        transform: { relative: node.transform.relativeTransform.value, matrix: node.transform.transform.value, rotation: node.transform.rotation.value },
      };
    }),
    fonts: scene.fonts.map((font) => ({ family: font.family, style: font.style, weight: font.weight, postScriptName: font.postScriptName, usedBy: font.usedBy })),
    ...(structurallyExcludedNodeIds.length ? { structurallyExcludedNodeIds } : {}),
  };
}

export function useCoreLayoutRuntime(packageValue: TemplatePackageV1): CoreLayoutRuntimeState {
  const [fontEpoch, setFontEpoch] = useState(0);
  const [measurements, setMeasurements] = useState<Record<string, IntrinsicTextMeasurementV1>>({});
  const [textLineObservations, setTextLineObservations] = useState<Record<string, RenderedTextLineObservationV1>>({});
  const scene = useMemo(() => createRendererLayoutScene(packageValue), [packageValue]);
  const packageSignature = useMemo(() => stableSignature(renderSemanticRevisionInput(scene)), [scene]);
  const fontSignature = packageRuntimeFontSignature(packageValue);
  const revision = `${packageSignature}|${stableSignature(fontSignature)}`;
  const generation = useRef({ packageValue, fontEpoch, value: 0 });
  if (generation.current.packageValue !== packageValue || generation.current.fontEpoch !== fontEpoch) {
    generation.current = { packageValue, fontEpoch, value: generation.current.value + 1 };
  }
  const publicationGeneration = generation.current.value;
  const baseRoute = useMemo(() => createCoreLayoutRoute(scene), [scene]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const refresh = () => setFontEpoch((current) => current + 1);
    document.fonts?.addEventListener?.("loadingdone", refresh);
    document.fonts?.addEventListener?.("loadingerror", refresh);
    return () => {
      document.fonts?.removeEventListener?.("loadingdone", refresh);
      document.fonts?.removeEventListener?.("loadingerror", refresh);
    };
  }, []);

  // Clear the previous publication before child passive effects publish freshly
  // validated local samples. A passive clear would erase those current samples.
  useLayoutEffect(() => setMeasurements({}), [publicationGeneration, revision]);
  useLayoutEffect(() => setTextLineObservations({}), [publicationGeneration, revision]);

  const publishTextMeasurement = useCallback((measurement: Omit<IntrinsicTextMeasurementV1, "revision" | "publicationGeneration">) => {
    if (baseRoute.nodes[measurement.nodeId]?.participation !== "active") return;
    const current = { ...measurement, revision, publicationGeneration };
    setMeasurements((previous) => {
      const existing = previous[measurement.nodeId];
      if (
        existing &&
        existing.revision === revision &&
        existing.publicationGeneration === publicationGeneration &&
        Math.abs(existing.width - current.width) < 0.01 &&
        Math.abs(existing.height - current.height) < 0.01 &&
        existing.lineCount === current.lineCount &&
        existing.fontState === current.fontState &&
        existing.trimAuthority === current.trimAuthority &&
        existing.verticalTrim === current.verticalTrim &&
        Math.abs((existing.capHeight ?? 0) - (current.capHeight ?? 0)) < 0.01 &&
        Math.abs((existing.glyphOrigin?.translationY ?? 0) - (current.glyphOrigin?.translationY ?? 0)) < 0.01 &&
        Math.abs((existing.glyphOrigin?.resolvedFinalBaselineY ?? 0) - (current.glyphOrigin?.resolvedFinalBaselineY ?? 0)) < 0.01
      ) return previous;
      return { ...previous, [measurement.nodeId]: current };
    });
  }, [baseRoute.nodes, publicationGeneration, revision]);

  const currentMeasurements = useMemo(() => Object.fromEntries(
    Object.entries(measurements).filter(([, measurement]) =>
      measurement.revision === revision &&
      measurement.publicationGeneration === publicationGeneration,
    ),
  ), [measurements, publicationGeneration, revision]);
  const publishTextLineObservation = useCallback((observation: Omit<RenderedTextLineObservationV1, "revision" | "publicationGeneration">) => {
    if (baseRoute.nodes[observation.nodeId]?.participation !== "active") return;
    const current = { ...observation, revision, publicationGeneration };
    setTextLineObservations((previous) => {
      const existing = previous[observation.nodeId];
      if (
        existing?.revision === revision &&
        existing.publicationGeneration === publicationGeneration &&
        existing.lineCount === current.lineCount &&
        existing.fontState === current.fontState
      ) return previous;
      return { ...previous, [observation.nodeId]: current };
    });
  }, [baseRoute.nodes, publicationGeneration, revision]);
  const currentTextLineObservations = useMemo(() => Object.fromEntries(
    Object.entries(textLineObservations).filter(([, observation]) =>
      observation.revision === revision &&
      observation.publicationGeneration === publicationGeneration,
    ),
  ), [publicationGeneration, revision, textLineObservations]);
  const route = useMemo(
    () => applyVerticalTrimCompatibilityRoute(scene, baseRoute, currentMeasurements),
    [baseRoute, currentMeasurements, scene],
  );
  const preliminary = useMemo(() => settleCoreLayout({ scene, route, revision, publicationGeneration }), [publicationGeneration, revision, route, scene]);
  const settled = useMemo(() => settleCoreLayout({ scene, route, revision, publicationGeneration, textMeasurements: Object.values(measurements) }), [measurements, publicationGeneration, revision, route, scene]);
  return {
    mode: "authoritative",
    canonicalRevision: packageSignature,
    revision,
    publicationGeneration,
    route,
    preliminary,
    settled,
    textLineObservations: currentTextLineObservations,
    publishTextMeasurement,
    publishTextLineObservation,
  };
}
