import { useEffect, useRef, useState } from "react";
import { RefreshCw, Download } from "lucide-react";
import { useTranslations } from "use-intl";
import {
  generate,
  formatUuid,
  UuidBytes,
  UuidVersion,
  UuidFormat,
  NAMESPACES,
  isValidUuid,
  NamespaceLabel,
} from "../../libs/uuid/main";
import { CopyButton } from "../../components/ui/copy-btn";
import Layout from "../../components/layout";
import { Button } from "../../components/ui/button";
import { StyledCheckbox, StyledInput, StyledSelect } from "../../components/ui/input";
import {
  ControlDeck,
  RangeNumberInput,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const VERSIONS: UuidVersion[] = ["v1", "v3", "v4", "v5", "v7"];
const DEFAULT_VERSION: UuidVersion = "v4";
const FORMATS: UuidFormat[] = ["standard", "no-hyphens", "braces"];
const TOAST_MS = 1500;

type NamespaceChoice = NamespaceLabel | "Custom";
const NAMESPACE_CHOICES: NamespaceChoice[] = ["DNS", "URL", "OID", "X500", "Custom"];

export default function UuidPage() {
  const t = useTranslations("uuid");
  const tc = useTranslations("common");

  const [version, setVersion] = useState<UuidVersion>(DEFAULT_VERSION);
  const [format, setFormat] = useState<UuidFormat>("standard");
  const [upper, setUpper] = useState(false);
  const [count, setCount] = useState(1);
  const [bytesList, setBytesList] = useState<UuidBytes[]>([]);
  const [nsChoice, setNsChoice] = useState<NamespaceChoice>("DNS");
  const [customNs, setCustomNs] = useState("");
  const [nameInput, setNameInput] = useState("");
  const nameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialized = useRef(false);

  const nsValue = nsChoice === "Custom" ? customNs : NAMESPACES[nsChoice];
  const nsValid = nsChoice !== "Custom" || isValidUuid(customNs);
  const isDeterministic = version === "v3" || version === "v5";

  useEffect(() => {
    return () => {
      if (nameTimerRef.current) clearTimeout(nameTimerRef.current);
    };
  }, []);

  function runGenerate(
    v: UuidVersion = version,
    n: number = count,
    ns: string = nsValue,
    name: string = nameInput,
  ) {
    if (v === "v3" || v === "v5") {
      if (!isValidUuid(ns) || name.length === 0) {
        setBytesList([]);
        return;
      }
      const out = generate({ version: v, count: 1, namespace: ns, name });
      setBytesList(out);
      return;
    }
    const out = generate({ version: v, count: n });
    setBytesList(out);
  }

  function onChangeVersion(v: UuidVersion) {
    if (nameTimerRef.current) clearTimeout(nameTimerRef.current);
    setVersion(v);
    if (v === "v3" || v === "v5") {
      setNameInput("");
      setNsChoice("DNS");
      setCustomNs("");
      setBytesList([]);
    } else {
      runGenerate(v, count);
    }
  }

  function onNameChange(value: string) {
    setNameInput(value);
    if (version !== "v3" && version !== "v5") return;
    if (nameTimerRef.current) clearTimeout(nameTimerRef.current);
    setBytesList([]);
    nameTimerRef.current = setTimeout(() => {
      runGenerate(version, count, nsValue, value);
    }, 300);
  }

  function onNamespaceChoiceChange(choice: NamespaceChoice) {
    if (nameTimerRef.current) clearTimeout(nameTimerRef.current);
    setNsChoice(choice);
    if (version !== "v3" && version !== "v5") return;
    const resolved = choice === "Custom" ? customNs : NAMESPACES[choice];
    if (isValidUuid(resolved) && nameInput.length > 0) {
      runGenerate(version, count, resolved, nameInput);
    } else {
      setBytesList([]);
    }
  }

  function onCustomNsChange(value: string) {
    if (nameTimerRef.current) clearTimeout(nameTimerRef.current);
    setCustomNs(value);
    if ((version !== "v3" && version !== "v5") || nsChoice !== "Custom") return;
    if (isValidUuid(value) && nameInput.length > 0) {
      runGenerate(version, count, value, nameInput);
    } else {
      setBytesList([]);
    }
  }

  function formatAll(): string[] {
    return bytesList.map((b) => formatUuid(b, format, upper));
  }

  function downloadTxt() {
    if (bytesList.length === 0) return;

    let content: string;
    if (version === "v3" || version === "v5") {
      const nsLabel = nsChoice === "Custom" ? t("namespaceCustom") : t(`namespace${nsChoice}`);
      const header = [
        `${t("version")}: ${version.toUpperCase()}`,
        `${t("namespace")}: ${nsLabel} (${nsValue})`,
        `${t("name")}: ${nameInput}`,
        "---",
      ].join("\n");
      content = header + "\n" + formatAll().join("\n") + "\n";
    } else {
      content = formatAll().join("\n") + "\n";
    }

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = t("downloadFilename");
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      runGenerate();
    }
  });

  const formattedList = formatAll();
  const displayed = formattedList.length > 0 ? formattedList[0] : "";

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <WorkbenchFrame>
          {/* Top Control Deck */}
          <ControlDeck>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[0.8125rem] font-medium text-fg-secondary">{t("version")}</span>
              <SwitchTrack<UuidVersion>
                role="group"
                ariaLabel={t("version")}
                value={version}
                onChange={onChangeVersion}
                options={VERSIONS.map((v) => ({ value: v, label: v }))}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isDeterministic && (
                <Button variant="primary" size="sm" onClick={() => runGenerate()}>
                  <RefreshCw size={14} aria-hidden="true" />
                  {tc("generate")}
                </Button>
              )}
              <CopyButton
                getContent={() => formattedList.join("\n")}
                label={tc("copy")}
                alwaysShow
                variant="secondary"
                size="sm"
                timeout={TOAST_MS}
              />
              <Button variant="secondary" size="sm" onClick={downloadTxt} disabled={!displayed}>
                <Download size={14} aria-hidden="true" />
                {tc("download")}
              </Button>
            </div>
          </ControlDeck>

          {/* Format & Spec Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-grid bg-bg-plate px-3 py-2">
            <span className="font-mono text-[0.8125rem] text-fg-secondary">
              {t(`${version}.name`)}
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[0.8125rem] font-medium text-fg-secondary">
                  {t("format")}
                </span>
                <SwitchTrack<UuidFormat>
                  role="group"
                  ariaLabel={t("format")}
                  value={format}
                  onChange={setFormat}
                  options={FORMATS.map((f) => ({
                    value: f,
                    label: t(
                      f === "standard"
                        ? "formatStandard"
                        : f === "no-hyphens"
                          ? "formatNoHyphens"
                          : "formatBraces",
                    ),
                  }))}
                />
              </div>
              <StyledCheckbox
                label={t("uppercase")}
                checked={upper}
                onChange={(e) => setUpper(e.target.checked)}
              />
            </div>
          </div>

          {/* Monospace Readout Stage */}
          <div className="bg-bg-readout buffer-well">
            {formattedList.length > 1 ? (
              <div className="max-h-[22rem] overflow-y-auto scrollbar-thin divide-y divide-border-grid">
                {formattedList.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 px-4 py-2 hover:bg-bg-plate transition-[background-color] duration-100"
                  >
                    <span className="w-8 shrink-0 text-right font-mono text-[0.8125rem] text-fg-muted tabular-nums select-none">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-mono text-[0.875rem] text-fg-primary">
                      {s}
                    </span>
                    <CopyButton getContent={() => s} timeout={TOAST_MS} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-6 sm:px-5 sm:py-7">
                <div className="break-all font-mono text-[1.25rem] sm:text-[1.625rem] font-medium leading-snug text-fg-primary">
                  {displayed || (
                    <span className="text-[0.9375rem] font-normal text-fg-muted">
                      {t("waitingForName")}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Parameters Rail */}
          <div className="border-t border-border-grid bg-bg-plate px-4 py-3.5">
            {isDeterministic ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <StyledSelect
                    label={t("namespace")}
                    value={nsChoice}
                    onChange={(e) => onNamespaceChoiceChange(e.target.value as NamespaceChoice)}
                  >
                    {NAMESPACE_CHOICES.map((ns) => (
                      <option key={ns} value={ns}>
                        {ns === "Custom" ? t("namespaceCustom") : t(`namespace${ns}`)}
                      </option>
                    ))}
                  </StyledSelect>

                  <div>
                    <StyledInput
                      label={`${t("namespace")} UUID`}
                      type="text"
                      value={
                        nsChoice === "Custom"
                          ? customNs
                          : NAMESPACES[nsChoice as keyof typeof NAMESPACES]
                      }
                      readOnly={nsChoice !== "Custom"}
                      onChange={(e) => nsChoice === "Custom" && onCustomNsChange(e.target.value)}
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      className={`font-mono ${
                        nsChoice === "Custom" && customNs.length > 0 && !nsValid
                          ? "border-danger focus:border-danger"
                          : ""
                      }`}
                    />
                    {nsChoice === "Custom" && customNs.length > 0 && !nsValid && (
                      <span className="mt-1 block text-[0.8125rem] text-danger">
                        {t("invalidNamespace")}
                      </span>
                    )}
                  </div>

                  <StyledInput
                    label={t("name")}
                    type="text"
                    value={nameInput}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder={t("namePlaceholder")}
                    className="font-mono"
                  />
                </div>
                <p className="border-l-2 border-border-control pl-3 text-[0.8125rem] leading-relaxed text-fg-muted">
                  {t("namespaceDesc")}
                </p>
              </div>
            ) : (
              <RangeNumberInput
                label={t("quantity")}
                min={1}
                max={100}
                step={1}
                value={count}
                onChange={(n) => {
                  setCount(n);
                  runGenerate(version, n);
                }}
              />
            )}
          </div>
        </WorkbenchFrame>

        <DescriptionSection namespace="uuid" />
        <RelatedTools currentTool="uuid" />
      </div>
    </Layout>
  );
}
