import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpDown,
  ChevronDown,
  Columns2,
  Download,
  FolderOpen,
  Table2,
  Upload,
  X,
} from "lucide-react";
import { useTranslations } from "use-intl";
import { renderLinkedText } from "../../utils/linked-text";

import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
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
import { useIsMobile } from "../../hooks/use-is-mobile";
import { useDropZone } from "../../hooks/useDropZone";
import { convert, formatRecords } from "../../libs/csv/convert";
import { csvParse, type CsvParseResult } from "../../libs/csv/csv-parse";
import { showToast } from "../../libs/toast";

// --- Types ---

type ParseError = {
  message: string;
};

type IndentSize = 2 | 4 | 8;
type Delimiter = "," | "\t" | ";" | "|";

const INDENT_OPTIONS: { value: IndentSize; label: string }[] = [
  { value: 2, label: "2" },
  { value: 4, label: "4" },
  { value: 8, label: "8" },
];

const DELIMITERS: { value: Delimiter; labelKey: string }[] = [
  { value: ",", labelKey: "delimiterComma" },
  { value: "\t", labelKey: "delimiterTab" },
  { value: ";", labelKey: "delimiterSemicolon" },
  { value: "|", labelKey: "delimiterPipe" },
];

// --- CSV Preview Component ---

function CsvPreview({ result }: { result: CsvParseResult }) {
  const t = useTranslations("csv");
  const [isExpanded, setIsExpanded] = useState(true);
  if (result.errors.length) return null;

  const headers = result.headers;
  if (headers.length === 0) return null;

  const totalRows = result.data.length;
  const MAX_ROWS = 100;
  const displayData = result.data.slice(0, MAX_ROWS);
  const isTruncated = totalRows > MAX_ROWS;

  return (
    <WorkbenchFrame className="mt-4">
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center gap-2 bg-bg-rail px-3 py-2 text-left transition-[background-color] duration-100 hover:bg-bg-plate cursor-pointer"
      >
        <Table2 size={14} className="shrink-0 text-fg-secondary" aria-hidden="true" />
        <span className="text-[0.875rem] font-semibold text-fg-primary">
          {t("preview")}
        </span>
        <span className="font-mono text-[0.8125rem] text-fg-muted">
          ({totalRows.toLocaleString()} {t("rows", { count: totalRows })})
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`ms-auto text-fg-muted transition-transform duration-100 ${isExpanded ? "rotate-180" : ""}`}
        />
      </button>

      {isExpanded && (
        <div className="border-t border-border-grid bg-bg-readout">
          <div className="max-h-[50vh] overflow-auto scrollbar-thin">
            <table className="w-full border-collapse text-[0.875rem]">
              <thead>
                <tr className="sticky top-0 z-10 bg-bg-plate">
                  {headers.map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap border-b border-r border-border-grid px-3 py-2 text-left text-[0.8125rem] font-semibold text-fg-primary last:border-r-0"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayData.map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-border-grid last:border-b-0 hover:bg-bg-rail/50 ${i % 2 === 1 ? "bg-bg-plate/60" : ""}`}
                  >
                    {headers.map((header) => (
                      <td
                        key={header}
                        className="max-w-[300px] truncate border-r border-border-grid px-3 py-1.5 font-mono text-[0.8125rem] text-fg-primary last:border-r-0"
                        title={row[header] == null ? "" : String(row[header])}
                      >
                        {row[header] == null ? "" : String(row[header])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border-grid bg-bg-plate px-3 py-1.5 font-mono text-[0.8125rem] text-fg-muted">
            {isTruncated
              ? t("showingRows", { shown: MAX_ROWS, total: totalRows })
              : `${totalRows.toLocaleString()} ${t("rows", { count: totalRows })}`}
          </div>
        </div>
      )}
    </WorkbenchFrame>
  );
}

// --- Conversion Component ---

function Conversion() {
  const t = useTranslations("csv");
  const tc = useTranslations("common");

  const [jsonContent, setJsonContent] = useState("");
  const [csvContent, setCsvContent] = useState("");
  const [jsonError, setJsonError] = useState<ParseError | null>(null);
  const [conversionError, setConversionError] = useState<ParseError | null>(
    null,
  );
  const [layoutMode, setLayoutMode] = useState<"horizontal" | "vertical">(
    "horizontal",
  );
  const [indentSize, setIndentSize] = useState<IndentSize>(2);
  const [delimiter, setDelimiter] = useState<Delimiter>();
  const [nestedJson, setNestedJson] = useState(false);

  const [inferTypes, setInferTypes] = useState(false);
  const [parsedCsv, setParsedCsv] = useState<{
    source: string;
    delimiter?: Delimiter;
    inferTypes: boolean;
    result: CsvParseResult;
  } | null>(null);
  const currentCsv =
    parsedCsv?.source === csvContent &&
    parsedCsv.delimiter === delimiter &&
    parsedCsv.inferTypes === inferTypes
      ? parsedCsv.result
      : null;
  const parseCurrentCsv = useCallback(() => {
    const result = csvParse(csvContent, delimiter, inferTypes);
    setParsedCsv({ source: csvContent, delimiter, inferTypes, result });
    setConversionError(null);
    return result;
  }, [csvContent, delimiter, inferTypes]);
  const csvError = currentCsv?.errors.length
    ? { message: currentCsv.errors.join("; ") }
    : conversionError;

  const jsonFileRef = useRef<HTMLInputElement>(null);
  const csvFileRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const effectiveLayout = isMobile ? "vertical" : layoutMode;

  const isDisabledJsonToCsv = !jsonContent.trim();
  const isDisabledCsvToJson = !csvContent.trim();
  const isDisabledClear = !jsonContent.trim() && !csvContent.trim();

  const jsonDrop = useDropZone(async (file) => {
    const text = await file.text();
    setJsonContent(text);
    setJsonError(null);
    showToast(tc("fileLoaded"), "success", 2000);
  });

  const csvDrop = useDropZone(async (file) => {
    const text = await file.text();
    setCsvContent(text);
    setConversionError(null);
    showToast(tc("fileLoaded"), "success", 2000);
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!jsonContent.trim()) {
        setJsonError(null);
        return;
      }
      try {
        JSON.parse(jsonContent);
        setJsonError(null);
      } catch (e) {
        const msg = e instanceof SyntaxError ? e.message : "Invalid JSON";
        setJsonError({ message: msg });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [jsonContent]);

  useEffect(() => {
    if (!csvContent.trim() || currentCsv) return;
    const timer = setTimeout(parseCurrentCsv, 500);
    return () => clearTimeout(timer);
  }, [csvContent, currentCsv, parseCurrentCsv]);

  function doJsonToCsv() {
    const input = jsonContent.trim();
    if (!input) return;
    const result = convert(input, "json", "csv", { delimiter });
    if (result.error) {
      setJsonError({ message: result.error });
      showToast(tc("invalidInput"), "danger", 3000);
      return;
    }
    setCsvContent(result.output);
    setConversionError(null);
    showToast(t("convertedToCsv"), "success", 2000);
  }

  function doCsvToJson() {
    if (!csvContent.trim()) return;
    const parsed = currentCsv ?? parseCurrentCsv();
    if (parsed.errors.length) {
      showToast(tc("invalidInput"), "danger", 3000);
      return;
    }
    const result = formatRecords(parsed.data, "json", {
      indent: indentSize,
      unflatten: nestedJson,
      inferTypes,
    });
    if (result.error) {
      setConversionError({ message: result.error });
      showToast(tc("invalidInput"), "danger", 3000);
      return;
    }
    setJsonContent(result.output);
    setJsonError(null);
    setConversionError(null);
    showToast(t("convertedToJson"), "success", 2000);
  }

  function doClearAll() {
    setJsonContent("");
    setCsvContent("");
    setJsonError(null);
    setConversionError(null);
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

  async function handleCsvFileLoad(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvContent(text);
    setConversionError(null);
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
      ? "min-h-[24rem] lg:min-h-[28rem]"
      : "min-h-[16rem]";

  return (
    <section id="conversion">
      <WorkbenchFrame>
        <ControlDeck>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={isDisabledJsonToCsv}
              onClick={doJsonToCsv}
            >
              {t("jsonToCsv")}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isDisabledCsvToJson}
              onClick={doCsvToJson}
            >
              {t("csvToJson")}
            </Button>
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

        {/* Options strip */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border-grid bg-bg-plate px-3 py-2">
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

          <div className="inline-flex items-center gap-1.5">
            <span className="text-[0.8125rem] font-medium text-fg-secondary">
              {t("delimiter")}
            </span>
            <SwitchTrack
              ariaLabel={t("delimiter")}
              options={DELIMITERS.map((d) => ({
                value: d.value,
                label: t(d.labelKey),
              }))}
              value={delimiter ?? ","}
              onChange={(val) => setDelimiter(val)}
            />
          </div>

          <StyledCheckbox
            label={t("inferTypes")}
            checked={inferTypes}
            onChange={(e) => setInferTypes(e.target.checked)}
          />
          <StyledCheckbox
            label={t("nestedJson")}
            checked={nestedJson}
            onChange={() => setNestedJson(!nestedJson)}
          />
        </div>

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
                    accept=".json,.txt"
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

          {/* CSV Pane */}
          <div
            className="relative flex min-w-0 flex-col"
            onDragOver={csvDrop.onDragOver}
            onDragEnter={csvDrop.onDragEnter}
            onDragLeave={csvDrop.onDragLeave}
            onDrop={csvDrop.onDrop}
          >
            {csvDrop.isDragging && (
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
              label="CSV"
              htmlFor="csvContentTextarea"
              variant="input"
              className="flex-1"
              actions={
                <>
                  <input
                    ref={csvFileRef}
                    type="file"
                    accept=".csv,.tsv,.txt"
                    className="hidden"
                    onChange={handleCsvFileLoad}
                  />
                  <MicroButton onClick={() => csvFileRef.current?.click()}>
                    <FolderOpen size={14} aria-hidden="true" />
                    {tc("loadFile")}
                  </MicroButton>
                  <MicroButton
                    disabled={!csvContent.trim()}
                    onClick={() => downloadFile(csvContent, "data.csv")}
                  >
                    <Download size={14} aria-hidden="true" />
                    {tc("download")}
                  </MicroButton>
                  <CopyButton getContent={() => csvContent} alwaysShow />
                  <MicroButton
                    danger
                    disabled={!csvContent}
                    onClick={() => {
                      setCsvContent("");
                      setConversionError(null);
                      showToast(tc("cleared"), "danger", 2000);
                    }}
                  >
                    {tc("clear")}
                  </MicroButton>
                </>
              }
              footer={
                csvError ? (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="break-words font-mono text-[0.8125rem] text-danger"
                  >
                    {csvError.message}
                  </div>
                ) : undefined
              }
            >
              <textarea
                id="csvContentTextarea"
                placeholder={t("csvPlaceholder")}
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
                spellCheck={false}
                className={`${textareaHeightClass} w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin`}
              />
            </PaneFrame>
          </div>
        </div>
      </WorkbenchFrame>

      {currentCsv && <CsvPreview result={currentCsv} />}
    </section>
  );
}

function Description() {
  const t = useTranslations("csv");
  const tc = useTranslations("common");

  const faqItems = [1, 2].map((i) => ({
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
            {t("descriptions.csvVsJsonTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.csvVsJsonP1")}</p>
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

export default function CsvPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="csv" />
        <Description />
      </div>
    </Layout>
  );
}
