import { useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useTranslations } from "use-intl";
import { ChevronDown, ChevronRight } from "lucide-react";
import { PaneFrame } from "../../../components/workbench";
import type { EntryStatus, FolderEntry, PairedFile } from "../../../libs/folder-diff/types";
import { EntryDiff } from "./EntryDiff";

const STATUS_ORDER: EntryStatus[] = ["added", "removed", "modified", "skipped", "identical"];

// 状态徽章配色：沿用主题变量
const STATUS_CLASS: Record<EntryStatus, string> = {
  added: "text-success",
  removed: "text-danger",
  modified: "text-signal-accent",
  identical: "text-fg-muted",
  skipped: "text-warning",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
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

  const selected = visible.find(
    (entry) => entry.path === expandedPath && entry.status === "modified"
  );
  const pair = selected && pairsByPath.get(selected.path);
  const parentRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: visible.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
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
    <div className="border-t border-border-grid">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border-grid bg-bg-rail px-3 py-2">
        {STATUS_ORDER.map((s) => {
          const active = activeStatuses.has(s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStatus(s)}
              className={`min-h-[1.75rem] cursor-pointer rounded-[2px] border px-2.5 py-0.5 font-mono text-[0.8125rem] font-medium transition-[background-color,border-color,color] duration-100 ${
                active
                  ? `border-border-control bg-bg-plate bevel-cap ${STATUS_CLASS[s]}`
                  : "border-transparent bg-transparent text-fg-muted hover:border-border-grid hover:bg-bg-plate"
              }`}
            >
              {labelOf(s)} {counts.get(s) ?? 0}
            </button>
          );
        })}
      </div>

      {changedCount === 0 ? (
        <div className="flex h-32 items-center justify-center bg-bg-readout text-[0.875rem] text-fg-muted">
          {t("allIdentical")}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex h-32 items-center justify-center bg-bg-readout text-[0.875rem] text-fg-muted">
          {t("noEntries")}
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-px lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
          <div
            ref={parentRef}
            className={`max-h-[45vh] overflow-auto bg-bg-readout lg:max-h-[70vh] ${
              pair ? "" : "lg:col-span-2"
            }`}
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
                    className="absolute inset-x-0 border-b border-border-grid last:border-b-0"
                    style={{ transform: `translateY(${vi.start}px)` }}
                  >
                    <button
                      type="button"
                      aria-expanded={expandable ? expanded : undefined}
                      disabled={!expandable}
                      onClick={() => setExpandedPath(expanded ? null : e.path)}
                      className={`flex w-full items-center gap-2 border-l-2 px-3 py-2 text-left font-mono text-[0.8125rem] transition-colors duration-100 ${
                        expanded
                          ? "border-l-signal-accent bg-bg-plate"
                          : "border-l-transparent"
                      } ${expandable ? "cursor-pointer hover:bg-bg-plate" : "cursor-default"}`}
                      title={e.status === "skipped" ? t("skippedHint") : undefined}
                    >
                      {expandable ? (
                        expanded ? (
                          <ChevronDown size={14} className="shrink-0 text-fg-muted" aria-hidden="true" />
                        ) : (
                          <ChevronRight size={14} className="shrink-0 text-fg-muted" aria-hidden="true" />
                        )
                      ) : (
                        <span className="w-3.5 shrink-0" />
                      )}
                      <span className={`w-20 shrink-0 font-medium sm:w-24 ${STATUS_CLASS[e.status]}`}>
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

          {pair?.a && pair.b && selected && (
            <PaneFrame label={selected.path} variant="output" className="min-w-0">
              <div className="bg-bg-readout px-3 py-2">
                <EntryDiff a={pair.a} b={pair.b} />
              </div>
            </PaneFrame>
          )}
        </div>
      )}
    </div>
  );
}
