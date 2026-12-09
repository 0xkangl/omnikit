import { useEffect, useRef, type ChangeEvent, type DragEvent } from "react";
import { useTranslations } from "use-intl";
import { FolderOpen, X } from "lucide-react";
import { PaneFrame, MicroButton } from "../../../components/workbench";
import { showToast } from "../../../libs/toast";
import {
  collectFromEntry,
  collectFromFileList,
  TooManyFilesError,
} from "../../../libs/folder-diff/scan";
import type { ScanResult } from "../../../libs/folder-diff/types";

export interface FolderPickerProps {
  label: string;
  scan: ScanResult | null;
  onScan: (scan: ScanResult | null) => void;
  includeIgnored: boolean;
}

export function FolderPicker({ label, scan, onScan, includeIgnored }: FolderPickerProps) {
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
    <PaneFrame
      label={label}
      variant="input"
      active={Boolean(scan)}
      meta={scan ? `${scan.files.length} files` : undefined}
      actions={
        scan ? (
          <MicroButton
            danger
            onClick={() => {
              revision.current++;
              onScan(null);
            }}
          >
            <X size={14} aria-hidden="true" />
            {tc("clear")}
          </MicroButton>
        ) : undefined
      }
    >
      <div className="p-3">
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- 拖拽区，键盘路径走内部 button */}
        <div
          onDrop={onDrop}
          onDragOver={(ev) => ev.preventDefault()}
          onClick={() => inputRef.current?.click()}
          className="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-[3px] border border-dashed border-border-control bg-bg-plate px-4 text-center transition-colors duration-100 hover:border-signal-accent"
        >
          <FolderOpen size={20} className="text-fg-muted" aria-hidden="true" />
          {scan ? (
            <>
              <span className="font-mono text-[0.875rem] text-fg-primary">
                {t("scanSummary", { name: scan.folderName, count: scan.files.length })}
              </span>
              {scan.ignoredCount > 0 && (
                <span className="text-[0.8125rem] text-fg-muted">
                  {t("ignoredNote", { count: scan.ignoredCount })}
                </span>
              )}
            </>
          ) : (
            <button
              type="button"
              className="cursor-pointer text-[0.875rem] text-fg-secondary hover:text-fg-primary"
            >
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
    </PaneFrame>
  );
}
