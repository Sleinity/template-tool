import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { DesignThumbnail } from "../setup/DesignThumbnail";
import type { TemplateFieldFamilyV2 } from "@sleinity/template-core/family";
import discloseIcon from "../assets/templ8/disclose.svg";
import panelIcon from "../assets/templ8/panel.svg";

export type EditorMode = "steps" | "compact";
export function useEditorMode() {
  const [mode, setMode] = useState<EditorMode>(() => {
    try { return localStorage.getItem("templ8.editorMode") === "compact" ? "compact" : "steps"; }
    catch { return "steps"; }
  });
  const choose = (next: EditorMode) => {
    setMode(next);
    try { localStorage.setItem("templ8.editorMode", next); } catch { /* Still usable for this visit. */ }
  };
  return [mode, choose] as const;
}

export function Wordmark() { return <header className="mt-wordmark">Templ8</header>; }

export function PanelButton({ label, open, onClick, right = false, buttonRef }: {
  label: string; open: boolean; onClick(): void; right?: boolean; buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  return <button type="button" className="mt-panel-button" ref={buttonRef} aria-label={label} title={label} aria-expanded={open} onClick={onClick}><img src={panelIcon} alt="" className={right ? "mt-mirror" : undefined} /></button>;
}

export function WorkspaceFooter({ mode, choose, status }: { mode: EditorMode; choose(mode: EditorMode): void; status?: ReactNode }) {
  const help = useRef<HTMLDialogElement>(null);
  return <footer className="mt-stage-footer">
    <button type="button" onClick={() => help.current?.showModal()}>Help</button>
    {status}
    <div role="group" aria-label="Editing mode"><span>Mode:</span>{(["steps", "compact"] as const).map(item =>
      <button key={item} type="button" aria-pressed={mode === item} onClick={() => choose(item)}>{item === "steps" ? "Steps" : "Compact"}</button>)}</div>
    <dialog ref={help} className="mt-help" aria-label="Workspace help"><h2>Workspace help</h2><p>Open the Library to choose a template. In Steps, use Next to move through its fields. Compact shows them together.</p><p>Close the controls to inspect your design. Export PNG downloads the current variation. Your next edit starts a new draft.</p><button autoFocus onClick={() => help.current?.close()}>Close</button></dialog>
  </footer>;
}

export function EmptyStage({ libraryOpen, toggleLibrary, mode, choose }: { libraryOpen: boolean; toggleLibrary(): void; mode: EditorMode; choose(mode: EditorMode): void }) {
  return <section className="mt-stage" aria-label="Template workspace"><div className="mt-stage-tools"><PanelButton label={libraryOpen ? "Close Library" : "Open Library"} open={libraryOpen} onClick={toggleLibrary} /></div>
    <div className="mt-empty"><h1>Choose a template to get started</h1><button className="mt-pill" onClick={toggleLibrary}><img src={panelIcon} alt=""/>{libraryOpen ? "Close Library" : "Open Library"}</button></div>
    <WorkspaceFooter mode={mode} choose={choose} /></section>;
}

export function DesignPicker({ variants, labels, selected, onSelect }: {
  variants: TemplateFieldFamilyV2["variants"]; labels: Record<string, string>; selected: string | null; onSelect(id: string): void;
}) {
  const [expanded, setExpanded] = useState(false);
  const items = expanded ? variants : variants.slice(0, 3);
  const current = variants.find(variant => variant.id === selected);
  const shown = !expanded && current && !items.includes(current) ? [...items.slice(0, 2), current] : items;
  return <section className="mt-design-picker" aria-label="Select a design">
    <div className="mt-design-options">{shown.map(variant =>
      <button key={variant.id} type="button" aria-pressed={variant.id === selected} onClick={() => onSelect(variant.id)}>
        <DesignThumbnail packageValue={variant.packageValue}/><span>{labels[variant.id] ?? variant.label ?? variant.id}</span>
      </button>)}</div>
    {variants.length > 3 && <button className="mt-more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      <img src={discloseIcon} alt=""/>{expanded ? "Show fewer designs" : `Show all ${variants.length} designs`}
    </button>}
  </section>;
}

export function StepCard({ title, description, active, guided, completed, index, onSelect, onNext, children, busy }: {
  title: string; description?: string; active: boolean; guided: boolean; completed: boolean;
  index: number; onSelect(): void; onNext?(): void; children: ReactNode; busy: boolean;
}) {
  const card = useRef<HTMLDivElement>(null);
  const wasActive = useRef(active);
  const contentsId = useId();
  const descriptionId = useId();
  const collapsed = guided && !active;
  const showDescription = guided && active && Boolean(description?.trim());
  const heading = `S${index + 1} – ${title}`;
  useEffect(() => {
    if (guided && active && !wasActive.current) {
      const inputs = card.current?.querySelectorAll<HTMLElement>('input:not([type="hidden"]):not([type="file"]),textarea,select,[role="switch"],.mt-design-options button[aria-pressed="true"],.mt-swatches button[aria-pressed="true"]');
      const input = inputs && Array.from(inputs).find(element => element.getClientRects().length > 0);
      (input ?? card.current?.querySelector<HTMLElement>("button"))?.focus({preventScroll:true});
      card.current?.scrollIntoView({block:"nearest"});
    }
    wasActive.current = active;
  }, [active, guided]);
  return <div ref={card} className="mt-editor-card" data-collapsed={collapsed || undefined} data-completed={collapsed && completed || undefined} aria-current={guided && active ? "step" : undefined}
    onKeyDown={event => {
      if (!guided || !active || !onNext || busy || event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      const target = event.target;
      const singleLine = target instanceof HTMLInputElement && ["text", "number", "search"].includes(target.type) && target.getAttribute("role") !== "combobox";
      const selectedDesign = target instanceof HTMLButtonElement && target.matches('.mt-design-options [aria-pressed="true"]');
      if (!singleLine && !selectedDesign) return;
      event.preventDefault(); onNext();
    }}>
    <h3 className="mt-card-heading">{collapsed
      ? <button className="mt-step-hit" type="button" aria-label={`Step ${index + 1}: ${title}`} aria-description={completed ? "Completed" : undefined} aria-expanded={false} aria-controls={contentsId} onClick={onSelect}>
        {heading}{completed && <Check size={14} aria-hidden="true"/>}
      </button>
      : heading}</h3>
    <div className="mt-step-content" id={contentsId} inert={collapsed || undefined}>
      <div className="mt-step-content-inner">
        {showDescription && <p className="mt-step-description" id={descriptionId}>{description}</p>}
        <div className="mt-card-body" role={showDescription ? "group" : undefined} aria-label={showDescription ? title : undefined} aria-describedby={showDescription ? descriptionId : undefined}>{children}</div>
        {guided && active && <div className="mt-step-actions">
          <button type="button" disabled={busy || !onNext} onClick={onNext}>Next</button>
          {onNext && <span className="mt-next-shortcut" aria-hidden="true">
            Or press <span className="mt-next-keys"><kbd>Enter</kbd><kbd>↵</kbd></span>
          </span>}
        </div>}
      </div>
    </div>
  </div>;
}
