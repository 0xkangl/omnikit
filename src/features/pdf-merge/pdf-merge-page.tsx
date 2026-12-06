import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import { showToast } from "../../libs/toast";
import { fromEvent } from "file-selector";
import { formatBytes } from "../../utils/storage";
import { Button } from "../../components/ui/button";
import { Plus, X, GripVertical, Eye, EyeOff, Download, RotateCw } from "lucide-react";
import RelatedTools from "../../components/related-tools";
import PrivacyBanner from "../../components/privacy-banner";
import DescriptionSection from "../../components/description-section";
import { mergePdfs, getPdfPageCount } from "../../libs/pdf-merge/merge";
import { renderThumbnail } from "../../libs/pdf-merge/thumbnail";
import type { PdfFileEntry, MergeProgress } from "../../libs/pdf-merge/types";

const THUMBNAIL_CONCURRENCY = 3;

function Conversion() {
  const t = useTranslations("pdf-merge");

  const [files, setFiles] = useState<PdfFileEntry[]>([]);
  const [merging, setMerging] = useState(false);
  const [progress, setProgress] = useState<MergeProgress | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultPages, setResultPages] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);

  const dragItemRef = useRef<number | null>(null);
  const dragOverItemRef = useRef<number | null>(null);

  const enabledFiles = files.filter((f) => f.enabled);
  const totalPages = enabledFiles.reduce((sum, f) => sum + f.pageCount, 0);
  const canMerge =
    enabledFiles.length >= 2 && enabledFiles.every((f) => f.pageCount > 0) && !merging;

  async function handleFileInput(fileList: FileList | File[] | null) {
    if (!fileList?.length) return;
    const pdfFiles = Array.from(fileList).filter((file) =>
      file.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfFiles.length < fileList.length) showToast(t("onlyPdfSupported"), "warning");
    const entries: PdfFileEntry[] = pdfFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      name: file.name,
      size: file.size,
      pageCount: 0,
      thumbnailUrl: null,
      arrayBuffer: new ArrayBuffer(0),
      enabled: true,
    }));
    setFiles((prev) => [...prev, ...entries]);

    function update(id: string, fields: Partial<PdfFileEntry>) {
      setFiles((prev) => prev.map((entry) => (entry.id === id ? { ...entry, ...fields } : entry)));
    }
    let nextIndex = 0;
    async function loadNext() {
      while (nextIndex < entries.length) {
        const entry = entries[nextIndex++];
        try {
          const arrayBuffer = await entry.file.arrayBuffer();
          const pageCount = await getPdfPageCount(arrayBuffer);
          update(entry.id, { arrayBuffer, pageCount });
          try {
            const thumbnailUrl = await renderThumbnail(arrayBuffer);
            update(entry.id, { thumbnailUrl });
          } catch {
            // Merging can proceed when only the thumbnail fails.
          }
        } catch (error) {
          setFiles((prev) => prev.filter((item) => item.id !== entry.id));
          const key =
            error instanceof Error && /encrypt/i.test(error.message)
              ? "encryptedPdf"
              : "corruptedPdf";
          showToast(`${entry.name}: ${t(key)}`, "danger");
        }
      }
    }
    await Promise.all(
      Array.from({ length: Math.min(THUMBNAIL_CONCURRENCY, entries.length) }, loadNext)
    );
  }

  function handleDelete(id: string) {
    setFiles((prev) => prev.filter((entry) => entry.id !== id));
  }

  function handleToggle(id: string) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f)));
  }

  function handleDragStart(index: number) {
    dragItemRef.current = index;
  }

  function handleDragEnter(index: number) {
    dragOverItemRef.current = index;
  }

  function handleDragEnd() {
    if (dragItemRef.current === null || dragOverItemRef.current === null) return;
    const from = dragItemRef.current;
    const to = dragOverItemRef.current;
    if (from === to) return;

    setFiles((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(from, 1);
      updated.splice(to, 0, moved);
      return updated;
    });

    dragItemRef.current = null;
    dragOverItemRef.current = null;
  }

  async function handleMerge() {
    if (!canMerge) return;
    const pagesAtMerge = totalPages;
    const buffers = enabledFiles.map((f) => f.arrayBuffer);
    setMerging(true);
    setProgress(null);
    setError(null);
    setResultBlob(null);
    setResultPages(0);

    try {
      const result = await mergePdfs(buffers, (current, total) => {
        setProgress({ current, total });
      });
      const blob = new Blob([new Uint8Array(result)], { type: "application/pdf" });
      setResultBlob(blob);
      setResultPages(pagesAtMerge);
      setFiles([]);
    } catch (e) {
      setError(t("mergeFailed"));
      showToast(t("mergeFailed"), "danger");
    } finally {
      setMerging(false);
      setProgress(null);
    }
  }

  function handleDownload() {
    if (!resultBlob) return;
    const url = URL.createObjectURL(resultBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "merged.pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleNewMerge() {
    setFiles([]);
    setResultBlob(null);
    setResultPages(0);
    setError(null);
    setProgress(null);
    setMerging(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (addMoreInputRef.current) addMoreInputRef.current.value = "";
  }

  // Result state
  if (resultBlob) {
    return (
      <section className="mt-4">
        <div className="rounded-xl border border-accent-cyan/30 bg-accent-cyan-dim/10 p-6 text-center">
          <div className="text-2xl mb-2">✅</div>
          <p className="text-fg-primary font-semibold text-lg mb-2">{t("mergeSuccess")}</p>
          <p className="text-fg-secondary text-sm mb-6">
            {t("mergedResult", {
              name: "merged.pdf",
              pages: resultPages,
              size: formatBytes(resultBlob.size),
            })}
          </p>
          <div className="flex items-center justify-center gap-3">
            <Button variant="primary" size="md" onClick={handleDownload}>
              <Download size={16} className="me-1.5" />
              {t("download")}
            </Button>
            <Button variant="outline" size="md" onClick={handleNewMerge}>
              <RotateCw size={16} className="me-1.5" />
              {t("newMerge")}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // Empty state — drop zone
  const dropZone = (
    <div
      className="relative text-xl rounded-lg border-2 border-dashed border-accent-cyan/30 bg-accent-cyan-dim/10 text-accent-cyan"
      style={{ width: "100%", height: "12rem" }}
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center px-4 pointer-events-none">
        <span className="text-3xl mb-2">📑</span>
        <span className="font-bold">{t("dropPdf")}</span>
        <span className="text-sm mt-1 text-accent-cyan/70">{t("supportedFormats")}</span>
      </div>
      <input
        onDragOver={(event) => event.preventDefault()}
        onDrop={async (event) => {
          event.preventDefault();
          await handleFileInput((await fromEvent(event.nativeEvent)) as File[]);
        }}
        aria-label={t("dropPdf")}
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        multiple
        className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
        onClick={() => {
          if (fileInputRef.current) fileInputRef.current.value = "";
        }}
        onChange={(e) => handleFileInput(e.target.files)}
      />
    </div>
  );

  return (
    <section className="mt-4">
      {files.length === 0 ? (
        dropZone
      ) : (
        <>
          {/* File list */}
          <div className="space-y-2">
            {files.map((file, index) => (
              /* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- drag-and-drop reorder */
              <div
                key={file.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => e.preventDefault()}
                className={`flex items-center gap-3 rounded-lg border border-border-default bg-bg-surface p-3 transition-opacity ${
                  !file.enabled ? "opacity-50" : ""
                }`}
              >
                {/* Drag handle */}
                <button
                  type="button"
                  className="cursor-grab text-fg-muted hover:text-fg-secondary shrink-0"
                  aria-label="Drag to reorder"
                >
                  <GripVertical size={18} />
                </button>

                {/* Thumbnail */}
                <div className="w-[60px] h-[80px] shrink-0 rounded border border-border-default bg-bg-input flex items-center justify-center overflow-hidden">
                  {file.thumbnailUrl ? (
                    <img
                      src={file.thumbnailUrl}
                      alt={file.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-5 h-5 border-2 border-accent-cyan border-t-transparent rounded-full animate-spin" />
                  )}
                </div>

                {/* File info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-fg-primary truncate">{file.name}</p>
                  <p className="text-xs text-fg-muted mt-0.5">
                    {file.pageCount > 0 ? t("pages", { count: file.pageCount }) : "..."} ·{" "}
                    {formatBytes(file.size, 1000, 2)}
                  </p>
                </div>

                {/* Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggle(file.id)}
                  className="shrink-0 text-fg-muted hover:text-fg-secondary transition-colors"
                  title={file.enabled ? "Exclude from merge" : "Include in merge"}
                >
                  {file.enabled ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>

                {/* Delete */}
                <button
                  type="button"
                  onClick={() => handleDelete(file.id)}
                  className="shrink-0 text-fg-muted hover:text-danger transition-colors"
                  title="Remove"
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>

          {/* Add more button + file/page count */}
          <div className="mt-3 flex items-center justify-between">
            <div>
              <input
                ref={addMoreInputRef}
                type="file"
                accept=".pdf"
                multiple
                className="hidden"
                onChange={(e) => handleFileInput(e.target.files)}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (addMoreInputRef.current) addMoreInputRef.current.click();
                }}
              >
                <Plus size={14} className="me-1" />
                {t("addMoreFiles")}
              </Button>
            </div>
            <div className="text-sm text-fg-secondary">
              <span className="font-medium">
                {t("mergeButtonInfo", { count: enabledFiles.length, pages: totalPages })}
              </span>
              {files.length - enabledFiles.length > 0 && (
                <span className="ml-2 text-fg-muted">
                  ({t("excludedCount", { count: files.length - enabledFiles.length })})
                </span>
              )}
            </div>
          </div>

          {/* Merge progress bar */}
          {merging && progress && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-fg-muted mb-1">
                <span>
                  {t("mergeProgress", { current: progress.current, total: progress.total })}
                </span>
                <span>{Math.round((progress.current / progress.total) * 100)}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-bg-input overflow-hidden">
                <div
                  className="h-full bg-accent-cyan rounded-full transition-all duration-300"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Merge button */}
          <div className="mt-4 flex justify-center">
            <Button
              variant="primary"
              size="lg"
              disabled={!canMerge}
              onClick={handleMerge}
              className="w-full max-w-md rounded-full uppercase font-bold"
            >
              {merging ? t("merging") : t("mergeButton")}
            </Button>
          </div>

          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </>
      )}
    </section>
  );
}

function Description() {
  return <DescriptionSection namespace="pdf-merge" />;
}

export default function PdfMergePage() {
  const t = useTranslations("tools");
  return (
    <Layout categoryLabel={t("categories.visual")} categorySlug="visual-media">
      <div className="container mx-auto px-4 pt-3 pb-6">
        <PrivacyBanner variant="files" />
        <Conversion />
        <Description />
        <RelatedTools currentTool="pdf-merge" />
      </div>
    </Layout>
  );
}
