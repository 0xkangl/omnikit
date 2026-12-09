import { useState, useEffect, useRef, type DragEvent } from "react";
import { stringify, parseAllDocuments } from "yaml";
import {
  Columns2,
  ArrowUpDown,
  Download,
  FolderOpen,
  Upload,
  X,
} from "lucide-react";
import { useTranslations } from "use-intl";
import { renderLinkedText } from "../../utils/linked-text";

import Layout from "../../components/layout";
import { Accordion } from "../../components/ui/accordion";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import { StyledCheckbox } from "../../components/ui/input";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import { showToast } from "../../libs/toast";
import { useIsMobile } from "../../hooks/use-is-mobile";
import RelatedTools from "../../components/related-tools";

const parseJson5 = async (input: string) => {
  const { default: JSON5 } = await import("json5");
  return JSON5.parse(input);
};

// --- Types ---

type IndentSize = 2 | 4 | 8;

type ParseError = {
  message: string;
  line?: number;
  column?: number;
};

const INDENT_OPTIONS: { value: IndentSize; label: string }[] = [
  { value: 2, label: "2" },
  { value: 4, label: "4" },
  { value: 8, label: "8" },
];

// --- Core Logic ---

async function tryParseJson(
  input: string,
  json5Mode: boolean,
): Promise<unknown> {
  if (json5Mode) return parseJson5(input);
  try {
    return JSON.parse(input);
  } catch {
    return parseJson5(input);
  }
}

