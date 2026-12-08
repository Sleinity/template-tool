import { EmptyStage, Wordmark, useEditorMode } from "./Templ8Workspace";
import searchIcon from "../assets/templ8/search.svg";
import moreIcon from "../assets/templ8/library-more.svg";
import { useLibraryDrafts } from "./useLibraryDrafts";
import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Settings, Trash2 } from "lucide-react";
import { resolvePackageAssetSource } from "@sleinity/template-core/assets";
import type { ReactTemplateFieldSessionV2 } from "@sleinity/template-react";
import type { IncompatibleSavedWorkRecord, TemplateRecoveryLease } from "@sleinity/template-browser/persistence";
import { Alert, Button, EmptyState, Menu, MenuItem, Status, Surface, TemplateThumbnailStage } from "../components/ui";
import { StudioSetupWizard } from "../setup/StudioSetupWizard";
import { StudioFieldWorkspaceV2 } from "../field-rules/StudioFieldRulesV2";
import { parseStudioAppRoute, studioAppRoutePath, type StudioAppRoute } from "../routing/appRoutes";
import { blockedStorageCause, studioFailureMessage } from "./storageFailure";
import { DraftEditor } from "./DraftEditor";
import { isFamilyRecord, studioEntityKey, studioLocator, studioRecords, type StudioEntityLocator, type StudioRecord } from "./studioRecords";

type Destination = { generation: number; locator: StudioEntityLocator; record: StudioRecord; session: ReactTemplateFieldSessionV2; settings: boolean; lease?: TemplateRecoveryLease };
type TransitionState = "idle" | "flushing" | "loading";
const message = studioFailureMessage;
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const sortRecords = (records: StudioRecord[]) => [...records].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt) || right.createdAt.localeCompare(left.createdAt) || studioEntityKey(studioLocator(left)).localeCompare(studioEntityKey(studioLocator(right))));
const routeEntity = (route: StudioAppRoute): string | null => (route.kind === "template-settings" || route.kind === "output-workspace") ? route.templateId : route.kind === "draft-workspace" ? route.draftId : route.kind === "existing-work" ? route.workId : null;
const withEntity = (route: StudioAppRoute, entity: string): StudioAppRoute => (route.kind === "template-settings" || route.kind === "output-workspace") ? { ...route, templateId: entity } : route.kind === "draft-workspace" ? { ...route, draftId: entity } : route.kind === "existing-work" ? { ...route, workId: entity } : route;
const recordPackage = (record: StudioRecord) => isFamilyRecord(record) ? record.family.variants[0]?.packageValue : record.basePackage;
const previewAsset = (record: StudioRecord) => {
  const packageValue = recordPackage(record);
  const assetId = packageValue?.referencePreview?.assetId;
  return assetId ? packageValue.assets[assetId] : undefined;
};
const previewSource = (record: StudioRecord) => {
  const source = resolvePackageAssetSource(previewAsset(record)) ?? recordPackage(record)?.referencePreview?.url;
  return source && /^(?:data:image\/|blob:)/i.test(source) ? source : undefined;
};
const previewHash = (record: StudioRecord) => previewAsset(record)?.hash;


