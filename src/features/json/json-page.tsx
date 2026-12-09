import {
  useState,
  useEffect,
  useRef,
  type DragEvent,
  type KeyboardEvent,
} from "react";

const parseJson5 = async (input: string) => {
  const { default: JSON5 } = await import("json5");
  return JSON5.parse(input);
};

import JsonView from "../../components/json-view";
import {
  ArrowLeft,
  Download,
  FolderOpen,
  ListTree,
  Minimize2,
  Upload,
  X,
} from "lucide-react";
import { useTranslations } from "use-intl";
import DescriptionSection from "../../components/description-section";
import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import { StyledCheckbox } from "../../components/ui/input";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  WorkbenchFrame,
} from "../../components/workbench";
import { omniKitJsonTheme } from "../../libs/json-view-theme";
import { showToast } from "../../libs/toast";

type IndentSize = 2 | 4 | 8;

type JsonError = {
  message: string;
  line?: number;
  column?: number;
};

type ParseResult = {
  value: unknown;
  usedRelaxed: boolean;
};

const INDENT_SIZES: IndentSize[] = [2, 4, 8];

async function tryParse(
  input: string,
  json5Mode: boolean,
): Promise<ParseResult> {
  if (json5Mode) {
    return { value: await parseJson5(input), usedRelaxed: true };
  }
  try {
    return { value: JSON.parse(input), usedRelaxed: false };
  } catch {
    return { value: await parseJson5(input), usedRelaxed: true };
  }
}

function deepSortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepSortKeys);
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = Object.create(null);
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = deepSortKeys((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

function extractError(e: SyntaxError): JsonError {
  // json5 attaches lineNumber/columnNumber directly on the SyntaxError object.
  // V8's JSON.parse encodes "(line L column C)" inside the message string.
  const e2 = e as SyntaxError & { lineNumber?: number; columnNumber?: number };
  if (typeof e2.lineNumber === "number") {
    return { message: e.message, line: e2.lineNumber, column: e2.columnNumber };
  }
  const lc = e.message.match(/line (\d+) column (\d+)/i);
  if (lc) {
    return { message: e.message, line: Number(lc[1]), column: Number(lc[2]) };
  }
  return { message: e.message };
}

function Conversion() {
  const t = useTranslations("json");
  const tc = useTranslations("common");

  const [rawContent, setRawContent] = useState("");
  const [outputContent, setOutputContent] = useState("");
  const [outputValue, setOutputValue] = useState<unknown>(undefined);
  const [indentSize, setIndentSize] = useState<IndentSize>(2);
  const [useTab, setUseTab] = useState(false);
  const [sortKeys, setSortKeys] = useState(false);
  const [json5Mode, setJson5Mode] = useState(false);
  const [error, setError] = useState<JsonError | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [outputMode, setOutputMode] = useState<
    "none" | "formatted" | "compressed"
  >("none");

  const dragCounterRef = useRef(0);
  const filePicker = useRef<HTMLInputElement>(null);

  // Deferred validation — 500ms debounce with cleanup
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!rawContent.trim()) {
        setError(null);
        return;
      }
      try {
        await tryParse(rawContent, json5Mode);
        if (!cancelled) setError(null);
      } catch (e) {
        if (!cancelled && e instanceof SyntaxError) {
          setError(extractError(e));
        }
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rawContent, json5Mode]);

  useEffect(() => {
    if (outputMode === "formatted") {
      doFormat();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indentSize, useTab, sortKeys]);

  async function doFormat() {
    const input = rawContent.trim();
    if (!input) return;
    try {
      const { value, usedRelaxed } = await tryParse(input, json5Mode);
      const indent = useTab ? "\t" : indentSize;
      const target = sortKeys ? deepSortKeys(value) : value;
      setOutputContent(JSON.stringify(target, undefined, indent));
      setOutputValue(target);
      setOutputMode("formatted");
      setError(null);
      if (usedRelaxed && !json5Mode) {
        showToast(t("relaxedParse"), "info", 3000);
      } else {
        showToast(t("formatted"), "success", 2000);
      }
    } catch (e) {
      if (e instanceof SyntaxError) {
        setError(extractError(e));
        showToast(t("invalid"), "danger", 3000);
      }
    }
  }

  async function doCompress() {
    const input = rawContent.trim();
    if (!input) return;
    try {
      const { value, usedRelaxed } = await tryParse(input, json5Mode);
      const target = sortKeys ? deepSortKeys(value) : value;
      const out = JSON.stringify(target);
      setOutputContent(out);
      setOutputValue(target);
      setOutputMode("compressed");
      setError(null);
      if (usedRelaxed && !json5Mode) {
        showToast(t("relaxedParse"), "info", 3000);
      } else {
        showToast(t("compressed"), "success", 2000);
      }
    } catch (e) {
      if (e instanceof SyntaxError) {
        setError(extractError(e));
        showToast(t("invalid"), "danger", 3000);
      }
    }
  }

  async function handleFile(file: File) {
    try {
      const text = await file.text();
      setRawContent(text);
      setError(null);
      showToast(tc("fileLoaded"), "success", 2000);
    } catch {
      showToast(t("fileError"), "danger", 3000);
    }
  }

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

  function doClearAll() {
    setRawContent("");
    setOutputContent("");
    setOutputValue(undefined);
    setOutputMode("none");
    setError(null);
    showToast(tc("allCleared"), "danger", 2000);
  }

  function doBackfill() {
    setRawContent(outputContent);
    showToast(t("filled"), "success", 2000);
  }

  function doDownloadOutput() {
    if (!outputContent.trim()) return;
    const blob = new Blob([outputContent], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "formatted.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleJson5Toggle(checked: boolean) {
    setJson5Mode(checked);
    setOutputContent("");
    setOutputValue(undefined);
    setOutputMode("none");
  }

  function handleInputKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void doFormat();
    } else if (e.key === "Escape" && rawContent) {
      e.preventDefault();
      setRawContent("");
      setError(null);
      showToast(tc("cleared"), "info", 2000);
    }
  }

  const isDisabledAction = !rawContent.trim();
  const isDisabledClear = !rawContent.trim() && !outputContent.trim();
  const isOutputEmpty = !outputContent.trim();

  return (
    <div id="conversion">
      <WorkbenchFrame>
        <ControlDeck>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={isDisabledAction}
              onClick={doFormat}
            >
              <ListTree size={14} aria-hidden="true" />
              {t("format")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={isDisabledAction}
              onClick={doCompress}
            >
              <Minimize2 size={14} aria-hidden="true" />
              {t("compress")}
            </Button>

            <span
              className="hidden h-4 w-px bg-border-grid sm:inline-block"
              aria-hidden="true"
            />

            <label className="inline-flex items-center gap-1.5 text-[0.8125rem] text-fg-secondary">
              <span>{tc("indent")}</span>
              <select
                value={useTab ? "tab" : indentSize}
                onChange={(event) => {
                  const value = event.target.value;
                  setUseTab(value === "tab");
                  if (value !== "tab")
                    setIndentSize(Number(value) as IndentSize);
                }}
                className="min-h-[1.875rem] rounded-[3px] border border-border-control bg-bg-plate px-2 py-1 text-[0.8125rem] text-fg-primary bevel-cap focus:border-signal-accent focus:outline-none"
              >
                {INDENT_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {t("spaces", { size })}
                  </option>
                ))}
                <option value="tab">{t("useTab")}</option>
              </select>
            </label>

            <StyledCheckbox
              label={t("sortKeys")}
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
            />
            <StyledCheckbox
              label={t("json5")}
              checked={json5Mode}
              onChange={(e) => handleJson5Toggle(e.target.checked)}
            />
          </div>

          <Button
            variant="danger"
            size="sm"
            disabled={isDisabledClear}
            onClick={doClearAll}
          >
            <X size={14} aria-hidden="true" />
            {tc("clearAll")}
          </Button>
        </ControlDeck>

        <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
          <div
            className="relative flex min-w-0 flex-col"
            onDragOver={onDragOver}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-content-center justify-items-center gap-2 border-2 border-dashed border-signal-accent bg-bg-plate/95 text-signal-accent">
                <Upload aria-hidden="true" size={28} />
                <span className="text-[0.875rem] font-medium">
                  {t("dropZone")}
                </span>
              </div>
            )}
            <PaneFrame
              label={t("input")}
              labelId="json-input-heading"
              htmlFor="rawContentTextarea"
              variant="input"
              className="flex-1"
              actions={
                <>
                  <input
                    type="file"
                    ref={filePicker}
                    accept=".json,.json5,.txt,application/json,text/plain"
                    hidden
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void handleFile(file);
                    }}
                  />
                  <MicroButton onClick={() => filePicker.current?.click()}>
                    <FolderOpen size={14} aria-hidden="true" />
                    {t("openFile")}
                  </MicroButton>
                  <CopyButton
                    getContent={() => rawContent}
                    label={t("copyInput")}
                    toast={false}
                    alwaysShow
                  />
                  <MicroButton
                    danger
                    disabled={!rawContent}
                    onClick={() => {
                      setRawContent("");
                      setError(null);
                      showToast(tc("cleared"), "info", 2000);
                    }}
                  >
                    {t("clearInput")}
                  </MicroButton>
                </>
              }
              footer={
                error ? (
                  <div
                    id="json-error"
                    role="alert"
                    className="break-words font-mono text-[0.8125rem] text-danger"
                  >
                    {error.message}
                    {error.line != null &&
                      ` (line ${error.line}${error.column != null ? `, col ${error.column}` : ""})`}
                  </div>
                ) : undefined
              }
            >
              <textarea
                id="rawContentTextarea"
                placeholder={t("inputPlaceholder")}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                value={rawContent}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "json-error" : undefined}
                onChange={(e) => setRawContent(e.target.value)}
                onKeyDown={handleInputKeyDown}
                className="min-h-[24rem] lg:min-h-[30rem] w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin"
              />
            </PaneFrame>
          </div>

          <PaneFrame
            label={t("output")}
            labelId="json-output-heading"
            variant="output"
            actions={
              <>
                <MicroButton disabled={isOutputEmpty} onClick={doBackfill}>
                  <ArrowLeft size={14} aria-hidden="true" />
                  {t("backfill")}
                </MicroButton>
                <MicroButton
                  disabled={isOutputEmpty}
                  onClick={doDownloadOutput}
                >
                  <Download size={14} aria-hidden="true" />
                  {tc("download")}
                </MicroButton>
                <CopyButton
                  getContent={() => outputContent}
                  label={t("copyOutput")}
                  toast={false}
                  alwaysShow
                />
                <MicroButton
                  danger
                  disabled={isOutputEmpty}
                  onClick={() => {
                    setOutputContent("");
                    setOutputValue(undefined);
                    setOutputMode("none");
                    showToast(tc("cleared"), "info", 2000);
                  }}
                >
                  {t("clearOutput")}
                </MicroButton>
              </>
            }
          >
            {outputMode === "compressed" ? (
              <textarea
                id="outputContentTextarea"
                aria-label={t("output")}
                value={outputContent}
                readOnly
                spellCheck={false}
                className="min-h-[24rem] lg:min-h-[30rem] w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary focus:outline-none scrollbar-thin"
              />
            ) : (
              <div className="min-h-[24rem] lg:min-h-[30rem] max-h-[36rem] flex-1 overflow-auto px-3.5 py-3 font-mono text-[0.875rem] leading-6 scrollbar-thin">
                {isOutputEmpty ? (
                  <p className="font-sans text-[0.875rem] text-fg-muted">
                    {t("emptyOutput")}
                  </p>
                ) : outputValue !== null && typeof outputValue === "object" ? (
                  <JsonView
                    value={outputValue}
                    style={omniKitJsonTheme}
                    displayDataTypes={false}
                    displayObjectSize
                    enableClipboard={false}
                    components={{
                      value: ({ children, className, style }) => (
                        <span className={className} style={style}>
                          {children}
                        </span>
                      ),
                    }}
                    indentWidth={(useTab ? 4 : indentSize) * 4}
                  />
                ) : (
                  <pre className="whitespace-pre-wrap break-all text-fg-primary">
                    {outputContent}
                  </pre>
                )}
              </div>
            )}
          </PaneFrame>
        </div>
      </WorkbenchFrame>
    </div>
  );
}

function JsonExtraSections() {
  const t = useTranslations("json");
  const tc = useTranslations("common");

  return (
    <>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.json5Title")}
        </h2>
        <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          <p>{t("descriptions.json5P1")}</p>
          <p>{t("descriptions.json5P2")}</p>
        </div>
      </div>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {tc("descriptions.limitationsTitle")}
        </h2>
        <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          <p>{t("descriptions.limitationsP1")}</p>
          <p>{t("descriptions.limitationsP2")}</p>
          <p>{t("descriptions.limitationsP3")}</p>
        </div>
      </div>
    </>
  );
}

function Description() {
  return (
    <DescriptionSection
      namespace="json"
      showFaq={false}
      extraSections={<JsonExtraSections />}
    />
  );
}

export default function JsonPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="json" />
        <Description />
      </div>
    </Layout>
  );
}
