import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, CircleAlert, Clock3 } from "lucide-react";
import { getTemplateFieldFamilyVariantSelectionV2, resolveTemplateFieldFamilyEditorControlsV2, resolveTemplateFieldFamilySelectionV2 } from "@sleinity/template-core/family";
import { TemplateRecoveryCleanupError, SupersededTemplateRecoveryError, type TemplateRecoveryLease } from "@sleinity/template-browser/persistence";
import { resolvePackageAssetSource } from "@sleinity/template-core/assets";
import { useTemplateFieldSessionV2Snapshot, type ReactTemplateFieldSessionV2, type TemplateFieldSessionRendererV2Handle } from "@sleinity/template-react";
import { DesignPicker, PanelButton, StepCard, WorkspaceFooter, type EditorMode } from "./Templ8Workspace";
import settingsIcon from "../assets/templ8/settings.svg";
import { EditorLayout } from "../components/EditorLayout";
import { AppShell, Alert, Button, Menu, MenuItem, PreviewWorkspace, Select, Status, WorkspaceSidePanel } from "../components/ui";
import { FieldContentEditorV2 } from "../field-rules/FieldContentEditorV2";
import { readableFieldLabel } from "../field-rules/fieldAuthoring";
import { DeferredFieldDraftCoordinator, waitForCanonicalExportReadiness } from "../field-rules/deferredFieldDrafts";
import { studioVariantDisplayLabels } from "../setup/setupSources";
import { SetupPreview, previewTargetState } from "../setup/SetupPreview";
import "../setup/studioSetup.css";
import "./outputEditor.css";
import { blockedStorageCause, studioFailureMessage } from "./storageFailure";
import { createStudioAutosave } from "./draftAutosave";
import { canDeferStudioRecovery, sameStudioRecoveryInput, openStudioLeaseChannel, studioEntityKey, studioRecords, studioRecoveryInput, type StudioRecord } from "./studioRecords";

const OUTPUT_CONTENT_EDIT_PAUSE_MS = 75;

