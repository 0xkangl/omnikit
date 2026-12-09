import { useState } from "react";
import { base64 } from "@scure/base";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useTranslations } from "use-intl";
import DescriptionSection from "../../components/description-section";
import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import { StyledCheckbox, StyledInput } from "../../components/ui/input";
import {
  ControlDeck,
  MicroButton,
  PaneFrame,
  SwitchTrack,
  WorkbenchFrame,
} from "../../components/workbench";
import { showToast } from "../../libs/toast";

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const LIVE_MAX_CHARS = 256_000;

type Charset = "ascii" | "utf-8";

function parse2BasicAuth(value: string): [string, string] {
  const index = value.indexOf(":");
  if (index > -1) {
    return [value.substring(0, index), value.substring(index + 1)];
  }
  return [value, ""];
}

function buildBasicAuth(username: string, password: string): string {
  return `${username}:${password}`;
}

function tryEncodeValue(
  rawInput: string,
  trim: boolean,
  charset: Charset,
): { ok: true; value: string; normalized: string } | { ok: false } {
  const raw = trim ? rawInput.trim() : rawInput;
  if (!raw) return { ok: true, value: "", normalized: "" };
  const bytes = new TextEncoder().encode(raw);
  if (charset === "ascii" && bytes.some((byte) => byte > 127)) {
    return { ok: false };
  }
  return { ok: true, value: base64.encode(bytes), normalized: raw };
}

function tryDecodeValue(
  encodedInput: string,
  basicAuth: boolean,
  charset: Charset,
): { ok: true; value: string; normalized: string } | { ok: false } {
  let encoded = encodedInput.trim();
  if (basicAuth) encoded = encoded.replace(/^Basic[ \t]+/i, "");
  if (!encoded) return { ok: true, value: "", normalized: "" };
  try {
    const binary = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    if (charset === "ascii" && bytes.some((byte) => byte > 127)) {
      return { ok: false };
    }
    const decoded = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes);
    return { ok: true, value: decoded, normalized: encoded };
  } catch {
    return { ok: false };
  }
}

