import { useState, useEffect, useRef, type DragEvent } from "react";

const parseJson5 = async (input: string) => {
  const { default: JSON5 } = await import("json5");
  return JSON5.parse(input);
};

import JsonView from "../../components/json-view";
import { ListTree, FolderOpen, Upload } from "lucide-react";
import { useTranslations } from "use-intl";
import DescriptionSection from "../../components/description-section";

import Layout from "../../components/layout";
import { CopyButton } from "../../components/ui/copy-btn";
import { showToast } from "../../libs/toast";
import { omniKitJsonTheme } from "../../libs/json-view-theme";
import RelatedTools from "../../components/related-tools";
import "./json-workspace.css";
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

  function handleJson5Toggle(checked: boolean) {
    setJson5Mode(checked);
    setOutputContent("");
    setOutputValue(undefined);
    setOutputMode("none");
  }

  const isDisabledAction = !rawContent.trim();
  const isDisabledClear = !rawContent.trim() && !outputContent.trim();
  const isOutputEmpty = !outputContent.trim();

  return (
    <div id="conversion" className="json-workspace">
      <section
        className="json-pane relative"
        aria-labelledby="json-input-heading"
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {isDragging && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-content-center justify-items-center gap-2 rounded border-2 border-dashed border-accent-cyan bg-bg-surface/95 text-accent-cyan">
            <Upload aria-hidden="true" size={32} />
            <span>{t("dropZone")}</span>
          </div>
        )}
        <header className="json-pane-heading">
          <h2 id="json-input-heading">
            <label htmlFor="rawContentTextarea">{t("input")}</label>
          </h2>
          <div className="json-inline-actions">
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
            <button
              type="button"
              className="json-text-button"
              onClick={() => filePicker.current?.click()}
            >
              <FolderOpen size={15} aria-hidden="true" />
              {t("openFile")}
            </button>
            <CopyButton
              getContent={() => rawContent}
              label={t("copyInput")}
              toast={false}
              className="json-copy"
              alwaysShow
            />
          </div>
        </header>
        <textarea
          id="rawContentTextarea"
          className="json-editor"
          placeholder={t("inputPlaceholder")}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          value={rawContent}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "json-error" : undefined}
          onChange={(e) => setRawContent(e.target.value)}
        />
        {error && (
          <div
            id="json-error"
            role="alert"
            className="mt-2 break-words text-sm text-danger"
          >
            {error.message}
            {error.line != null &&
              ` (line ${error.line}${error.column != null ? `, col ${error.column}` : ""})`}
          </div>
        )}
        <div className="json-options">
          <label>
            <span>{tc("indent")}</span>
            <select
              value={useTab ? "tab" : indentSize}
              onChange={(event) => {
                const value = event.target.value;
                setUseTab(value === "tab");
                if (value !== "tab") setIndentSize(Number(value) as IndentSize);
              }}
            >
              {INDENT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {t("spaces", { size })}
                </option>
              ))}
              <option value="tab">{t("useTab")}</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
            />
            {t("sortKeys")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={json5Mode}
              onChange={(e) => handleJson5Toggle(e.target.checked)}
            />
            {t("json5")}
          </label>
        </div>
        <div className="json-inline-actions json-command-row">
          <button
            className="json-command json-primary"
            type="button"
            disabled={isDisabledAction}
            onClick={doFormat}
          >
            {t("format")}
            <ListTree size={14} aria-hidden="true" />
          </button>
          <button
            className="json-command"
            type="button"
            disabled={isDisabledAction}
            onClick={doCompress}
          >
            {t("compress")}
          </button>
          <button
            className="json-text-button ms-auto"
            type="button"
            disabled={!rawContent}
            onClick={() => {
              setRawContent("");
              setError(null);
              showToast(tc("cleared"), "info", 2000);
            }}
          >
            {t("clearInput")}
          </button>
        </div>
      </section>
      <section className="json-pane" aria-labelledby="json-output-heading">
        <header className="json-pane-heading">
          <h2 id="json-output-heading">{t("output")}</h2>
          <CopyButton
            getContent={() => outputContent}
            label={t("copyOutput")}
            toast={false}
            className="json-copy"
            alwaysShow
          />
        </header>
        {outputMode === "compressed" ? (
          <textarea
            className="json-editor"
            id="outputContentTextarea"
            aria-label={t("output")}
            value={outputContent}
            readOnly
            spellCheck={false}
          />
        ) : (
          <div className="json-editor json-result">
            {isOutputEmpty ? (
              <p className="text-fg-muted">{t("emptyOutput")}</p>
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
              <pre className="whitespace-pre-wrap break-all">
                {outputContent}
              </pre>
            )}
          </div>
        )}
        <div className="json-inline-actions json-secondary-row">
          <button
            className="json-text-button"
            type="button"
            disabled={isOutputEmpty}
            onClick={doBackfill}
          >
            {t("backfill")}
          </button>
          <button
            className="json-text-button ms-auto"
            type="button"
            disabled={isOutputEmpty}
            onClick={() => {
              setOutputContent("");
              setOutputValue(undefined);
              setOutputMode("none");
              showToast(tc("cleared"), "info", 2000);
            }}
          >
            {t("clearOutput")}
          </button>
        </div>
      </section>
      <div className="json-workspace-foot">
        <span>{t("localNote")}</span>
        <button
          type="button"
          className="json-text-button"
          disabled={isDisabledClear}
          onClick={doClearAll}
        >
          {tc("clearAll")}
        </button>
      </div>
    </div>
  );
}

function JsonExtraSections() {
  const t = useTranslations("json");
  const tc = useTranslations("common");

  return (
    <>
      <div className="mb-4">
        <h2 className="font-semibold text-fg-primary text-base">
          {t("descriptions.json5Title")}
        </h2>
        <div className="mt-1 space-y-1.5 text-fg-secondary text-sm leading-relaxed">
          <p>{t("descriptions.json5P1")}</p>
          <p>{t("descriptions.json5P2")}</p>
        </div>
      </div>
      <div className="mb-4">
        <h2 className="font-semibold text-fg-primary text-base">
          {tc("descriptions.limitationsTitle")}
        </h2>
        <div className="mt-1 space-y-1.5 text-fg-secondary text-sm leading-relaxed">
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
  const t = useTranslations("json");
  const masthead = (
    <header className="container mx-auto px-4 json-page-heading">
      <h1 className="font-display">{t("workspaceTitle")}</h1>
      <p>{t("workspaceSummary")}</p>
    </header>
  );

  return (
    <Layout masthead={masthead}>
      <div className="container mx-auto px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="json" />
        <details className="json-guide">
          <summary>{t("guide")}</summary>
          <Description />
        </details>
      </div>
    </Layout>
  );
}
