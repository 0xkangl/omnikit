import "../../styles/prism-theme.css";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type UIEvent,
} from "react";
import { Columns2, Download, FileImage, Trash2, Upload } from "lucide-react";
import { useTranslations } from "use-intl";
import DescriptionSection from "../../components/description-section";
import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import { StyledCheckbox } from "../../components/ui/input";
import {
  ControlDeck,
  PaneFrame,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import { useIsMobile } from "../../hooks/use-is-mobile";
import { isBinaryFile } from "../../libs/file/binary-sniff";
import { exceedsTextByteLimit, MAX_FILE_BYTES } from "../../libs/file/limits";
import { downloadMd, exportPng } from "../../libs/markdown/export";
import { renderMarkdown } from "../../libs/markdown/render";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import { showToast } from "../../libs/toast";
import { EditorView } from "./components/EditorView";
import { PreviewView } from "./components/PreviewView";

type EditorMode = "edit" | "preview" | "split";

interface Persisted {
  editorMode: EditorMode;
}

const DEFAULT_PERSISTED: Persisted = { editorMode: "preview" };
const RENDER_DEBOUNCE_MS = 200;
const AUTO_RENDER_MAX_BYTES = 512 * 1024;

function readPersisted(): Persisted {
  if (typeof window === "undefined") return DEFAULT_PERSISTED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.markdown);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    const em = parsed.editorMode;
    return {
      editorMode:
        em === "edit" || em === "preview" || em === "split" ? em : "preview",
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function MarkdownPageBody() {
  const t = useTranslations("markdown");
  const tc = useTranslations("common");

  const [markdown, setMarkdown] = useState("");
  const [editorMode, setEditorMode] = useState<EditorMode>(
    DEFAULT_PERSISTED.editorMode,
  );
  const [preview, setPreview] = useState<{
    source: string;
    allowRemoteImages: boolean;
    html: string;
  } | null>(null);
  const [allowRemoteImages, setAllowRemoteImages] = useState(false);
  const renderedHtml =
    preview?.allowRemoteImages === allowRemoteImages ? preview.html : "";
  const exportHtml = preview?.source === markdown ? renderedHtml : "";
  const [hydrated, setHydrated] = useState(false);
  const [pendingLargeRender, setPendingLargeRender] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragCounterRef = useRef(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const scrollLockRef = useRef(false);

  const isMobile = useIsMobile();

  const tooLargeForAuto = exceedsTextByteLimit(markdown, AUTO_RENDER_MAX_BYTES);
  const wordCount = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
  const charCount = markdown.length;
  const readMin = wordCount ? Math.max(1, Math.ceil(wordCount / 200)) : 0;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const persisted = readPersisted();
    setEditorMode(
      isMobile && persisted.editorMode === "split"
        ? "preview"
        : persisted.editorMode,
    );
    setHydrated(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.markdown,
        JSON.stringify({ editorMode }),
      );
    } catch {
      // Storage may be unavailable in restricted browsing contexts.
    }
  }, [editorMode, hydrated]);

  useEffect(() => {
    if (isMobile && editorMode === "split") {
      setEditorMode("preview");
    }
  }, [isMobile]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!markdown) {
      setPreview(null);
      setPendingLargeRender(false);
      return;
    }
    if (tooLargeForAuto) {
      setPendingLargeRender(true);
      return;
    }
    setPendingLargeRender(false);
    const id = setTimeout(() => {
      setPreview({
        source: markdown,
        allowRemoteImages,
        html: renderMarkdown(markdown, allowRemoteImages),
      });
    }, RENDER_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [markdown, tooLargeForAuto, allowRemoteImages]);

  function manualRender() {
    setPreview({
      source: markdown,
      allowRemoteImages,
      html: renderMarkdown(markdown, allowRemoteImages),
    });
    setPendingLargeRender(false);
  }

  function changeRemoteImagePermission(allowed: boolean) {
    setAllowRemoteImages(allowed);
    if (!allowed) setPreview(null);
  }

  // ---- File ops ----

  function changeText(text: string, fromFile = false) {
    if (exceedsTextByteLimit(text, MAX_FILE_BYTES)) {
      showToast(
        tc("textTooLarge", { limit: MAX_FILE_BYTES / (1024 * 1024) }),
        "danger",
        3000,
      );
      return;
    }
    if (fromFile) changeRemoteImagePermission(false);
    setMarkdown(text);
    if (fromFile) showToast(tc("fileLoaded"), "success", 2000);
  }

  async function handleFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      showToast(tc("tooLarge"), "danger", 3000);
      return;
    }
    const binary = await isBinaryFile(file);
    if (binary) {
      showToast(tc("binaryRejected"), "danger", 3000);
      return;
    }
    const text = await file.text();
    changeText(text, true);
  }

  function onPickFile(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (file) void handleFile(file);
  }

  function onDownload() {
    if (!markdown) {
      showToast(t("nothingToExport"), "danger", 2000);
      return;
    }
    downloadMd(markdown);
  }

  async function onExportPng() {
    if (!exportHtml || !previewRef.current) {
      showToast(t("nothingToExport"), "danger", 2000);
      return;
    }
    try {
      await exportPng(previewRef.current);
      showToast(t("pngFontNotice"), "success", 3500);
    } catch {
      showToast(t("exportFailed"), "danger", 3000);
    }
  }

  function onClearAll() {
    setMarkdown("");
    changeRemoteImagePermission(false);
    showToast(tc("cleared"), "danger", 2000);
  }

  // ---- Drag and drop ----

  function onDragOver(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    ev.dataTransfer.dropEffect = "copy";
  }

  function onDragEnter(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    dragCounterRef.current++;
    if (ev.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  }

  function onDragLeave(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  }

  async function onDrop(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);

    const file = ev.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  // ---- Scroll sync (Split modes only) ----

  function syncScroll(src: HTMLElement, dst: HTMLElement) {
    if (scrollLockRef.current) return;
    scrollLockRef.current = true;
    const denom = src.scrollHeight - src.clientHeight;
    const ratio = denom > 0 ? src.scrollTop / denom : 0;
    dst.scrollTop = ratio * (dst.scrollHeight - dst.clientHeight);
    requestAnimationFrame(() => {
      scrollLockRef.current = false;
    });
  }

  function onEditorScroll(ev: UIEvent<HTMLTextAreaElement>) {
    if (editorMode !== "split") return;
    if (!previewRef.current) return;
    syncScroll(ev.currentTarget, previewRef.current);
  }

  function onPreviewScroll(ev: UIEvent<HTMLDivElement>) {
    if (editorMode !== "split") return;
    if (!editorRef.current) return;
    syncScroll(ev.currentTarget, editorRef.current);
  }

  const editorPane = (
    <PaneFrame
      label={t("edit")}
      htmlFor="markdownEditorTextarea"
      variant="input"
      className="min-h-[50vh]"
    >
      <div className="p-2 flex-1 flex flex-col">
        <EditorView
          id="markdownEditorTextarea"
          value={markdown}
          onChange={changeText}
          placeholder={t("placeholder")}
          scrollRef={editorRef}
          onScroll={onEditorScroll}
        />
      </div>
    </PaneFrame>
  );

  const previewPane = (
    <PaneFrame
      label={t("preview")}
      variant="output"
      className="min-h-[50vh]"
    >
      <PreviewView
        ref={previewRef}
        html={renderedHtml}
        emptyMessage={pendingLargeRender ? t("renderTooLarge") : t("emptyPreview")}
        onScroll={onPreviewScroll}
      />
    </PaneFrame>
  );

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- drag-and-drop zone
    <div
      className="relative"
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-50 grid place-content-center justify-items-center gap-2 border-2 border-dashed border-signal-accent bg-bg-plate/95 text-signal-accent">
          <Upload size={32} aria-hidden="true" />
          <p className="text-[0.875rem] font-semibold">{tc("dropActive")}</p>
          <p className="text-[0.8125rem] text-fg-muted">{t("dropZone")}</p>
        </div>
      )}

      <WorkbenchFrame>
        <ControlDeck>
          <div className="flex flex-wrap items-center gap-2">
            <SwitchTrack
              role="group"
              ariaLabel="View mode"
              value={editorMode}
              onChange={setEditorMode}
              options={[
                { value: "edit", label: t("edit") },
                { value: "preview", label: t("preview") },
                {
                  value: "split",
                  disabled: isMobile,
                  title: isMobile ? undefined : t("split"),
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <Columns2 size={13} aria-hidden="true" />
                      {t("split")}
                    </span>
                  ),
                },
              ]}
            />

            <span
              className="hidden h-4 w-px bg-border-grid sm:inline-block"
              aria-hidden="true"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept=".md,.markdown,.txt"
              className="hidden"
              onChange={onPickFile}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} aria-hidden="true" />
              {tc("loadFile")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onDownload}
              disabled={!markdown}
            >
              <Download size={14} aria-hidden="true" />
              {t("downloadFile")}
            </Button>
            <CopyButton
              getContent={() => exportHtml}
              alwaysShow
              label={t("copyHtml")}
            />
            <Button
              variant="primary"
              size="sm"
              onClick={onExportPng}
              disabled={!exportHtml}
            >
              <FileImage size={14} aria-hidden="true" />
              {t("exportPng")}
            </Button>
          </div>

          <Button
            variant="danger"
            size="sm"
            onClick={onClearAll}
            disabled={!markdown}
          >
            <Trash2 size={14} aria-hidden="true" />
            {tc("clear")}
          </Button>
        </ControlDeck>

        {editorMode !== "edit" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-grid bg-bg-plate px-3 py-2">
            <StyledCheckbox
              label={t("allowRemoteImages")}
              checked={allowRemoteImages}
              onChange={(event) =>
                changeRemoteImagePermission(event.target.checked)
              }
            />
            <p className="text-[0.8125rem] text-fg-muted">
              {t("remoteImagesNotice")}
            </p>
          </div>
        )}

        {pendingLargeRender && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-grid bg-bg-plate px-3 py-2 text-[0.875rem] text-fg-secondary">
            <span>{t("renderTooLarge")}</span>
            <Button variant="primary" size="sm" onClick={manualRender}>
              {t("renderNow")}
            </Button>
          </div>
        )}

        {editorMode === "split" ? (
          <div className="grid grid-cols-1 gap-px bg-border-grid md:grid-cols-2">
            {editorPane}
            {previewPane}
          </div>
        ) : editorMode === "edit" ? (
          editorPane
        ) : (
          previewPane
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border-grid bg-bg-rail px-3 py-1.5 font-mono text-[0.8125rem] text-fg-muted">
          <span>{t("wordsCount", { count: wordCount })}</span>
          <span aria-hidden="true">·</span>
          <span>{t("charsCount", { count: charCount })}</span>
          <span aria-hidden="true">·</span>
          <span>{t("readTime", { min: readMin })}</span>
        </div>
      </WorkbenchFrame>
    </div>
  );
}

export default function MarkdownPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <MarkdownPageBody />
        <RelatedTools currentTool="markdown" />
        <DescriptionSection namespace="markdown" />
      </div>
    </Layout>
  );
}
