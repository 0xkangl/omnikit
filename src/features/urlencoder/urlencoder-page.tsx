import { useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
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
import { renderLinkedText } from "../../utils/linked-text";

const LIVE_MAX_CHARS = 256_000;

function encodeComponent(input: string): string {
  return encodeURIComponent(input);
}

function decodeComponent(input: string): string {
  return decodeURIComponent(input);
}

function encodeUrl(input: string): string {
  return encodeURI(input);
}

function decodeUrl(input: string): string {
  return decodeURI(input);
}

function encodeForm(input: string): string {
  const normalized = input.replace(/\r\n|\r|\n/g, "\r\n");
  return new URLSearchParams({ v: normalized }).toString().slice(2);
}

function decodeForm(input: string): string {
  const escaped = input.replace(/&/g, "%26").replace(/=/g, "%3D");
  return new URLSearchParams("v=" + escaped).get("v") ?? "";
}

type Mode = "component" | "url" | "form";

function encodeFor(mode: Mode, input: string): string {
  if (mode === "component") return encodeComponent(input);
  if (mode === "url") return encodeUrl(input);
  return encodeForm(input);
}

function decodeFor(mode: Mode, input: string): string {
  if (mode === "component") return decodeComponent(input);
  if (mode === "url") return decodeUrl(input);
  return decodeForm(input);
}

const RESERVED_TABLE: readonly (readonly [string, string, string, string])[] = [
  ["(space)", "%20", "%20", "+"],
  ["!", "!", "!", "%21"],
  ['"', "%22", "%22", "%22"],
  ["#", "%23", "#", "%23"],
  ["$", "%24", "$", "%24"],
  ["%", "%25", "%25", "%25"],
  ["&", "%26", "&", "%26"],
  ["'", "'", "'", "%27"],
  ["(", "(", "(", "%28"],
  [")", ")", ")", "%29"],
  ["*", "*", "*", "*"],
  ["+", "%2B", "+", "%2B"],
  [",", "%2C", ",", "%2C"],
  ["/", "%2F", "/", "%2F"],
  [":", "%3A", ":", "%3A"],
  [";", "%3B", ";", "%3B"],
  ["=", "%3D", "=", "%3D"],
  ["?", "%3F", "?", "%3F"],
  ["@", "%40", "@", "%40"],
  ["[", "%5B", "%5B", "%5B"],
  ["]", "%5D", "%5D", "%5D"],
  ["~", "~", "~", "%7E"],
  ["\n", "%0A", "%0A", "%0D%0A"],
  ["中", "%E4%B8%AD", "%E4%B8%AD", "%E4%B8%AD"],
];

function Conversion() {
  const t = useTranslations("urlencoder");
  const tc = useTranslations("common");
  const [rawContent, setRawContent] = useState<string>("");
  const [encodedContent, setEncodedContent] = useState<string>("");
  const [mode, setMode] = useState<Mode>("component");
  const [isTrimRaw, setIsTrimRaw] = useState<boolean>(true);
  const [activeSource, setActiveSource] = useState<"plain" | "encoded">(
    "plain",
  );

  function applyLiveFromPlain(
    nextPlain: string,
    nextMode: Mode,
    trim: boolean,
  ) {
    if (nextPlain.length > LIVE_MAX_CHARS) return;
    const raw = trim ? nextPlain.trim() : nextPlain;
    if (!raw) {
      setEncodedContent("");
      return;
    }
    try {
      setEncodedContent(encodeFor(nextMode, raw));
    } catch {
      // Ignore transient errors while typing
    }
  }

  function applyLiveFromEncoded(nextEncoded: string, nextMode: Mode) {
    if (nextEncoded.length > LIVE_MAX_CHARS) return;
    const enc = nextEncoded.trim();
    if (!enc) {
      setRawContent("");
      return;
    }
    try {
      setRawContent(decodeFor(nextMode, enc));
    } catch {
      // Ignore incomplete/invalid percent sequences during live typing
    }
  }

  function handlePlainChange(value: string) {
    setActiveSource("plain");
    setRawContent(value);
    applyLiveFromPlain(value, mode, isTrimRaw);
  }

  function handleEncodedChange(value: string) {
    setActiveSource("encoded");
    setEncodedContent(value);
    applyLiveFromEncoded(value, mode);
  }

  function handleModeChange(nextMode: Mode) {
    setMode(nextMode);
    if (activeSource === "plain") {
      applyLiveFromPlain(rawContent, nextMode, isTrimRaw);
    } else {
      applyLiveFromEncoded(encodedContent, nextMode);
    }
  }

  function handleTrimChange(nextTrim: boolean) {
    setIsTrimRaw(nextTrim);
    if (activeSource === "plain") {
      applyLiveFromPlain(rawContent, mode, nextTrim);
    }
  }

  function doEncode() {
    setActiveSource("plain");
    const raw = isTrimRaw ? rawContent.trim() : rawContent;
    try {
      setEncodedContent(encodeFor(mode, raw));
      setRawContent(raw);
      showToast(tc("encoded"), "success", 2000);
    } catch {
      showToast(tc("invalidInput"), "danger", 3000);
    }
  }

  function doDecode() {
    setActiveSource("encoded");
    const encoded = encodedContent.trim();
    try {
      const out = decodeFor(mode, encoded);
      setRawContent(out);
      setEncodedContent(encoded);
      showToast(tc("decoded"), "success", 2000);
    } catch {
      showToast(t("decodeFailed"), "danger", 3000);
    }
  }

  const isDisabledEncode = !(isTrimRaw ? rawContent.trim() : rawContent);
  const isDisabledDecode = !encodedContent.trim();
  const isDisabledClear = isDisabledEncode && isDisabledDecode;

  return (
    <section id="conversion">
      <WorkbenchFrame>
        <ControlDeck>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={isDisabledEncode}
              onClick={doEncode}
            >
              {tc("encode")}
              <ArrowRight size={14} aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={isDisabledDecode}
              onClick={doDecode}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              {tc("decode")}
            </Button>

            <span
              className="hidden h-4 w-px bg-border-grid sm:inline-block"
              aria-hidden="true"
            />

            <SwitchTrack
              ariaLabel={t("mode.label")}
              value={mode}
              onChange={handleModeChange}
              options={[
                { value: "component", label: t("mode.component") },
                { value: "url", label: t("mode.url") },
                { value: "form", label: t("mode.form") },
              ]}
            />

            <StyledCheckbox
              label={tc("trimWhiteSpace")}
              id="isTrimCheck"
              checked={isTrimRaw}
              onChange={(e) => handleTrimChange(e.target.checked)}
            />
          </div>

          <Button
            variant="danger"
            size="sm"
            disabled={isDisabledClear}
            onClick={() => {
              setRawContent("");
              setEncodedContent("");
              showToast(tc("allCleared"), "danger", 2000);
            }}
          >
            <X size={14} aria-hidden="true" />
            {tc("clearAll")}
          </Button>
        </ControlDeck>

        <div className="grid grid-cols-1 gap-px bg-border-grid lg:grid-cols-2">
          <PaneFrame
            label={tc("plainText")}
            htmlFor="rawContentTextarea"
            active={activeSource === "plain"}
            variant="input"
            actions={
              <>
                <CopyButton getContent={() => rawContent} alwaysShow />
                <MicroButton
                  danger
                  disabled={!rawContent}
                  onClick={() => {
                    handlePlainChange("");
                    showToast(tc("cleared"), "danger", 2000);
                  }}
                >
                  {tc("clear")}
                </MicroButton>
              </>
            }
          >
            <textarea
              id="rawContentTextarea"
              placeholder={t("plainTextPlaceholder")}
              rows={10}
              value={rawContent}
              onChange={(e) => handlePlainChange(e.target.value)}
              spellCheck={false}
              className="min-h-[18rem] lg:min-h-[24rem] w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin"
            />
          </PaneFrame>

          <PaneFrame
            label={tc("encodedText")}
            htmlFor="encodedContentTextarea"
            active={activeSource === "encoded"}
            variant="input"
            actions={
              <>
                <CopyButton getContent={() => encodedContent} alwaysShow />
                <MicroButton
                  danger
                  disabled={!encodedContent}
                  onClick={() => {
                    handleEncodedChange("");
                    showToast(tc("cleared"), "danger", 2000);
                  }}
                >
                  {tc("clear")}
                </MicroButton>
              </>
            }
          >
            <textarea
              id="encodedContentTextarea"
              placeholder={t("encodedOutput")}
              rows={10}
              value={encodedContent}
              onChange={(e) => handleEncodedChange(e.target.value)}
              spellCheck={false}
              className="min-h-[18rem] lg:min-h-[24rem] w-full flex-1 resize-none border-0 bg-transparent px-3.5 py-3 font-mono text-[0.875rem] leading-6 text-fg-primary placeholder:text-fg-muted focus:outline-none scrollbar-thin"
            />
          </PaneFrame>
        </div>
      </WorkbenchFrame>
    </section>
  );
}

function Description() {
  const t = useTranslations("urlencoder");
  const tc = useTranslations("common");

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
            <p>{t("descriptions.whatIsP2")}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {t("descriptions.howTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.howIntro")}</p>
            <p>{t("descriptions.howComponent")}</p>
            <p>{t("descriptions.howUrl")}</p>
            <p>{t("descriptions.howForm")}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {t("descriptions.tableTitle")}
          </h2>
          <div className="machined-frame mt-3 bg-bg-plate">
            <table className="w-full table-fixed border-collapse font-mono text-[0.8125rem]">
              <caption className="caption-top border-b border-border-grid bg-bg-rail px-3 py-2 text-left font-sans text-[0.875rem] font-semibold text-fg-primary">
                {t("descriptions.tableCaption")}
              </caption>
              <thead>
                <tr className="border-b border-border-grid bg-bg-plate text-fg-muted">
                  <th className="px-3 py-1.5 text-start font-semibold">
                    {t("descriptions.tableChar")}
                  </th>
                  <th className="px-3 py-1.5 text-start font-semibold">
                    {t("descriptions.tableComponent")}
                  </th>
                  <th className="px-3 py-1.5 text-start font-semibold">
                    {t("descriptions.tableUrl")}
                  </th>
                  <th className="px-3 py-1.5 text-start font-semibold">
                    {t("descriptions.tableForm")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-bg-readout text-fg-secondary">
                {RESERVED_TABLE.map(([char, comp, url, form]) => (
                  <tr
                    key={char}
                    className="border-b border-border-grid last:border-b-0 odd:bg-bg-plate/50"
                  >
                    <td className="px-3 py-1 font-semibold text-signal-accent">
                      {char}
                    </td>
                    <td className="px-3 py-1">{comp}</td>
                    <td className="px-3 py-1">{url}</td>
                    <td className="px-3 py-1">{form}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-border-grid bg-bg-plate px-3 py-2 font-sans text-[0.8125rem] leading-relaxed text-fg-muted">
              {t("descriptions.tableNote")}
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {tc("descriptions.useCasesTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.useCasesP1")}</p>
            <p>{t("descriptions.useCasesP2")}</p>
            <p>{t("descriptions.useCasesP3")}</p>
          </div>
        </div>

        <div>
          <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
            {tc("descriptions.limitationsTitle")}
          </h2>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
            <p>{t("descriptions.limitationsP1")}</p>
            <p>{t("descriptions.limitationsP2")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function UrlencoderPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="urlencoder" />
        <Description />
      </div>
    </Layout>
  );
}
