import { useEffect, useRef, type ChangeEvent, type DragEvent } from "react";
import { useTranslations } from "use-intl";
import { FolderOpen } from "lucide-react";
import { showToast } from "../../../libs/toast";
import {
  collectFromEntry,
  collectFromFileList,
  TooManyFilesError,
} from "../../../libs/folder-diff/scan";
import type { ScanResult } from "../../../libs/folder-diff/types";

export interface FolderPickerProps {
  label: string;
  accent: "cyan" | "purple";
  scan: ScanResult | null;
  onScan: (scan: ScanResult | null) => void;
  includeIgnored: boolean;
}

export function FolderPicker({ label, accent, scan, onScan, includeIgnored }: FolderPickerProps) {
  const t = useTranslations("folder-diff");
  const tc = useTranslations("common");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const revision = useRef(0);
  useEffect(
    () => () => {
      revision.current++;
    },
    [includeIgnored]
  );

  const dotClass = accent === "cyan" ? "bg-accent-cyan/60" : "bg-accent-purple/60";
  const labelClass = accent === "cyan" ? "text-accent-cyan" : "text-accent-purple";

  function applyScan(fn: () => ScanResult | Promise<ScanResult>) {
    const request = ++revision.current;
    Promise.resolve()
      .then(fn)
      .then((result) => {
        if (request === revision.current) onScan(result);
      })
      .catch((e) => {
        if (request !== revision.current) return;
        showToast(
          e instanceof TooManyFilesError ? t("tooManyFiles") : t("notAFolder"),
          "danger",
          3000
        );
      });
  }

  function onPick(ev: ChangeEvent<HTMLInputElement>) {
    const files = ev.target.files ? Array.from(ev.target.files) : [];
    ev.target.value = "";
    if (files.length > 0) applyScan(() => collectFromFileList(files, includeIgnored));
  }

  function onDrop(ev: DragEvent<HTMLDivElement>) {
    ev.preventDefault();
    const entry = ev.dataTransfer.items[0]?.webkitGetAsEntry();
    if (!entry || !entry.isDirectory) {
      showToast(t("notAFolder"), "danger", 3000);
      return;
    }
    applyScan(() => collectFromEntry(entry as FileSystemDirectoryEntry, includeIgnored));
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${dotClass}`} />
          <span className={`font-mono text-sm font-semibold ${labelClass}`}>{label}</span>
        </div>
        {scan && (
          <button
            type="button"
            className="text-danger text-xs hover:text-danger/80 transition-colors cursor-pointer"
            onClick={() => {
              revision.current++;
              onScan(null);
            }}
          >
            {tc("clear")}
          </button>
        )}
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- 拖拽区，键盘路径走内部 button */}
      <div
        onDrop={onDrop}
        onDragOver={(ev) => ev.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="flex flex-col items-center justify-center gap-2 h-32 border border-dashed border-border-default rounded-lg bg-bg-elevated hover:border-glow transition-colors cursor-pointer"
      >
        <FolderOpen size={20} className="text-fg-muted" />
        {scan ? (
          <>
            <span className="font-mono text-sm text-fg-primary">
              {t("scanSummary", { name: scan.folderName, count: scan.files.length })}
            </span>
            {scan.ignoredCount > 0 && (
              <span className="text-xs text-fg-muted">
                {t("ignoredNote", { count: scan.ignoredCount })}
              </span>
            )}
          </>
        ) : (
          <button type="button" className="text-xs text-fg-secondary cursor-pointer">
            {t("dropHint")}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={onPick}
        aria-label={t("selectFolder")}
        {...({ webkitdirectory: "" } as Record<string, string>)}
      />
    </div>
  );
}