function Conversion() {
  const t = useTranslations("base64");
  const tc = useTranslations("common");
  const [rawContent, setRawContent] = useState<string>("");
  const [isTrimRaw, setIsTrimRaw] = useState<boolean>(true);
  const [rawCharset, setRawCharset] = useState<Charset>("utf-8");
  const [encodedContent, setEncodedContent] = useState<string>("");
  const [basicAuthEnabled, setBasicAuthEnabled] = useState<boolean>(false);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [activeSource, setActiveSource] = useState<"plain" | "encoded">(
    "plain",
  );

  function setPlainOnly(value: string) {
    setRawContent(value);
    const [u, p] = parse2BasicAuth(value);
    setUsername(u);
    setPassword(p);
  }

  function applyLiveFromPlain(
    nextPlain: string,
    trim: boolean,
    charset: Charset,
  ) {
    if (nextPlain.length > LIVE_MAX_CHARS) return;
    const res = tryEncodeValue(nextPlain, trim, charset);
    if (res.ok) {
      setEncodedContent(res.value);
    }
  }

  function applyLiveFromEncoded(
    nextEncoded: string,
    basicAuth: boolean,
    charset: Charset,
  ) {
    if (nextEncoded.length > LIVE_MAX_CHARS) return;
    if (!nextEncoded.trim()) {
      setPlainOnly("");
      return;
    }
    const res = tryDecodeValue(nextEncoded, basicAuth, charset);
    if (res.ok) {
      setPlainOnly(res.value);
    }
  }

  function handlePlainChange(value: string) {
    setActiveSource("plain");
    setPlainOnly(value);
    applyLiveFromPlain(value, isTrimRaw, rawCharset);
  }

  function handleEncodedChange(value: string) {
    setActiveSource("encoded");
    setEncodedContent(value);
    applyLiveFromEncoded(value, basicAuthEnabled, rawCharset);
  }

  function handleTrimChange(nextTrim: boolean) {
    setIsTrimRaw(nextTrim);
    if (activeSource === "plain") {
      applyLiveFromPlain(rawContent, nextTrim, rawCharset);
    }
  }

  function handleCharsetChange(nextCharset: Charset) {
    setRawCharset(nextCharset);
    if (activeSource === "plain") {
      applyLiveFromPlain(rawContent, isTrimRaw, nextCharset);
    } else {
      applyLiveFromEncoded(encodedContent, basicAuthEnabled, nextCharset);
    }
  }

  function handleBasicAuthChange(nextBasicAuth: boolean) {
    setBasicAuthEnabled(nextBasicAuth);
    if (activeSource === "encoded") {
      applyLiveFromEncoded(encodedContent, nextBasicAuth, rawCharset);
    }
  }

  function doEncode() {
    setActiveSource("plain");
    const res = tryEncodeValue(rawContent, isTrimRaw, rawCharset);
    if (!res.ok) {
      showToast(tc("invalidInput"), "danger", 3000);
      return;
    }
    setEncodedContent(res.value);
    setPlainOnly(res.normalized);
    showToast(tc("encoded"), "success", 2000);
  }

  function doDecode() {
    setActiveSource("encoded");
    const res = tryDecodeValue(encodedContent, basicAuthEnabled, rawCharset);
    if (!res.ok) {
      showToast(tc("invalidInput"), "danger", 3000);
      return;
    }
    setPlainOnly(res.value);
    setEncodedContent(res.normalized);
    showToast(tc("decoded"), "success", 2000);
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
              ariaLabel="Plain Content Charset"
              value={rawCharset}
              onChange={handleCharsetChange}
              options={[
                { value: "utf-8", label: "UTF-8" },
                { value: "ascii", label: "ASCII" },
              ]}
            />

            <StyledCheckbox
              label={tc("trimWhiteSpace")}
              id="isTrimCheck"
              checked={isTrimRaw}
              onChange={(e) => handleTrimChange(e.target.checked)}
            />
            <StyledCheckbox
              label={t("basicAuthentication")}
              id="basicAuthFlag"
              checked={basicAuthEnabled}
              onChange={(e) => handleBasicAuthChange(e.target.checked)}
            />
          </div>

          <Button
            variant="danger"
            size="sm"
            disabled={isDisabledClear}
            onClick={() => {
              setPlainOnly("");
              setEncodedContent("");
              showToast(tc("allCleared"), "danger", 2000);
            }}
          >
            <X size={14} aria-hidden="true" />
            {tc("clearAll")}
          </Button>
        </ControlDeck>

        {basicAuthEnabled && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border-grid bg-bg-plate px-3 py-2">
            <span className="text-[0.8125rem] font-medium text-fg-secondary">
              {t("basicAuthentication")}
            </span>
            <div className="flex min-w-[16rem] max-w-xl flex-1 items-center">
              <div className="min-w-0 flex-1">
                <StyledInput
                  type="text"
                  placeholder={t("username")}
                  aria-label={t("username")}
                  value={username}
                  onChange={(e) =>
                    handlePlainChange(buildBasicAuth(e.target.value, password))
                  }
                  className="rounded-r-none font-mono"
                />
              </div>
              <span className="flex min-h-[2.25rem] items-center border-y border-border-control bg-bg-rail px-2.5 font-mono text-[0.875rem] text-fg-muted">
                :
              </span>
              <div className="min-w-0 flex-1">
                <StyledInput
                  type="text"
                  placeholder={t("password")}
                  aria-label={t("password")}
                  value={password}
                  onChange={(e) =>
                    handlePlainChange(buildBasicAuth(username, e.target.value))
                  }
                  className="rounded-l-none font-mono"
                />
              </div>
            </div>
          </div>
        )}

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

function Base64ExtraSections() {
  const t = useTranslations("base64");
  const tc = useTranslations("common");

  return (
    <>
      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.howTitle")}
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          {t("descriptions.howP1")}
        </p>
        <ol className="mt-2 list-decimal list-inside space-y-1 text-[0.9375rem] leading-relaxed text-fg-secondary">
          <li>{t("descriptions.howStep1")}</li>
          <li>{t("descriptions.howStep2")}</li>
          <li>{t("descriptions.howStep3")}</li>
          <li>{t("descriptions.howStep4")}</li>
        </ol>
        <div className="machined-frame mt-4 bg-bg-plate">
          <table className="w-full table-fixed border-collapse font-mono text-[0.8125rem]">
            <caption className="caption-top border-b border-border-grid bg-bg-rail px-3 py-2 text-left font-sans text-[0.875rem] font-semibold text-fg-primary">
              {t("descriptions.tableCaption")}
            </caption>
            <thead>
              <tr className="border-b border-border-grid bg-bg-plate text-fg-muted">
                {[0, 1].flatMap((i) => [
                  <th
                    key={`v-${i}`}
                    className="px-3 py-1.5 text-start font-semibold"
                  >
                    {t("descriptions.tableValue")}
                  </th>,
                  <th
                    key={`c-${i}`}
                    className="px-3 py-1.5 text-start font-semibold"
                  >
                    {t("descriptions.tableChar")}
                  </th>,
                ])}
              </tr>
            </thead>
            <tbody className="bg-bg-readout text-fg-secondary">
              {Array.from({ length: 32 }, (_, row) => (
                <tr
                  key={row}
                  className="border-b border-border-grid last:border-b-0 odd:bg-bg-plate/50"
                >
                  {[0, 32].flatMap((offset) => {
                    const value = row + offset;
                    return [
                      <td
                        key={`v-${offset}`}
                        className="px-3 py-1 tabular-nums"
                      >
                        {value}
                      </td>,
                      <td
                        key={`c-${offset}`}
                        className="px-3 py-1 font-semibold text-signal-accent"
                      >
                        {BASE64_ALPHABET[value]}
                      </td>,
                    ];
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="text-[1rem] font-semibold tracking-[-0.015em] text-fg-primary">
          {t("descriptions.whyTitle")}
        </h2>
        <div className="mt-2 space-y-2 text-[0.9375rem] leading-relaxed text-fg-secondary">
          <p>{t("descriptions.whyP1")}</p>
          <p>{t("descriptions.whyP2")}</p>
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
    </>
  );
}

function Description() {
  return (
    <DescriptionSection
      namespace="base64"
      extraSections={<Base64ExtraSections />}
    />
  );
}

export default function Base64Page() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <Conversion />
        <RelatedTools currentTool="base64" />
        <Description />
      </div>
    </Layout>
  );
}