type WorkspaceControls = { libraryOpen: boolean; toggleLibrary(): void; closeLibrary(): void; mode: EditorMode; chooseMode(mode: EditorMode): void; editorRequest: number; settings(): void };
export function DraftEditor({ workspace, session, record, lease, onExported, onBack, guard, transitionBusy = false }: { workspace?: WorkspaceControls; session: ReactTemplateFieldSessionV2; record: StudioRecord; lease: TemplateRecoveryLease; onExported(): void; onBack(): void; guard: React.MutableRefObject<(() => Promise<boolean>) | null>; transitionBusy?: boolean }) {
  const currentLease = useRef(lease);
  const [cameraTools, setCameraTools] = useState(!workspace);
  const [stepKey, setStepKey] = useState("");
  const [completedSteps, setCompletedSteps] = useState<ReadonlySet<string>>(() => new Set());
  const stepping = useRef(false);
  const panelOpener = useRef<HTMLButtonElement>(null);
  const snapshot = useTemplateFieldSessionV2Snapshot(session);
  const [exporting, setExporting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [fieldResetVersion, setFieldResetVersion] = useState(0);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const settingsActions = useRef<HTMLFieldSetElement>(null);
  const resetTitle = useId();
  const [cleanupRequired, setCleanupRequired] = useState(false);
  const [superseded, setSuperseded] = useState(false);
  const locked = useRef(false);
  const retryingCleanup = useRef(false);
  const [status, setStatus] = useState("Saved");
  const [error, setErrorText] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const lifecycle = useRef(0);
  useEffect(() => { lifecycle.current++; return () => { lifecycle.current++; }; }, [session, lease]);
  const setError = useCallback((cause: unknown) => { setFailure(cause); setErrorText(cause === null ? null : studioFailureMessage(cause)); }, []);
  const [pendingCount, setPendingCount] = useState(0);
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [workspaceView, setWorkspaceView] = useState<"content" | "preview">("content");
  const [tablet, setTablet] = useState(() => window.matchMedia("(max-width: 1023px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const changed = () => setTablet(media.matches);
    media.addEventListener("change", changed); return () => media.removeEventListener("change", changed);
  }, []);
  useEffect(() => { setWorkspaceView("content"); }, [workspace?.editorRequest]);
  const closeControls = () => {
    setWorkspaceView("preview");
    requestAnimationFrame(() => panelOpener.current?.focus());
  };
  const controlsVisible = workspaceView === "content" && !(tablet && workspace?.libraryOpen);
  const workspaceEnabled = Boolean(workspace);
  const drawerClose = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (workspaceEnabled && tablet && controlsVisible && !cleanupRequired && !superseded) drawerClose.current?.focus({ preventScroll: true });
  }, [workspaceEnabled, tablet, controlsVisible, cleanupRequired, superseded]);
  const [pendingSelections, setPendingSelections] = useState<Record<string, string> | null>(null);
  const selectionPending = useRef(false);
  selectionPending.current = Boolean(pendingSelections);
  const [selectionMessage, setSelectionMessage] = useState<string | null>(null);
  const draftCoordinator = useMemo(() => new DeferredFieldDraftCoordinator(OUTPUT_CONTENT_EDIT_PAUSE_MS), [session]);
  const revealInvalid = useCallback(() => {
    setWorkspaceView("content");
    const state = session.getSnapshot();
    const prefix = ("selectedVariantId" in state ? state.selectedVariantId ?? "single" : "single") + ":";
    draftCoordinator.focusFirstInvalid(key => {
      if (key.startsWith(prefix)) {
        const id = key.slice(prefix.length);
        setActiveFieldId(id); setStepKey("field:" + id);
      }
    });
  }, [draftCoordinator, session]);
  useEffect(() => () => draftCoordinator.dispose(), [session, draftCoordinator]);
  const pending = useRef(new Set<string>());
  const pendingChanged = useCallback((id: string, value: boolean) => { if (value) pending.current.add(id); else pending.current.delete(id); setPendingCount(pending.current.size); }, []);
  const renderer = useRef<TemplateFieldSessionRendererV2Handle>(null);
  const measurementRoot = useRef<HTMLDivElement | null>(null);
  const setMeasurementRoot = useCallback((root: HTMLDivElement | null) => { measurementRoot.current = root; }, []);
  const heading = useRef<HTMLHeadingElement>(null);
  const autosave = useMemo(() => createStudioAutosave<StudioRecord>((value) => studioRecords.recovery.save(currentLease.current, value), setStatus, 650, setError), [lease, session, setError]);
  const checkpoint = useMemo(() => ({ input: studioRecoveryInput(session.getSnapshot()) }), [autosave, session]);
  const recoveryInput = useMemo(() => studioRecoveryInput(snapshot), [snapshot]);
  const queueRecovery = useCallback((next: ReturnType<typeof studioRecoveryInput>, ensureSaved = false) => {
    if (!next) {
      if (ensureSaved) throw new Error("Canonical content is unavailable.");
      return;
    }
    const previous = checkpoint.input;
    if (sameStudioRecoveryInput(previous, next) && (!ensureSaved || autosave.dirty())) return;
    const prepare = studioRecords.prepareCapture(next, record, record);
    if (canDeferStudioRecovery(previous, next)) autosave.schedulePrepared(prepare);
    else autosave.scheduleOwned(prepare());
    checkpoint.input = next;
  }, [autosave, checkpoint, record]);
  const draftSummary = useSyncExternalStore(draftCoordinator.subscribe, draftCoordinator.getSummarySnapshot, draftCoordinator.getSummarySnapshot);
  useEffect(() => {
    if (draftCoordinator.provisionalCount) return;
    try { queueRecovery(recoveryInput); }
    catch (cause) { setError(cause); }
  }, [recoveryInput, queueRecovery, draftSummary.provisionalCount, draftCoordinator, setError]);
  useEffect(() => {
    autosave.activate();
    const scope = lifecycle.current;
    guard.current = async () => {
      if (locked.current) return false;
      try {
        const leaseCurrent = await studioRecords.recovery.isCurrent(currentLease.current);
        if (scope !== lifecycle.current) return false;
        if (!leaseCurrent) { setSuperseded(true); autosave.dispose(); return true; }
        if (selectionPending.current) { setWorkspaceView("content"); setSelectionMessage("Choose an available design or restore the current design before leaving."); return false; }
        for (;;) {
          const flushed = await draftCoordinator.flush();
          if (scope !== lifecycle.current) return false;
          if (!flushed.accepted || pending.current.size) { revealInvalid(); return false; }
          const input = studioRecoveryInput(session.getSnapshot());
          if (!input) return false;
          queueRecovery(input);
          await autosave.flush();
          if (scope !== lifecycle.current || selectionPending.current || pending.current.size) return false;
          if (!draftCoordinator.dirty && sameStudioRecoveryInput(input, studioRecoveryInput(session.getSnapshot()))) return true;
          if (draftCoordinator.provisionalCount) return false;
        }
      } catch (cause) { if (scope === lifecycle.current) setError(cause); return false; }
    };
    const unload = (event: BeforeUnloadEvent) => { if (autosave.dirty() || draftCoordinator.dirty || pending.current.size) event.preventDefault(); };
    window.addEventListener("beforeunload", unload);
    return () => { guard.current = null; autosave.dispose(); draftCoordinator.dispose(); window.removeEventListener("beforeunload", unload); };
  }, [autosave, draftCoordinator, guard, lease, queueRecovery, revealInvalid, session, setError]);
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    let alive = true;
    let checking = false;
    let checkAgain = false;
    const check = async () => {
      if (!alive || document.hidden) return;
      if (checking) { checkAgain = true; return; }
      checking = true;
      try {
        do {
          checkAgain = false;
          const checkedLease = currentLease.current;
          const current = await studioRecords.recovery.isCurrent(checkedLease);
          if (!current && checkedLease === currentLease.current && alive && !locked.current) {
            setSuperseded(true);
            autosave.dispose();
            draftCoordinator.dispose();
            return;
          }
        } while (alive && checkAgain && !document.hidden);
      } catch { /* Save, navigation and export surface storage failures with Retry. */ }
      finally { checking = false; }
    };
    const channel = openStudioLeaseChannel();
    if (channel) channel.onmessage = event => {
      if (event.data === studioEntityKey({ kind: lease.key.kind, id: lease.key.templateId })) void check();
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    // Detect leases changed by older clients too, even if the tab stays visible.
    const timer = window.setInterval(check, channel ? 30_000 : 2_000);
    void check();
    return () => {
      alive = false;
      channel?.close();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [lease, autosave, draftCoordinator]);
  const packageValue = "basePackage" in snapshot ? snapshot.basePackage : snapshot.effectivePackage;
  const family = "family" in snapshot ? snapshot.family : null;
  const variantDisplayLabels = useMemo(() => family ? studioVariantDisplayLabels(family.variants) : {}, [family]);
  const variantId = "selectedVariantId" in snapshot ? snapshot.selectedVariantId : null;
  const familySelection = useMemo(() => family && variantId ? getTemplateFieldFamilyVariantSelectionV2(family, variantId) : null, [family, variantId]);
  const displayedSelections = pendingSelections ?? familySelection?.groupSelections ?? {};
  useEffect(() => {
    setPendingSelections(null);
    setSelectionMessage(null);
  }, [family?.id, variantId]);
  const controllers = useMemo(() => session.getFieldControllers(),
    [session, snapshot.fields, snapshot.contentState, packageValue, variantId]);
  const controllersById = useMemo(() => new Map(controllers.map(field => [field.id, field])), [controllers]);
  const definitionsById = useMemo(() => new Map(packageValue?.editableFields.map(field => [field.id, field])), [packageValue]);
  const activeDefinition = activeFieldId ? definitionsById.get(activeFieldId) : undefined;
  useEffect(() => { if (activeFieldId && !activeDefinition) setActiveFieldId(null); }, [activeFieldId, activeDefinition]);
  const focusField = (id?: string) => {
    setWorkspaceView("content");
    if (id) { setActiveFieldId(id); setStepKey("field:" + id); }
    requestAnimationFrame(() => {
      const field = [...document.querySelectorAll<HTMLElement>("[data-output-field]")].find(el => el.dataset.outputField === id);
      const input = field?.querySelector<HTMLElement>('textarea,input:not([type="color"]):not([type="date"]):not([type="file"]),select') ?? field?.querySelector<HTMLElement>('input[type="file"],button');
      field?.scrollIntoView({ block: "nearest" }); input?.focus();
    });
  };
  const controlOrder = useMemo(() => family ? resolveTemplateFieldFamilyEditorControlsV2(family, packageValue?.editableFieldOrder) : controllers.map((controller) => ({ kind: "field" as const, fieldId: controller.id })), [family, packageValue, controllers]);
  const ordered = controlOrder.filter(control => control.kind !== "field" || controllersById.has(control.fieldId));
  const keyOf = (control: typeof ordered[number]) => control.kind === "field" ? "field:" + control.fieldId : control.kind === "selection-property" ? "group:" + control.groupId : "design";
  const currentIndex = Math.max(0, ordered.findIndex(control => keyOf(control) === stepKey));
  const guided = workspace?.mode === "steps";
  const selectedControl = ordered[currentIndex];
  const steps = ordered.map((control, index) => {
    const key = keyOf(control);
    return { control, index, key, completed: completedSteps.has(key) };
  });
  const completeCount = steps.filter(step => step.completed).length;
  const completionPercent = steps.length ? Math.round(100 * completeCount / steps.length) : 0;
  const nextStep = steps[currentIndex + 1];
  if (guided) {
    // Reopening a completed step expands it within the completed group.
    const position = (step: typeof steps[number]) => step.completed ? 0 : step.index === currentIndex ? 1 : 2;
    steps.sort((left, right) => position(left) - position(right));
  }
  const guidedNode = guided && selectedControl?.kind === "field" ? definitionsById.get(selectedControl.fieldId)?.binding.nodeId : undefined;
  const blockedField = snapshot.fields.find(field => field.blockingErrors.length || field.renderValidation.state === "invalid");
  const readinessReasons = snapshot.readiness.reasons;
  const run = async (action: () => Promise<unknown>) => { const scope = lifecycle.current; try { if (locked.current) return; const current = await studioRecords.recovery.isCurrent(currentLease.current); if (scope !== lifecycle.current) return; if (!current) { setSuperseded(true); throw new SupersededTemplateRecoveryError(); } setError(null); await action(); } catch (cause) { if (scope === lifecycle.current) setError(cause); } };
  const flushDrafts = async (capture = true) => {
    const result = await draftCoordinator.flush();
    if (!result.accepted) { revealInvalid(); return false; }
    if (capture) queueRecovery(studioRecoveryInput(session.getSnapshot()));
    return true;
  };
  const resetTemplate = () => {
    resetDialog.current?.close();
    void run(async () => {
      if (locked.current) return;
      const scope = lifecycle.current;
      locked.current = true;
      setResetting(true);
      try {
        await draftCoordinator.discardPending();
        const leaseCurrent = await studioRecords.recovery.isCurrent(currentLease.current);
        if (scope !== lifecycle.current) return;
        if (!leaseCurrent) {
          setSuperseded(true);
          throw new SupersededTemplateRecoveryError();
        }
        const current = session.getSnapshot();
        if ("selectVariant" in session) {
          if (!("family" in current) || !current.family) throw new Error("The template is unavailable.");
          session.load(current.family);
        } else {
          if (!("basePackage" in current) || !current.basePackage) throw new Error("The template is unavailable.");
          session.load(current.basePackage);
        }
        setFieldResetVersion(version => version + 1);
        setPendingSelections(null);
        setSelectionMessage(null);
        setActiveFieldId(null);
        setStepKey("");
        setCompletedSteps(new Set());
        queueRecovery(studioRecoveryInput(session.getSnapshot()));
        await autosave.flush();
      } finally {
        if (scope === lifecycle.current) {
          locked.current = false;
          setResetting(false);
          requestAnimationFrame(() => settingsActions.current?.querySelector<HTMLButtonElement>(".ui-menu__trigger")?.focus());
        }
      }
    });
  };
  const onBackAfterComplete = () => { guard.current = null; autosave.dispose(); onBack(); };
  const retryCleanup = async () => {
    if (retryingCleanup.current) return;
    retryingCleanup.current = true;
    const scope = lifecycle.current;
    try {
      if (!workspace) { await studioRecords.recovery.complete(lease); if (scope === lifecycle.current) onExported(); return; }
      const next = await studioRecords.finishVariation(currentLease.current);
      if (scope !== lifecycle.current) return;
      if (!next) { onBackAfterComplete(); return; }
      currentLease.current = next;
      locked.current = false; autosave.activate(); setCleanupRequired(false); setError(null); onExported();
    } catch (cause) {
      if (scope !== lifecycle.current) return;
      if (cause instanceof SupersededTemplateRecoveryError) { setSuperseded(true); locked.current = false; }
      setError(cause);
    } finally { retryingCleanup.current = false; }
  };
  const exportOutput = async () => {
    if (locked.current) return;
    const scope = lifecycle.current;
    locked.current = true; setExporting(true); setError(null);
    try {
      if (!await flushDrafts(false) || pending.current.size) { locked.current = false; return; }
      // Explicit capture: React effects are not a persistence boundary.
      queueRecovery(studioRecoveryInput(session.getSnapshot()), true);
      await autosave.flush();
      if (scope !== lifecycle.current) return;
      const download = async () => {
        await waitForCanonicalExportReadiness(session);
        if (!renderer.current) throw new Error("Preview is unavailable.");
        return renderer.current.exportPng();
      };
      if (workspace) {
        const next = await studioRecords.finishVariation(currentLease.current, download);
        if (scope !== lifecycle.current) return;
        if (!next) { onBackAfterComplete(); return; }
        currentLease.current = next;
        onExported();
      } else {
        await studioRecords.recovery.exportAndComplete(lease, download);
        if (scope === lifecycle.current) { autosave.dispose(); onExported(); }
      }
    } catch (cause) {
      if (scope !== lifecycle.current) return;
      setError(cause);
      if (cause instanceof SupersededTemplateRecoveryError) setSuperseded(true);
      if (cause instanceof TemplateRecoveryCleanupError) { autosave.dispose(); setCleanupRequired(true); return; }
    } finally {
      // Successful export with failed cleanup must never restart autosave or export again.
      if (scope === lifecycle.current) setExporting(false);
    }
    locked.current = false;
  };
  const returnToLibrary = <Button variant="quiet" leadingIcon={<ArrowLeft size={16} />} onClick={() => void run(async () => { if (!await flushDrafts()) return; await autosave.flush(); onBack(); })}>Back to Library</Button>;
  const saveStatus = <div className="studio-output-save">
        <DraftSaveStatus coordinator={draftCoordinator} status={blockedStorageCause(failure) ? "Save failed · Storage blocked" : status} pendingCount={pendingCount} acceptedPending={!sameStudioRecoveryInput(checkpoint.input, recoveryInput) || autosave.dirty() || Boolean(pendingSelections)} onCheckInput={revealInvalid} />
        {(status.startsWith("Save failed") || blockedStorageCause(failure)) && <DraftSaveRetry coordinator={draftCoordinator} pendingCount={pendingCount} onRetry={() => void run(async () => { if (await flushDrafts()) await autosave.flush(); })} />}
      </div>;
  const exportControl = <DraftExportControl coordinator={draftCoordinator} pendingCount={pendingCount} pendingSelection={Boolean(pendingSelections)} ready={snapshot.readiness.exportReady} reasons={readinessReasons} exporting={exporting} onCheckInput={revealInvalid} onInspect={blockedField ? () => focusField(blockedField.descriptor.id) : undefined} onExport={() => void exportOutput()} />;
  const toolbar = <div className="studio-output-header">
    <div className="workspace-toolbar studio-draft-toolbar">
      {returnToLibrary}
      <div className="studio-draft-toolbar__identity"><h1 ref={heading} tabIndex={-1} className="ui-section-title">{record.name}</h1></div>
      {saveStatus}{exportControl}
    </div>
    <div className="studio-output-tabs studio-segmented" role="tablist" aria-label="Workspace view">
      {(["content", "preview"] as const).map(view => <Button key={view} role="tab" aria-selected={workspaceView === view} variant="quiet" size="small" onClick={() => setWorkspaceView(view)} onKeyDown={event => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) { event.preventDefault(); const next = event.key === "Home" ? "content" : event.key === "End" ? "preview" : workspaceView === "content" ? "preview" : "content"; setWorkspaceView(next); (event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button")[next === "content" ? 0 : 1])?.focus(); } }} tabIndex={workspaceView === view ? 0 : -1}>{view === "content" ? "Content" : "Preview"}</Button>)}
    </div>
  </div>;
  const panel = <WorkspaceSidePanel className="workspace-panel" header={workspace
    ? <div className="mt-controls-heading">
      <h2>Controls</h2>
      <span className="mt-progress" role="status">{completionPercent}% Complete</span>
      <button ref={drawerClose} className="mt-close-controls" onClick={closeControls}>Close controls</button>
    </div>
    : <div><h2 className="ui-section-title">Content</h2>{record.description && <p className="ui-supporting-copy">{record.description}</p>}</div>}>
    {error || snapshot.error ? <Alert tone="blocked" title={blockedStorageCause(failure) ? "Storage blocked" : "Draft needs attention"}>{error ?? snapshot.error?.message}</Alert> : null}
    {pendingSelections ? <Alert tone="attention" title="Choose an available design"><p>{selectionMessage}</p><Button size="small" variant="secondary" onClick={() => { setPendingSelections(null); setSelectionMessage(null); }}>Restore current design</Button></Alert> : null}
    <div className="studio-draft-fields">{steps.map(({control, index, key, completed}) => {
      const select = async (target: typeof steps[number] | undefined, complete = false) => {
        if (stepping.current) return;
        const scope = lifecycle.current;
        stepping.current = true;
        try {
          if (!await flushDrafts() || scope !== lifecycle.current || pending.current.size) return;
          if (complete) setCompletedSteps(previous => previous.has(key) ? previous : new Set([...previous, key]));
          if (!target) return;
          setStepKey(target.key);
          setActiveFieldId(target.control.kind === "field" ? target.control.fieldId : null);
        } catch (cause) {
          if (scope === lifecycle.current) setError(cause);
        } finally {
          stepping.current = false;
        }
      };
      const card = (title: string, body: React.ReactNode, description?: string) => workspace
        ? <StepCard key={key} title={title} description={description} active={currentIndex === index} guided={guided} completed={completed} index={index}
          busy={Boolean(pendingCount || (pendingSelections && control.kind === "field"))}
          onSelect={() => void select({control, index, key, completed})}
          onNext={nextStep || !completed ? () => void select(nextStep, true) : undefined}>{body}</StepCard>
        : <div key={key} className="mt-editor-card">{body}</div>;
      if (control.kind === "direct-variant-selector" && family && "selectVariant" in session) {
        const chooseDesign = (id: string) => void run(async () => {
          if (await flushDrafts() && !pending.current.size) session.selectVariant(id);
        });
        return card("Select a design", workspace
          ? <DesignPicker variants={family.variants} labels={variantDisplayLabels} selected={variantId} onSelect={chooseDesign}/>
          : <Select label="Design" value={variantId ?? ""} onChange={event => chooseDesign(event.target.value)}>{family.variants.map(variant =>
            <option key={variant.id} value={variant.id}>{variantDisplayLabels[variant.id] ?? variant.label ?? variant.id}</option>)}</Select>,
          "Select which design fits your application.");
      }
      if (control.kind === "selection-property" && family && familySelection && "selectOption" in session) {
        const group = family.variantGroups?.find((candidate) => candidate.id === control.groupId);
        if (!group) return null;
        return card(group.title, <Select key={`group:${group.id}`} label={group.title} value={displayedSelections[group.id] ?? ""} onChange={(event) => { const nextOption = event.target.value; void run(async () => {
          if (!await flushDrafts() || pending.current.size) { setError("Correct or reset invalid input before changing variants."); return; }
          const nextSelections = { ...displayedSelections, [group.id]: nextOption };
          const resolution = resolveTemplateFieldFamilySelectionV2(family, { groupSelections: nextSelections });
          if (resolution.status === "resolved") {
            session.selectVariant(resolution.variantId);
            setPendingSelections(null);
            setSelectionMessage(null);
            setError(null);
            return;
          }
          setPendingSelections(nextSelections);
          setSelectionMessage(resolution.status === "ambiguous"
            ? `This combination matches ${resolution.candidateVariantIds.map((id) => variantDisplayLabels[id] ?? id).join(", ")}. Change another value.`
            : resolution.status === "incomplete"
              ? "Choose a value for each selection property."
              : "Change another selection value to reach an available design.");
        }); }}>{group.options.map((option) => <option key={option.id} value={option.id} disabled={!family.variants.some((variant) => variant.groupAssignments?.[group.id] === option.id)}>{option.title}</option>)}</Select>);
      }
      if (control.kind !== "field") return null;
      const controller = controllersById.get(control.fieldId);
      const definition = definitionsById.get(control.fieldId);
      const label = controller ? definition?.label?.trim() || readableFieldLabel({ id: controller.id }) : "";
      const imageAsset = controller?.type === "image" && controller.value.assetId ? snapshot.sessionAssets[controller.value.assetId] ?? packageValue?.assets[controller.value.assetId] : undefined;

      return controller ? card(label, <fieldset className="studio-draft-field-control" data-output-field={controller.id} data-active={activeFieldId === controller.id || undefined} onFocusCapture={() => setActiveFieldId(controller.id)} disabled={Boolean(pendingSelections)} key={`${fieldResetVersion}:${variantId}:${controller.id}`}>
        <FieldContentEditorV2 workspaceCard={Boolean(workspace)} sessionIdentity={session} compact draftCoordinator={draftCoordinator} draftContext={variantId ?? "single"} imageUrl={resolvePackageAssetSource(imageAsset) ?? undefined} controller={label === controller.label ? controller : { ...controller, label }} getCurrentController={() => session.getFieldControllers().find(field => field.id === controller.id)} session={session} onPendingChange={pendingChanged} variantPlacement={snapshot.contentState && "variantImagePlacements" in snapshot.contentState && variantId ? snapshot.contentState.variantImagePlacements[variantId]?.[controller.id] : undefined} />
        {activeFieldId === controller.id && previewTargetState(snapshot.resolvedTree, definition?.binding.nodeId) === "unavailable" && snapshot.fields.find(field => field.descriptor.id === controller.id)?.renderValidation.state !== "inactive" && <p className="ui-supporting-copy">Preview location unavailable.</p>}
      </fieldset>, controller.description) : null;
    })}</div>
  </WorkspaceSidePanel>;
  const preview = <PreviewWorkspace className="studio-draft-preview">
    {packageValue ? <OutputPreview session={session} rendererRef={renderer} showControls={cameraTools} fitInitialZoom={Boolean(workspace)} width={packageValue.canvas.width} height={packageValue.canvas.height} onMeasurementRootChange={setMeasurementRoot} highlightNodeId={guided ? guidedNode : activeDefinition?.binding.nodeId} viewIdentity={variantId ?? "single"} designLabel={family && variantId ? `${variantDisplayLabels[variantId] ?? variantId}${pendingSelections ? " · Preview unchanged" : ""}` : undefined} /> : <Status tone="blocked">Preview unavailable</Status>}
  </PreviewWorkspace>;
  const blockedStatus = (superseded || cleanupRequired) && <section className="mt-output-problem" role="alert">
    {superseded ? <><p>Another session opened this template. Return to the Library to open its current draft.</p><Button onClick={onBackAfterComplete}>Back to templates</Button></> :
      <><strong>Output exported</strong><p>The saved draft could not be cleared.</p><Button onClick={() => void retryCleanup()}>Retry cleanup</Button>{error && <p>{error}</p>}</>}
  </section>;
  if (workspace) {
    const disabled = transitionBusy || exporting || resetting || cleanupRequired || superseded;
    const artworkStyle = packageValue ? {
      "--mt-preview-height": `${packageValue.canvas.height * 0.4 + (cameraTools ? 54 : 2)}px`,
      "--mt-preview-aspect": packageValue.canvas.height / packageValue.canvas.width,
      "--mt-preview-tools-height": cameraTools ? "54px" : "0px",
    } as React.CSSProperties : undefined;
    const toggleEditor = () => {
      if (controlsVisible) closeControls();
      else {
        if (tablet) workspace.closeLibrary();
        setWorkspaceView("content");
        requestAnimationFrame(() => {
          const selector = tablet ? ".mt-close-controls" : ".mt-step-content:not([inert]) .mt-card-body :is(input:not([type=file]), textarea, select, button)";
          document.querySelector<HTMLElement>(".mt-editor " + selector)?.focus({ preventScroll: true });
        });
      }
    };
    return <>
      <section className="mt-stage" data-testid="studio-draft-editor" aria-busy={transitionBusy} inert={tablet && (controlsVisible || workspace.libraryOpen) && !cleanupRequired && !superseded || undefined}>
        <div className="mt-stage-tools"><PanelButton label={workspace.libraryOpen ? "Close Library" : "Open Library"} open={workspace.libraryOpen} onClick={workspace.toggleLibrary}/>
          <PanelButton right buttonRef={panelOpener} label={controlsVisible ? "Hide controls" : "Show controls"} open={controlsVisible} onClick={toggleEditor}/></div>
        <div className="mt-artwork" style={artworkStyle}><h1 tabIndex={-1} ref={heading}>{record.name}</h1>{preview}
          <fieldset className="mt-artwork-actions" disabled={disabled} ref={settingsActions}>{exportControl}<Menu label={<img alt="" src={settingsIcon}/>} accessibleLabel="Workspace settings">
            <MenuItem onClick={() => setCameraTools(value => !value)}>{cameraTools ? "Hide" : "Show"} preview tools</MenuItem>
            <MenuItem onClick={workspace.settings}>Template Settings</MenuItem>
            <MenuItem onClick={() => resetDialog.current?.showModal()}>Reset template</MenuItem>
            <MenuItem onClick={onBack}>Close template</MenuItem>
          </Menu></fieldset></div>
        <dialog ref={resetDialog} className="mt-help mt-reset-dialog" aria-labelledby={resetTitle}
          onClose={() => settingsActions.current?.querySelector<HTMLButtonElement>(".ui-menu__trigger")?.focus()}>
          <h2 id={resetTitle}>Reset template?</h2>
          <p>Restore the original values and images for this output. This clears your current edits.</p>
          <div className="ui-action-row">
            <Button autoFocus variant="secondary" onClick={() => resetDialog.current?.close()}>Cancel</Button>
            <Button onClick={resetTemplate}>Reset template</Button>
          </div>
        </dialog>
        <WorkspaceFooter mode={workspace.mode} choose={workspace.chooseMode} status={saveStatus}/>{blockedStatus}
      </section>
      <fieldset hidden={!controlsVisible || (tablet && (cleanupRequired || superseded))} disabled={disabled} className="mt-editor" data-mode={workspace.mode} aria-label="Template controls" onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) closeControls();
      }}>{panel}</fieldset>
    </>;
  }
  if (blockedStatus) return <AppShell mainLabel="Output status">{blockedStatus}</AppShell>;
  return <div>
    <fieldset className="studio-transition-controls studio-editor-fieldset" disabled={transitionBusy || exporting || cleanupRequired || superseded}><EditorLayout shellClassName="studio-output-shell" panelPosition="left" contentInactive={tablet && workspaceView !== "content"} previewInactive={tablet && workspaceView !== "preview"} toolbar={toolbar} workspaceReturn={returnToLibrary} panel={panel} preview={preview} workspaceProps={{ "data-testid": "studio-draft-editor", "aria-busy": transitionBusy, ...(transitionBusy ? { inert: true } : {}) }} /></fieldset>
  </div>;
}

/** Pending keystrokes subscribe only in the small controls that need them. */
function DraftSaveStatus({ coordinator, status, pendingCount, acceptedPending, onCheckInput }: { coordinator: DeferredFieldDraftCoordinator; status: string; pendingCount: number; acceptedPending: boolean; onCheckInput(): void }) {
  const summary = useSyncExternalStore(coordinator.subscribe, coordinator.getSummarySnapshot, coordinator.getSummarySnapshot);
  const label = status.startsWith("Save failed") ? status : summary.invalidCount ? "Check input" : summary.pendingCount || pendingCount || acceptedPending && status === "Saved" ? "Unsaved changes" : status;
  const tone = status.startsWith("Save failed") || summary.invalidCount ? "blocked" : label === "Saved" ? "repaired" : "neutral";
  const Icon = tone === "blocked" ? CircleAlert : tone === "repaired" ? Check : Clock3;
  return <Status className="studio-save-status" role="status" tone={tone} icon={<Icon size={16} />}>{label === "Check input" ? <button className="studio-status-link" onClick={onCheckInput}>Check input</button> : label}</Status>;
}
function DraftSaveRetry({ coordinator, pendingCount, onRetry }: { coordinator: DeferredFieldDraftCoordinator; pendingCount: number; onRetry(): void }) {
  const summary = useSyncExternalStore(coordinator.subscribe, coordinator.getSummarySnapshot, coordinator.getSummarySnapshot);
  return <Button size="small" variant="secondary" disabled={pendingCount > 0 || summary.invalidCount > 0 || summary.composingCount > 0} onClick={onRetry}>Retry save</Button>;
}
function DraftExportControl({ coordinator, pendingCount, pendingSelection, ready, reasons, exporting, onCheckInput, onInspect, onExport }: { coordinator: DeferredFieldDraftCoordinator; pendingCount: number; pendingSelection: boolean; ready: boolean; reasons: readonly string[]; exporting: boolean; onCheckInput(): void; onInspect?: () => void; onExport(): void }) {
  const summary = useSyncExternalStore(coordinator.subscribe, coordinator.getSummarySnapshot, coordinator.getSummarySnapshot);
  const blocked = pendingCount > 0 || summary.invalidCount > 0 || summary.composingCount > 0 || pendingSelection || (!summary.pendingCount && !ready);
  const reason = summary.composingCount ? "Finish composing text." : summary.invalidCount ? "Check input" : pendingCount ? "Finish image preparation." : pendingSelection ? "Choose an available design." : !ready && !summary.pendingCount ? reasons[0] ?? "Preparing preview…" : null;
  const correction = summary.invalidCount ? onCheckInput : onInspect;
  return <div className="studio-draft-export"><Button disabled={blocked || exporting} aria-describedby={reason ? "output-export-reason" : undefined} onClick={onExport}>{exporting ? "Exporting…" : "Export PNG"}</Button>{reason && (correction ? <Button id="output-export-reason" variant="quiet" size="small" onClick={correction}>{reason}</Button> : <span id="output-export-reason" className="ui-supporting-copy" role="status">{reason}</span>)}</div>;
}
/** Presentation only; native renderer subscriptions continue delivering evidence. */
const OutputPreview = memo(function OutputPreview({ session, rendererRef, width, height, onMeasurementRootChange, highlightNodeId, viewIdentity, designLabel, showControls, fitInitialZoom }: {
  showControls: boolean; fitInitialZoom: boolean; session: ReactTemplateFieldSessionV2; rendererRef: React.Ref<TemplateFieldSessionRendererV2Handle>; width: number; height: number; onMeasurementRootChange(root: HTMLDivElement | null): void; highlightNodeId?: string; viewIdentity: string; designLabel?: string;
}) {
  return <SetupPreview showControls={showControls} initialZoom={0.4} fitInitialZoom={fitInitialZoom} session={session} rendererRef={rendererRef} mode="editor" width={width} height={height} onMeasurementRootChange={onMeasurementRootChange} highlightNodeId={highlightNodeId} viewIdentity={viewIdentity} designLabel={designLabel} />;
});
