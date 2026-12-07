import { useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useTranslations } from "use-intl";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { EntryStatus, FolderEntry, PairedFile } from "../../../libs/folder-diff/types";
import { EntryDiff } from "./EntryDiff";

const STATUS_ORDER: EntryStatus[] = ["added", "removed", "modified", "skipped", "identical"];

// 状态徽章配色：沿用主题变量
const STATUS_CLASS: Record<EntryStatus, string> = {
  added: "text-success",
  removed: "text-danger",
  modified: "text-accent-cyan",
  identical: "text-fg-muted",
  skipped: "text-warning",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface EntryListProps {
  entries: FolderEntry[];
  pairsByPath: Map<string, PairedFile>;
}

export function EntryList({ entries, pairsByPath }: EntryListProps) {
  const t = useTranslations("folder-diff");
  // Identical 默认隐藏
  const [activeStatuses, setActiveStatuses] = useState<Set<EntryStatus>>(
    new Set(["added", "removed", "modified", "skipped"])
  );
  const [expandedPath, setExpandedPath] = useState<string | null>(null);

  const counts = new Map<EntryStatus, number>();
  for (const e of entries) counts.set(e.status, (counts.get(e.status) ?? 0) + 1);

  const visible = entries.filter((e) => activeStatuses.has(e.status));

  const selected = visible.find(entry => entry.path === expandedPath && entry.status === "modified");
  const pair = selected && pairsByPath.get(selected.path);
  const parentRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: visible.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 32,
    overscan: 10,
  });

  function toggleStatus(s: EntryStatus) {
    const next = new Set(activeStatuses);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    setActiveStatuses(next);
  }

  function labelOf(s: EntryStatus): string {
    const key = `status${s.charAt(0).toUpperCase()}${s.slice(1)}` as
      | "statusAdded"
      | "statusRemoved"
      | "statusModified"
      | "statusIdentical"
      | "statusSkipped";
    return t(key);
  }

  const changedCount = entries.filter((e) => e.status !== "identical").length;

  return (
    <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
        {STATUS_ORDER.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={activeStatuses.has(s)}
            onClick={() => toggleStatus(s)}
            className={`font-mono text-xs px-2 py-2 rounded border transition-colors cursor-pointer ${
              activeStatuses.has(s)
                ? "border-border-default bg-bg-elevated " + STATUS_CLASS[s]
                : "border-transparent text-fg-muted hover:bg-bg-elevated"
            }`}
          >
            {labelOf(s)} {counts.get(s) ?? 0}
          </button>
        ))}
      </div>

      {changedCount === 0 ? (
        <div className="flex items-center justify-center h-32 text-fg-muted">
          {t("allIdentical")}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex items-center justify-center h-32 text-fg-muted">{t("noEntries")}</div>
      ) : (
        <div
          ref={parentRef}
          className={`border border-border-default rounded-lg bg-bg-surface max-h-[45vh] lg:max-h-[70vh] overflow-auto ${pair ? "" : "lg:col-span-2"}`}
        >
          <div style={{ height: `${virtualizer.getTotalSize()}px` }} className="relative">
            {virtualizer.getVirtualItems().map((vi) => {
              const e = visible[vi.index];
              const expandable = e.status === "modified";
              const expanded = expandedPath === e.path;
              return (
                <div
                  key={vi.key}
                  data-index={vi.index}
                  ref={virtualizer.measureElement}
                  className="absolute inset-x-0 border-b border-border-default last:border-b-0"
                  style={{ transform: `translateY(${vi.start}px)` }}
                >
                  <button
                    type="button"
                    aria-expanded={expandable ? expanded : undefined}
                    disabled={!expandable}
                    onClick={() => setExpandedPath(expanded ? null : e.path)}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left font-mono text-xs ${
                      expandable ? "cursor-pointer hover:bg-bg-base" : "cursor-default"
                    }`}
                    title={e.status === "skipped" ? t("skippedHint") : undefined}
                  >
                    {expandable ? (
                      expanded ? (
                        <ChevronDown size={12} className="shrink-0" />
                      ) : (
                        <ChevronRight size={12} className="shrink-0" />
                      )
                    ) : (
                      <span className="w-3 shrink-0" />
                    )}
                    <span className={`w-16 sm:w-24 shrink-0 ${STATUS_CLASS[e.status]}`}>
                      {labelOf(e.status)}
                    </span>
                    <span className="min-w-0 break-all text-fg-primary">{e.path}</span>
                    <span className="ml-auto shrink-0 text-fg-muted">
                      {e.status === "modified" && e.aSize !== null && e.bSize !== null
                        ? `${formatSize(e.aSize)} → ${formatSize(e.bSize)}`
                        : formatSize(e.bSize ?? e.aSize ?? 0)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {pair?.a && pair.b && selected && (
        <section className="min-w-0 rounded-md border border-border-default bg-bg-surface p-3" aria-label={selected.path}>
          <h3 className="break-all font-mono text-sm font-semibold">{selected.path}</h3>
          <EntryDiff a={pair.a} b={pair.b} />
        </section>
      )}
    </div>
  );
}