export function StudioLibrary() {
  const [records, setRecords] = useState<StudioRecord[]>([]);
  const [incompatible, setIncompatible] = useState<IncompatibleSavedWorkRecord[]>([]);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [setup, setSetup] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [operation, setOperation] = useState<string | null>(null);
  const [transition, setTransition] = useState<TransitionState>("idle");
  const [error, setErrorText] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const setError = (cause: unknown) => { setFailure(cause); setErrorText(cause === null ? null : message(cause)); };
  const [notice, setNotice] = useState<string | null>(null);
  const [retryIntent, setRetryIntent] = useState<{ kind: "route"; route: StudioAppRoute; historyMode: "push" | "replace" | "pop"; recoveryMode?: "fresh" | "resume" } | { kind: "refresh"; token: number } | { kind: "action"; key: string; action: () => Promise<void>; success?: string } | null>(null);
  const [resumePrompt, setResumePrompt] = useState<{ route: StudioAppRoute; updatedAt: string } | null>(null);
  const recoveryOrigin = useRef<HTMLElement | null>(null);
  const dismissRecovery = () => {
    setResumePrompt(null);
    requestAnimationFrame(() => recoveryOrigin.current?.focus());
  };
  const resumeDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (resumePrompt) resumeDialog.current?.showModal(); else resumeDialog.current?.close(); }, [resumePrompt]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const generation = useRef(0);
  const active = useRef<ReactTemplateFieldSessionV2 | null>(null);
  const currentView = useRef({ destination, setup });
  currentView.current = { destination, setup };
  const guard = useRef<(() => Promise<boolean>) | null>(null);
  const acceptedPath = useRef("/templates");
  const feedback = useRef<HTMLDivElement>(null);


  const [libraryOpen, setLibraryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [editorRequest, setEditorRequest] = useState(0);
  const [mode, chooseMode] = useEditorMode();
  const search = useRef<HTMLInputElement>(null);
  const libraryOpener = useRef<HTMLElement | null>(null);
  const closeLibrary = () => {
    setLibraryOpen(false);
    requestAnimationFrame(() => libraryOpener.current?.isConnected ? libraryOpener.current.focus() : document.querySelector<HTMLElement>('[aria-label="Open Library"]')?.focus());
  };
  const toggleLibrary = () => {
    if (libraryOpen) { closeLibrary(); return; }
    libraryOpener.current = document.activeElement as HTMLElement;
    setLibraryOpen(true);
  };
  useEffect(() => { if (libraryOpen) search.current?.focus(); }, [libraryOpen]);
  const drafts = useLibraryDrafts(records, libraryOpen && !setup && !listLoading && transition === "idle");

  const refresh = async (token?: number) => {
    const [next, unavailable] = await Promise.all([studioRecords.list(), studioRecords.listIncompatible()]);
    if (token === undefined || generation.current === token) {
      setRecords(sortRecords(next));
      setIncompatible(unavailable.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)));
    }
  };
  const commitLibrary = (path = "/templates") => {
    active.current?.dispose(); active.current = null;
    setDestination(null); setSetup(false); acceptedPath.current = path;
  };
  const routeTo = async (requested: StudioAppRoute, historyMode: "push" | "replace" | "pop" = "push", recoveryMode?: "fresh" | "resume") => {
    const token = ++generation.current;
    setTransition("flushing"); setError(null); setNotice(null); setRetryIntent(null); setConfirmDelete(null);
    if (guard.current && !await guard.current()) {
      window.history.replaceState(null, "", acceptedPath.current);
      if (generation.current === token) setTransition("idle");
      return false;
    }
    if (generation.current !== token) return false;
    setTransition("loading");
    let candidate: ReactTemplateFieldSessionV2 | null = null;
    try {
      await studioRecords.migrateRecovery();
      if (requested.kind === "draft-workspace") {
        const old = requested.draftId.match(/^(single|family):(.*)$/);
        const matches = old ? [await studioRecords.recovery.resolveLegacy(old[1] as "single" | "family", old[2])] : await Promise.all([
          studioRecords.recovery.resolveLegacy("single", requested.draftId), studioRecords.recovery.resolveLegacy("family", requested.draftId),
        ]);
        const found = matches.filter(value => value !== null);
        const key = found.length === 1 ? found[0] : null;
        if (!key || !await studioRecords.recovery.inspect(key)) {
          commitLibrary(); window.history.replaceState(null, "", "/templates"); await refresh(token);
          setNotice("This draft is no longer available. Choose a template to create another output."); setTransition("idle"); return false;
        }
        requested = { kind: "output-workspace", templateId: studioEntityKey({ kind: key.kind, id: key.templateId }) };
      }
      let canonicalRoute: StudioAppRoute = requested;
      let next: Destination | null = null;
      const entity = routeEntity(requested);
      if (entity) {
        const resolution = await studioRecords.resolve(entity);
        if (generation.current !== token) return false;
        if (resolution.status === "ambiguous") {
          commitLibrary(); window.history.replaceState(null, "", "/templates");
          await refresh(token);
          if (generation.current !== token) return false;
          setError("This older link matches both a single design and a Family. Open the intended item from Library so Studio can create a canonical link.");
          setTransition("idle"); queueMicrotask(() => feedback.current?.focus()); return false;
        }
        if (resolution.status === "missing") throw new Error("Saved work was not found.");
        const expectedRole = (requested.kind === "template-settings" || requested.kind === "output-workspace") ? "template" : undefined;
        if (resolution.record.studio?.role !== expectedRole) throw new Error("This link does not match the saved product entity.");
        canonicalRoute = withEntity(requested, studioEntityKey(resolution.locator));
        let record = resolution.record;
        let lease: TemplateRecoveryLease | undefined;
        if (requested.kind === "output-workspace") {
          const saved = await studioRecords.recovery.inspect({ kind: resolution.locator.kind, templateId: record.id });
          if (generation.current !== token) return false;
          if (!saved && recoveryMode === "resume") {
            setResumePrompt(null);
            await refresh(token);
            if (generation.current !== token) return false;
            setNotice("This draft is no longer available. Open the template to create a new output.");
            setTransition("idle");
            return false;
          }
          if (saved && !recoveryMode) {
            setResumePrompt({ route: canonicalRoute, updatedAt: saved.updatedAt });
            window.history.replaceState(null, "", acceptedPath.current); setTransition("idle"); return false;
          }
          // An ordinary open may race a save from another tab after inspection.
          // Only the explicit Start from scratch decision may discard that save.
          ({ record, lease } = await studioRecords.beginOutput(record, recoveryMode ?? "resume"));
        }
        candidate = studioRecords.openSession(record, lease);
        const snapshot = await candidate.loadSaved(record.id);
        const repairable = "basePackage" in snapshot && snapshot.basePackage && snapshot.contentState && snapshot.error?.code === "materialization-failed";
        if (snapshot.status !== "ready" && !repairable) throw new Error(snapshot.error?.message ?? "Could not open saved work.");
        next = { generation: token, locator: resolution.locator, record, lease, session: candidate, settings: requested.kind === "template-settings" };
      }
      if (generation.current !== token) { candidate?.dispose(); return false; }
      const canonicalPath = studioAppRoutePath(canonicalRoute);
      active.current?.dispose(); active.current = candidate;
      setDestination(next); setSetup(canonicalRoute.kind === "new-template");
      setLibraryOpen(!next && canonicalRoute.kind === "templates" && historyMode !== "replace");
      if (historyMode === "push") window.history.pushState(null, "", canonicalPath);
      else if (historyMode === "replace" || window.location.pathname !== canonicalPath) window.history.replaceState(null, "", canonicalPath);
      acceptedPath.current = canonicalPath;
      try { await refresh(token); }
      catch (cause) {
        if (generation.current !== token) return false;
        setError(cause);
        setRetryIntent({ kind: "refresh", token });
        queueMicrotask(() => feedback.current?.focus());
      }
      if (generation.current !== token) return false;
      setTransition("idle");
      return true;
    } catch (cause) {
      candidate?.dispose();
      if (generation.current !== token) return false;
      if (!currentView.current.destination && !currentView.current.setup) commitLibrary();
      window.history.replaceState(null, "", acceptedPath.current);
      setError(cause); setRetryIntent({ kind: "route", route: requested, historyMode, recoveryMode }); setTransition("idle");
      queueMicrotask(() => feedback.current?.focus());
      return false;
    }
  };
  const navigatePath = (pathname: string, mode: "replace" | "pop") => {
    const parsed = parseStudioAppRoute(pathname);
    if (!parsed.recognized) {
      void routeTo({ kind: "templates" }, mode).then((success) => {
        if (!success) return;
        setError("That Studio page does not exist. Library is open instead.");
        setListLoading(false); queueMicrotask(() => feedback.current?.focus());
      });
      return;
    }
    void routeTo(parsed.route, mode);
  };
  useEffect(() => {
    navigatePath(window.location.pathname, "replace");
    const pop = () => navigatePath(window.location.pathname, "pop");
    window.addEventListener("popstate", pop);
    return () => { generation.current++; active.current?.dispose(); window.removeEventListener("popstate", pop); };
  }, []);
  useEffect(() => { if (transition === "idle") setListLoading(false); }, [transition]);

  useEffect(() => {
    const token = generation.current;
    let current = true; const objectUrls: string[] = [];
    void Promise.all(records.map(async (record) => {
      const hash = previewHash(record);
      if (!hash) return null;
      const saved = await studioRecords.getManagedAsset(studioLocator(record), hash);
      if (!saved || !current) return null;
      const url = URL.createObjectURL(saved.blob); objectUrls.push(url); return [studioEntityKey(studioLocator(record)), url] as const;
    })).then((entries) => { if (current) setPreviewUrls(Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => Boolean(entry)))); }).catch(cause => { if (current && generation.current === token) { setError(cause); setRetryIntent({ kind: "refresh", token }); } });
    return () => { current = false; objectUrls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [records]);

  const runAction = async (key: string, action: () => Promise<void>, success?: string) => {
    const token = generation.current;
    setOperation(key); setError(null); setNotice(null); setRetryIntent(null);
    try { await action(); await refresh(token); if (generation.current === token && success) setNotice(success); }
    catch (cause) { if (generation.current === token) { setError(cause); setRetryIntent({ kind: "action", key, action, success }); queueMicrotask(() => feedback.current?.focus()); } }
    finally { if (generation.current === token) setOperation(null); }
  };
  const retry = async () => {
    const intent = retryIntent;
    if (!intent) return;
    if (intent.kind === "route") { await routeTo(intent.route, intent.historyMode, intent.recoveryMode); return; }
    if (intent.kind === "action") { await runAction(intent.key, intent.action, intent.success); return; }
    if (generation.current !== intent.token) return;
    setError(null); setRetryIntent(null);
    try { await refresh(intent.token); }
    catch (cause) { if (generation.current === intent.token) { setError(cause); setRetryIntent(intent); } }
  };
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const createOutput = async (template: StudioRecord, resume = false, origin?: HTMLElement | null, promptForFresh = false) => {
    if (!promptForFresh && destination?.lease && studioEntityKey(destination.locator) === studioEntityKey(studioLocator(template))) {
      setLibraryOpen(false); setEditorRequest(n => n + 1); return;
    }
    recoveryOrigin.current = origin ?? null;
    await routeTo({ kind: "output-workspace", templateId: studioEntityKey(studioLocator(template)) }, "push", resume ? "resume" : undefined);
  };
  const back = () => { void routeTo({ kind: "templates" }); };
  const transitionBusy = transition !== "idle";
  const feedbackPanel = <>
    {error && <div ref={feedback} tabIndex={-1}><Alert tone="blocked" title={blockedStorageCause(failure) ? "Storage blocked" : "Studio could not complete the action"}><p>{error}</p>{retryIntent && <Button variant="secondary" size="small" disabled={transitionBusy || Boolean(operation)} onClick={() => void retry()}>Retry</Button>}</Alert></div>}
    <dialog className="studio-recovery-dialog" ref={resumeDialog} aria-labelledby="resume-title" onCancel={dismissRecovery}>
      <h2 id="resume-title">Continue your draft?</h2>
      <p>Your unfinished changes were saved {resumePrompt ? formatDate(resumePrompt.updatedAt) : ""}.</p>
      <p>Starting from scratch replaces your unfinished draft.</p>
      <div className="ui-action-row"><Button onClick={() => { const prompt = resumePrompt; setResumePrompt(null); if (prompt) void routeTo(prompt.route, "push", "resume"); }}>Continue draft</Button>
      <Button variant="secondary" onClick={() => { const prompt = resumePrompt; setResumePrompt(null); if (prompt) void routeTo(prompt.route, "push", "fresh"); }}>Start from scratch</Button>
      <Button variant="quiet" onClick={dismissRecovery}>Cancel</Button></div>
    </dialog>
    {notice && <div className="mt-notice"><Alert tone="repaired" title={notice} /></div>}
  </>;

  if (setup || destination?.settings) {
    const record = destination?.record;
    const snapshot = destination?.session.getSnapshot();
    const sources = snapshot && "family" in snapshot && snapshot.family ? snapshot.family.variants.map((variant) => ({ id: variant.id, name: variant.label ?? variant.packageValue.name, packageValue: variant.packageValue })) : snapshot && "basePackage" in snapshot && snapshot.basePackage ? [{ id: "source", name: snapshot.basePackage.name, packageValue: snapshot.basePackage }] : [];
    return <>{feedbackPanel}<StudioSetupWizard key={destination?.generation ?? "new"} transitionBusy={transitionBusy} navigationGuard={guard} initial={destination ? { session: destination.session, sources, name: destination.record.name, description: destination.record.description } : undefined} onCancel={back} onSaved={() => { void routeTo({ kind: "templates" }).then(accepted => { if (accepted) setNotice(record ? "Changes saved." : "Template saved."); }); }} persist={(session, metadata) => studioRecords.saveTemplate(session, metadata, record)} /></>;
  }
  if (destination && !destination.lease) return <>{feedbackPanel}<StudioFieldWorkspaceV2 transitionBusy={transitionBusy} session={destination.session} onBack={back} navigationGuard={guard} /></>;
  const templates = records.filter((record) => record.studio?.role === "template");
  const existing = records.filter((record) => !record.studio?.role);
  const visible = (record: StudioRecord) => record.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const library = <aside className="mt-library" hidden={!libraryOpen} aria-label="Template library" onKeyDown={event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (event.currentTarget.querySelector(".mt-card-actions button[aria-expanded=true]")) return;
    closeLibrary();
  }}>
    <div className="mt-library-tools"><label className="mt-search"><input type="search" aria-label="Search templates" placeholder="Search templates" value={query} ref={search} onChange={event => setQuery(event.target.value)} /><img src={searchIcon} alt="" /></label>
    <button className="mt-library-close" type="button" onClick={closeLibrary}>Close</button></div>
    <div className="mt-library-list">{studioRecords.migrationDiagnostics.length > 0 && <Alert tone="attention" title="Some older work could not be linked"><p>Unlinked records were retained internally and have not been discarded.</p></Alert>}
      {listLoading ? <Status role="status" tone="info">Loading saved Studio work…</Status> : error && !records.length ? null : <>
        <section aria-labelledby="studio-template-title"><h2 id="studio-template-title" className="ui-visually-hidden">Templates</h2>{templates.length > 0 && !templates.some(visible) && <p>No matching templates.</p>}
          {templates.length ? <div className="template-grid" ref={drafts.grid}>{templates.map(record => {
            const key = studioEntityKey(studioLocator(record));
            const unavailable = Boolean(operation) || transitionBusy;
            const summary = drafts.summaries[key];
            const hasDraft = summary?.status === "saved";
            const selected = Boolean(destination?.lease && studioEntityKey(destination.locator) === key);
            return <article hidden={!visible(record)} data-template-key={key} className="template-card" data-testid="template-card" key={key} aria-busy={operation === key}>
              <button type="button" className="mt-template-select" disabled={unavailable} aria-current={selected || undefined}
                aria-label={`Open template · ${record.name}`} onClick={event => void createOutput(record, false, event.currentTarget)}>
                <TemplateThumbnailStage name={record.name} src={previewUrls[key] ?? previewSource(record)} loading={Boolean(previewHash(record) && !previewUrls[key] && !previewSource(record))} />
                <span className="mt-caption"><span title={record.name}>{record.name}</span></span>
              </button>
              <div className="mt-card-actions">
                <TemplateCardActions name={record.name} disabled={unavailable}
                  onOpen={() => drafts.retry(key)}
                  onContinueDraft={hasDraft ? () => void createOutput(record, true) : undefined}
                  onStartFresh={hasDraft ? origin => void createOutput(record, false, origin, true) : undefined}
                  onSettings={() => void routeTo({ kind: "template-settings", templateId: key })}
                  onDelete={() => void runAction(key, () => studioRecords.remove(record), `${record.name} was deleted. Its unfinished draft was cleared.`)} />
              </div>
              {summary?.status === "unavailable" && <div className="template-card__failure"><span>Draft status unavailable</span><Button variant="quiet" size="small" onClick={() => drafts.retry(key)}>Retry</Button></div>}
            </article>;
          })}</div> : <EmptyState title="No templates yet" description="Add a template to begin the Studio workflow." />}
        </section>
        {existing.length > 0 && <section aria-labelledby="studio-existing-title"><div className="templates-page__section-heading"><h2 id="studio-existing-title" className="ui-section-title">Existing work</h2><span className="templates-page__count-badge">{existing.length} saved</span></div>
          {existing.length ? <div className="studio-existing-grid">{existing.map((record) => { const locator = studioLocator(record); const key = studioEntityKey(locator); const unavailable = operation === key || Boolean(operation) || transitionBusy; const conversion = record.studio?.conversion; return <Surface as="article" tone="raised" key={key} className="studio-library-card"><h3>{record.name}</h3><p>{isFamilyRecord(record) ? `Family · ${record.family.variants.length} variants` : "Single design"} · {formatDate(record.updatedAt)}</p>{conversion ? <Status tone={conversion.complete ? "repaired" : "attention"}>{conversion.complete ? "Conversion complete — original retained" : "Conversion incomplete — retry available"}</Status> : null}<div className="ui-action-row"><Button disabled={unavailable} onClick={() => void routeTo({ kind: "existing-work", workId: key })}>Open</Button>{!conversion?.complete ? <Button disabled={unavailable} variant="secondary" onClick={() => void runAction(key, () => studioRecords.convert(record), "Conversion complete. The original remains available.")}>{conversion ? "Retry conversion" : "Create template and retain current output"}</Button> : <><Button disabled={unavailable} onClick={() => void routeTo({ kind: "template-settings", templateId: studioEntityKey({ kind: locator.kind, id: conversion.templateId }) })}>Open template</Button><Button disabled={unavailable} variant="secondary" onClick={() => void routeTo({ kind: "draft-workspace", draftId: studioEntityKey({ kind: locator.kind, id: conversion.draftId }) })}>Continue output</Button></>}<Button disabled={unavailable} variant={confirmDelete === key ? "destructive" : "quiet"} onClick={() => { if (confirmDelete !== key) setConfirmDelete(key); else void runAction(key, async () => { await studioRecords.remove(record); setConfirmDelete(null); }, `${record.name} was deleted.`); }}>{confirmDelete === key ? "Confirm delete" : "Delete"}</Button>{confirmDelete === key ? <Button variant="quiet" onClick={() => setConfirmDelete(null)}>Cancel</Button> : null}</div></Surface>; })}</div> : <p className="ui-supporting-copy">No existing work.</p>}
        </section>}
        {incompatible.length ? <section aria-labelledby="studio-reimport-title"><div className="templates-page__section-heading"><h2 id="studio-reimport-title" className="ui-section-title">Reimport required</h2><span className="templates-page__count-badge">{incompatible.length}</span></div><p className="ui-supporting-copy">These items use an older image-field contract. Reimport the source package to use them again.</p><div className="studio-existing-grid">{incompatible.map((record) => { const key = `incompatible:${record.kind}:${record.id}`; const unavailable = operation === key || Boolean(operation) || transitionBusy; return <Surface as="article" tone="raised" key={key} className="studio-library-card"><h3>{record.name}</h3><p>{record.kind === "family" ? "Family" : "Single design"} · {record.updatedAt ? formatDate(record.updatedAt) : "Date unavailable"}</p><Status tone="attention">Reimport required</Status><div className="ui-action-row"><Button disabled>Open</Button><Button disabled variant="secondary">Settings</Button><Button disabled={unavailable} variant={confirmDelete === key ? "destructive" : "quiet"} onClick={() => { if (confirmDelete !== key) setConfirmDelete(key); else void runAction(key, async () => { await studioRecords.removeIncompatible(record); setConfirmDelete(null); }, `${record.name} was deleted.`); }}>{confirmDelete === key ? "Confirm delete" : "Delete"}</Button>{confirmDelete === key ? <Button variant="quiet" onClick={() => setConfirmDelete(null)}>Cancel</Button> : null}</div></Surface>; })}</div></section> : null}
      </>}

    </div>
    <footer className="mt-library-footer">
      <Button size="small" variant="quiet" disabled={Boolean(operation) || transitionBusy} onClick={() => void routeTo({ kind: "new-template" })}>Add template</Button>
    </footer>
  </aside>;
  return <div className="mt-shell"><Wordmark/>{feedbackPanel}<main id="app-main-content" className="mt-workspace" aria-label="Template workspace" aria-busy={transitionBusy}>
    {library}
    {destination?.lease ? <DraftEditor key={destination.generation} transitionBusy={transitionBusy} session={destination.session} record={destination.record}
      lease={destination.lease} guard={guard} onBack={back} onExported={() => setNotice("Output exported.")}
      workspace={{ libraryOpen, toggleLibrary, closeLibrary: () => setLibraryOpen(false), mode, chooseMode, editorRequest,
        settings: () => void routeTo({kind:"template-settings",templateId:studioEntityKey(destination.locator)}) }} />
      : <EmptyStage libraryOpen={libraryOpen} toggleLibrary={toggleLibrary} mode={mode} choose={chooseMode}/>}
  </main></div>;
}

