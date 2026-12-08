import { lazy, Suspense, useEffect, useState } from "react";
import { recordSemanticRendererMvpMigration } from "@sleinity/template-browser/persistence";
import { StudioFieldRulesV2 } from "./field-rules/StudioFieldRulesV2";

// This former surface is test-only. Production never imports the legacy catalogue.
const SingleTemplateFidelityApp = import.meta.env.DEV
  ? lazy(() => import("../../../scripts/fidelity/legacy/SingleTemplateFidelityApp"))
  : null;
const FamilyFidelityApp = import.meta.env.DEV
  ? lazy(() => import("../../../scripts/fidelity/legacy/TemplateFamilyApp").then(module => ({ default: module.TemplateFamilyApp })))
  : null;

const DevelopmentDesignSystem = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import("./components/ui/DesignSystemShowcase");
      return { default: module.DesignSystemShowcase };
    })
  : null;

export default function App() {
  const [rendererFidelityMode] = useState(() =>
    import.meta.env.DEV && typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("studio-mode") === "single-template-fidelity",
  );
  const [designSystemPreview] = useState(() => {
    if (!import.meta.env.DEV || typeof window === "undefined") return null;
    const preview = new URLSearchParams(window.location.search).get("studio-design-system");
    return preview === "wayfinding" || preview === "editorial" ? preview : null;
  });
  useEffect(() => {
    void recordSemanticRendererMvpMigration();
  }, []);
  if (designSystemPreview && DevelopmentDesignSystem) {
    return (
      <Suspense fallback={<div className="app-route-loading">Loading showcase…</div>}>
        <DevelopmentDesignSystem editorial={designSystemPreview === "editorial"} />
      </Suspense>
    );
  }
  if (import.meta.env.DEV && FamilyFidelityApp && new URLSearchParams(window.location.search).get("studio-mode") === "family-template-fidelity") {
    return <Suspense fallback={<div>Loading fidelity surface…</div>}><FamilyFidelityApp /></Suspense>;
  }
  return rendererFidelityMode && SingleTemplateFidelityApp ? <Suspense fallback={<div>Loading fidelity surface…</div>}><SingleTemplateFidelityApp /></Suspense> : <StudioFieldRulesV2 />;
}
