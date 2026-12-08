import { useEffect, useRef, useState } from "react";
import {
  studioEntityKey,
  studioLocator,
  studioRecords,
  type StudioRecord,
} from "./studioRecords";

type DraftInfo =
  | { status: "saved"; updatedAt: string }
  | { status: "fresh" | "unavailable" };

/** Read only visible summaries. The recovery slot and its assets stay repository-owned. */
export function useLibraryDrafts(records: StudioRecord[], enabled: boolean) {
  const grid = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{
    records: StudioRecord[];
    summaries: Record<string, DraftInfo>;
  }>();
  const retryRead = useRef<((key: string) => void) | undefined>(undefined);
  useEffect(() => {
    if (!enabled || !grid.current) return;
    let current = true;
    let active = 0;
    const queued = new Set<string>();
    const visible = new Set<string>();
    const pending = new Set<string>();
    const summaries: Record<string, DraftInfo> = {};
    const lookup = new Map(
      records.map((record) => [studioEntityKey(studioLocator(record)), record])
    );
    const drain = () => {
      for (const key of queued) {
        if (!current || active >= 3) break;
        queued.delete(key);
        const record = lookup.get(key);
        if (!record || !visible.has(key)) continue;
        pending.add(key);
        active++;
        void studioRecords.recovery
          .inspect({ kind: studioLocator(record).kind, templateId: record.id })
          .then((saved) => {
            summaries[key] = saved
              ? { status: "saved", updatedAt: saved.updatedAt }
              : { status: "fresh" };
          })
          .catch(() => {
            summaries[key] = { status: "unavailable" };
          })
          .finally(() => {
            active--;
            pending.delete(key);
            if (current) {
              setResult({ records, summaries: { ...summaries } });
              drain();
            }
          });
      }
    };

    retryRead.current = (key) => {
      if (pending.has(key) || !visible.has(key)) return;
      queued.add(key);
      drain();
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const key = (entry.target as HTMLElement).dataset.templateKey!;
        if (!entry.isIntersecting) {
          visible.delete(key);
          continue;
        }
        visible.add(key);
        if (!summaries[key] && !pending.has(key)) queued.add(key);
      }
      drain();
    });
    setResult({ records, summaries: {} });
    grid.current
      .querySelectorAll("[data-template-key]")
      .forEach((el) => observer.observe(el));
    return () => {
      retryRead.current = undefined;
      current = false;
      observer.disconnect();
    };
  }, [records, enabled]);
  return {
    grid,
    summaries: result?.records === records ? result.summaries : {},
    retry: (key: string) => retryRead.current?.(key),
  };
}