function parseYaml(input: string) {
  const docs = parseAllDocuments(input);
  for (const doc of docs) {
    if (doc.errors.length) throw doc.errors[0];
  }
  return docs;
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

function extractError(e: unknown): ParseError {
  if (e && typeof e === "object" && "message" in e) {
    const err = e as {
      message: string;
      linePos?: [{ line: number; col: number }];
    };
    if (err.linePos?.[0]) {
      return {
        message: err.message,
        line: err.linePos[0].line,
        column: err.linePos[0].col,
      };
    }
    return { message: err.message };
  }
  return { message: String(e) };
}

// --- Drop Zone Hook ---

function useDropZone(onFile: (file: File) => void) {
  const [isDragging, setIsDragging] = useState(false);
  const counterRef = useRef(0);

  function onDragOver(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    ev.dataTransfer.dropEffect = "copy";
  }

  function onDragEnter(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    counterRef.current++;
    if (ev.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  }

  function onDragLeave(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    counterRef.current--;
    if (counterRef.current === 0) {
      setIsDragging(false);
    }
  }

  function onDrop(ev: DragEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    counterRef.current = 0;
    setIsDragging(false);
    const file = ev.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return { isDragging, onDragOver, onDragEnter, onDragLeave, onDrop };
}

// --- Conversion Component ---

function Conversion() {
  const t = useTranslations("yaml");
  const tc = useTranslations("common");

  const [jsonContent, setJsonContent] = useState("");
  const [yamlContent, setYamlContent] = useState("");
  const [indentSize, setIndentSize] = useState<IndentSize>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [json5Mode, setJson5Mode] = useState(false);
  const [jsonError, setJsonError] = useState<ParseError | null>(null);
  const [yamlError, setYamlError] = useState<ParseError | null>(null);
  const [layoutMode, setLayoutMode] = useState<"horizontal" | "vertical">(
    "horizontal",
  );

  const jsonFileRef = useRef<HTMLInputElement>(null);
  const yamlFileRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const effectiveLayout = isMobile ? "vertical" : layoutMode;

  const isDisabledJsonToYaml = !jsonContent.trim();
  const isDisabledYamlToJson = !yamlContent.trim();
  const isDisabledClear = !jsonContent.trim() && !yamlContent.trim();

  const jsonDrop = useDropZone(async (file) => {
    const text = await file.text();
    setJsonContent(text);
    setJsonError(null);
    showToast(tc("fileLoaded"), "success", 2000);
  });

  const yamlDrop = useDropZone(async (file) => {
    const text = await file.text();
    setYamlContent(text);
    setYamlError(null);
    showToast(tc("fileLoaded"), "success", 2000);
  });

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!jsonContent.trim()) {
        setJsonError(null);
        return;
      }
      try {
        await tryParseJson(jsonContent, json5Mode);
        setJsonError(null);
      } catch (e) {
        setJsonError(extractError(e));
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [jsonContent, json5Mode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!yamlContent.trim()) {
        setYamlError(null);
        return;
      }
      try {
        parseYaml(yamlContent);
        setYamlError(null);
      } catch (e) {
        setYamlError(extractError(e));
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [yamlContent]);

  async function doJsonToYaml() {
    const input = jsonContent.trim();
    if (!input) return;
    try {
      const parsed = await tryParseJson(input, json5Mode);
      const target = sortKeys ? deepSortKeys(parsed) : parsed;
      const out = stringify(target, {
        indentSeq: true,
        lineWidth: 120,
        indent: indentSize,
      });
      setYamlContent(out);
      setYamlError(null);
      showToast(t("convertedToYaml"), "success", 2000);
    } catch (e) {
      if (
        e instanceof SyntaxError ||
        (e && typeof e === "object" && "message" in e)
      ) {
        setJsonError(extractError(e));
        showToast(tc("invalidInput"), "danger", 3000);
      }
    }
  }

  function doYamlToJson() {
    const input = yamlContent;
    if (!input.trim()) return;
    try {
      const docs = parseYaml(input);
      let results = docs.map((d) => d.toJSON());
      if (sortKeys) results = deepSortKeys(results) as typeof results;
      const data = results.length === 1 ? results[0] : results;
      const out = JSON.stringify(data, null, indentSize);
      setJsonContent(out);
      setJsonError(null);
      showToast(t("convertedToJson"), "success", 2000);
    } catch (e) {
      if (e && typeof e === "object" && "message" in e) {
        setYamlError(extractError(e));
        showToast(tc("invalidInput"), "danger", 3000);
      }
    }
  }

  function doClearAll() {
    setJsonContent("");
    setYamlContent("");
    setJsonError(null);
    setYamlError(null);
    showToast(tc("allCleared"), "danger", 2000);
  }

  async function handleJsonFileLoad(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonContent(text);
    setJsonError(null);
    showToast(tc("fileLoaded"), "success", 2000);
    e.target.value = "";
  }

  async function handleYamlFileLoad(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setYamlContent(text);
    setYamlError(null);
    showToast(tc("fileLoaded"), "success", 2000);
    e.target.value = "";
  }

  function downloadFile(content: string, filename: string) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const textareaHeightClass =
    effectiveLayout === "horizontal"
      ? "min-h-[24rem] lg:min-h-[30rem]"
      : "min-h-[16rem]";

  return (
    <section id="conversion">
      <WorkbenchFrame>
        <ControlDeck>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={isDisabledJsonToYaml}
              onClick={doJsonToYaml}
            >
              {t("jsonToYaml")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={isDisabledYamlToJson}
              onClick={doYamlToJson}
            >
              {t("yamlToJson")}
            </Button>

            <span
              className="hidden h-4 w-px bg-border-grid sm:inline-block"
              aria-hidden="true"
            />

            <div className="inline-flex items-center gap-1.5">
              <span className="text-[0.8125rem] font-medium text-fg-secondary">
                {tc("indent")}
              </span>
              <SwitchTrack
                ariaLabel={tc("indent")}
                options={INDENT_OPTIONS}
                value={indentSize}
                onChange={setIndentSize}
              />
            </div>

            <StyledCheckbox
              label={t("sortKeys")}
              checked={sortKeys}
              onChange={() => setSortKeys(!sortKeys)}
            />
            <StyledCheckbox
              label={t("json5")}
              checked={json5Mode}
              onChange={(e) => setJson5Mode(e.target.checked)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isMobile && (
              <SwitchTrack
                ariaLabel="Layout"
                value={layoutMode}
                onChange={setLayoutMode}
                options={[
                  {
                    value: "horizontal",
                    label: (
                      <span className="inline-flex items-center gap-1">
                        <Columns2 size={13} aria-hidden="true" />
                        {t("layoutHorizontal")}
                      </span>
                    ),
                  },
                  {
                    value: "vertical",
                    label: (
                      <span className="inline-flex items-center gap-1">
                        <ArrowUpDown size={13} aria-hidden="true" />
                        {t("layoutVertical")}
                      </span>
                    ),
                  },
                ]}
              />
            )}
            <Button
              variant="danger"
              size="sm"
              disabled={isDisabledClear}
              onClick={doClearAll}
            >
              <X size={14} aria-hidden="true" />
              {tc("clearAll")}
            </Button>
          </div>
        </ControlDeck>

        <div
          className={
            effectiveLayout === "horizontal"
              ? "grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2"
              : "grid grid-cols-1 gap-px bg-border-grid"
          }
        >
          {/* JSON Pane */}
          <div
            className="relative flex min-w-0 flex-col"
            onDragOver={jsonDrop.onDragOver}
            onDragEnter={jsonDrop.onDragEnter}
            onDragLeave={jsonDrop.onDragLeave}
            onDrop={jsonDrop.onDrop}
          >
            {jsonDrop.isDragging && (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-content-center justify-items-center gap-2 border-2 border-dashed border-signal-accent bg-bg-plate/95 text-signal-accent">
                <Upload size={28} aria-hidden="true" />
                <p className="text-[0.875rem] font-semibold">
                  {tc("dropActive")}
                </p>
                <p className="text-[0.8125rem] text-fg-muted">
                  {t("dropZone")}
                </p>
              </div>
            )}
            <PaneFrame
              label="JSON"
              htmlFor="jsonContentTextarea"
              variant="input"
              className="flex-1"
              actions={
                <>
                  <input
                    ref={jsonFileRef}
                    type="file"
                    accept=".json,.json5,.txt"
                    className="hidden"
                    onChange={handleJsonFileLoad}
                  />
                  <MicroButton onClick={() => jsonFileRef.current?.click()}>
                    <FolderOpen size={14} aria-hidden="true" />
                    {tc("loadFile")}
                  </MicroButton>
                  <MicroButton
                    disabled={!jsonContent.trim()}
                    onClick={() => downloadFile(jsonContent, "data.json")}
                  >
                    <Download size={14} aria-hidden="true" />
                    {tc("download")}
                  </MicroButton>
                  <CopyButton getContent={() => jsonContent} alwaysShow />
                  <MicroButton
                    danger
                    disabled={!jsonContent}
                    onClick={() => {
                      setJsonContent("");
                      setJsonError(null);
                      showToast(tc("cleared"), "danger", 2000);
                    }}
                  >
                    {tc("clear")}
                  </MicroButton>
                </>
              }
              footer={
                jsonError ? (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="break-words font-mono text-[0.8125rem] text-danger"
                  >
                    {jsonError.message}
                    {jsonError.line != null &&
                      ` (line ${jsonError.line}${jsonError.column != null ? `, col ${jsonError.column}` : ""})`}
                  </div>
                ) : undefined
              }
            >
              <textarea
                id="jsonContentTextarea"
                placeholder={t("jsonPlaceholder")}
                value={jsonContent}
                onChange={(e) => setJsonContent(e.target.value)}
                spellCheck={false}
                className={`${textareaHeightClass} w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin`}
              />
            </PaneFrame>
          </div>

          {/* YAML Pane */}
          <div
            className="relative flex min-w-0 flex-col"
            onDragOver={yamlDrop.onDragOver}
            onDragEnter={yamlDrop.onDragEnter}
            onDragLeave={yamlDrop.onDragLeave}
            onDrop={yamlDrop.onDrop}
          >
            {yamlDrop.isDragging && (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-content-center justify-items-center gap-2 border-2 border-dashed border-signal-accent bg-bg-plate/95 text-signal-accent">
                <Upload size={28} aria-hidden="true" />
                <p className="text-[0.875rem] font-semibold">
                  {tc("dropActive")}
                </p>
                <p className="text-[0.8125rem] text-fg-muted">
                  {t("dropZone")}
                </p>
              </div>
            )}
            <PaneFrame
              label="YAML"
              htmlFor="yamlContentTextarea"
              variant="input"
              className="flex-1"
              actions={
                <>
                  <input
                    ref={yamlFileRef}
                    type="file"
                    accept=".yaml,.yml,.txt"
                    className="hidden"
                    onChange={handleYamlFileLoad}
                  />
                  <MicroButton onClick={() => yamlFileRef.current?.click()}>
                    <FolderOpen size={14} aria-hidden="true" />
                    {tc("loadFile")}
                  </MicroButton>
                  <MicroButton
                    disabled={!yamlContent.trim()}
                    onClick={() => downloadFile(yamlContent, "data.yaml")}
                  >
                    <Download size={14} aria-hidden="true" />
                    {tc("download")}
                  </MicroButton>
                  <CopyButton getContent={() => yamlContent} alwaysShow />
                  <MicroButton
                    danger
                    disabled={!yamlContent}
                    onClick={() => {
                      setYamlContent("");
                      setYamlError(null);
                      showToast(tc("cleared"), "danger", 2000);
                    }}
                  >
                    {tc("clear")}
                  </MicroButton>
                </>
              }
              footer={
                yamlError ? (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="break-words font-mono text-[0.8125rem] text-danger"
                  >
                    {yamlError.message}
                    {yamlError.line != null &&
                      ` (line ${yamlError.line}${yamlError.column != null ? `, col ${yamlError.column}` : ""})`}
                  </div>
                ) : undefined
              }
            >
              <textarea
                id="yamlContentTextarea"
                placeholder={t("yamlPlaceholder")}
                value={yamlContent}
                onChange={(e) => setYamlContent(e.target.value)}
                spellCheck={false}
                className={`${textareaHeightClass} w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin`}
              />
            </PaneFrame>
          </div>
        </div>
      </WorkbenchFrame>
    </section>
  );
}

// --- Description Component ---

function Description() {
  const t = useTranslations("yaml");
  const tc = useTranslations("common");

  const faqItems = [1, 2, 3].map((i) => ({
    title: t(`descriptions.faq${i}Q`),
    content: <p>{t(`descriptions.faq${i}A`)}</p>,
  }));

  return (
    <section
      id="description"
      className="deferred-section mt-8 border-t border-border-grid pt-6"
    >
      <div className="max-w-[65ch] space-y-6">
        <p className="border-l-2 border-signal-accent pl-3.5 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {t("descriptions.aeoDefinition")}
        </p>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {t("descriptions.whatIsTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{renderLinkedText(t("descriptions.whatIsP1"))}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {t("descriptions.yamlVsJsonTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.yamlVsJsonP1")}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {t("descriptions.yaml12Title")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.yaml12P1")}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {tc("descriptions.useCasesTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{renderLinkedText(t("descriptions.useCasesP1"))}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {tc("descriptions.limitationsTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.limitationsP1")}</p>
          </div>
        </div>

        <div className="pt-2">
          <h2 className="mb-3 text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {tc("descriptions.faqTitle")}
          </h2>
          <Accordion items={faqItems} />
        </div>
      </div>
    </section>
  );
}

export default function YamlPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="yaml" />
        <Description />
      </div>
    </Layout>
  );
}