function TemplateCardActions({ name, disabled, onOpen, onSettings, onDelete, onContinueDraft, onStartFresh }: {
  name: string;
  disabled: boolean;
  onOpen(): void;
  onSettings(): void;
  onDelete(): void;
  onContinueDraft?(): void;
  onStartFresh?(origin: HTMLElement | null): void;
}) {
  const [confirming, setConfirming] = useState(false);
  const reset = useCallback(() => setConfirming(false), []);
  const menu = useRef<HTMLDivElement>(null);
  return <div ref={menu} className="template-card__menu"><Menu label={<img src={moreIcon} alt=""/>} accessibleLabel={`Actions for ${name}`} disabled={disabled} onOpen={onOpen} onClose={reset}>
    {confirming ? <>
      <div className="ui-menu__confirmation"><strong>Delete {name}?</strong><p>Also deletes its unfinished draft.</p></div>
      <MenuItem autoFocus onClick={reset}>Cancel</MenuItem>
      <MenuItem destructive disabled={disabled} onClick={onDelete}><Trash2 size={15} aria-hidden="true" /> Confirm delete</MenuItem>
    </> : <>
      {onContinueDraft && <MenuItem disabled={disabled} onClick={onContinueDraft}>Continue draft</MenuItem>}
      {onStartFresh && <MenuItem disabled={disabled} onClick={() => onStartFresh(menu.current?.querySelector("button[aria-haspopup]") ?? null)}><RotateCcw size={15} aria-hidden="true" />Start fresh…</MenuItem>}
      <MenuItem disabled={disabled} onClick={onSettings}><Settings size={15} aria-hidden="true" /> Template Settings</MenuItem>
      <MenuItem destructive disabled={disabled} closeOnSelect={false} onClick={() => setConfirming(true)}><Trash2 size={15} aria-hidden="true" /> Delete</MenuItem>
    </>}
  </Menu></div>;
}
