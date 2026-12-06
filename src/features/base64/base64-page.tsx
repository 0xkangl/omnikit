import { useState } from "react";
import { base64 } from "@scure/base";
import { CopyButton } from "../../components/ui/copy-btn";
import Layout from "../../components/layout";
import { showToast } from "../../libs/toast";
import { useTranslations } from "use-intl";
import DescriptionSection from "../../components/description-section";
import {
  StyledTextarea,
  StyledInput,
  StyledSelect,
  StyledCheckbox,
} from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { ChevronsDown, ChevronsUp, X } from "lucide-react";
import RelatedTools from "../../components/related-tools";
import PrivacyBanner from "../../components/privacy-banner";

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function Conversion() {
  const t = useTranslations("base64");
  const tc = useTranslations("common");
  const [rawContent, setRawContent] = useState<string>("");
  const [isTrimRaw, setIsTrimRaw] = useState<boolean>(true);
  const [rawCharset, setRawCharset] = useState<"ascii" | "utf-8">("utf-8");
  const [encodedContent, setEncodedContent] = useState<string>("");
  const [basicAuthEnabled, setBasicAuthEnabled] = useState<boolean>(false);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  function updateRawContent(value: string) {
    setRawContent(value);
    const arr = parse2BasicAuth(value);
    setUsername(arr[0]);
    setPassword(arr[1]);
  }

  function parse2BasicAuth(value: string): string[] {
    const index = value.indexOf(":");
    if (index > -1) {
      return [value.substring(0, index), value.substring(index + 1)];
    } else {
      return [value, ""];
    }
  }

  function buildBasicAuth(username: string, password: string) {
    return username + ":" + password;
  }

  function updateEncodedContent(value: string) {
    setEncodedContent(value);
  }

  function doEncode() {
    const raw = isTrimRaw ? rawContent.trim() : rawContent;
    const bytes = new TextEncoder().encode(raw);
    if (rawCharset === "ascii" && bytes.some((byte) => byte > 127)) {
      showToast(tc("invalidInput"), "danger", 3000);
      return;
    }
    const encoded = base64.encode(bytes);
    updateEncodedContent(encoded);
    updateRawContent(raw);
    showToast(tc("encoded"), "success", 2000);
  }

  function doDecode() {
    let encoded = encodedContent.trim();
    if (basicAuthEnabled) encoded = encoded.replace(/^Basic[ \t]+/i, "");
    try {
      const binary = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      if (rawCharset === "ascii" && bytes.some((byte) => byte > 127)) {
        showToast(tc("invalidInput"), "danger", 3000);
        return;
      }
      updateRawContent(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes));
      updateEncodedContent(encoded);
      showToast(tc("decoded"), "success", 2000);
    } catch {
      showToast(tc("invalidInput"), "danger", 3000);
    }
  }

  function isDisabledEncode(): boolean {
    const raw = isTrimRaw ? rawContent.trim() : rawContent;
    return !raw;
  }

  function isDiabledDecode(): boolean {
    return !encodedContent.trim();
  }

  function isDiabledClear(): boolean {
    const raw = isTrimRaw ? rawContent.trim() : rawContent;
    const encoded = encodedContent.trim();
    return !raw && !encoded;
  }

  return (
    <section id="conversion">
      <div>
        <div className="flex flex-wrap justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-cyan/60" />
            <span className="font-mono text-sm font-semibold text-accent-cyan">
              {tc("plainText")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <StyledCheckbox
              label={tc("trimWhiteSpace")}
              id="isTrimCheck"
              checked={isTrimRaw}
              onChange={(e) => {
                setIsTrimRaw(e.target.checked);
              }}
            />
            <button
              type="button"
              className="text-danger text-xs hover:text-danger/80 transition-colors cursor-pointer"
              onClick={() => {
                updateRawContent("");
                showToast(tc("cleared"), "danger", 2000);
              }}
            >
              {tc("clear")}
            </button>
          </div>
        </div>
        <div className="relative mt-1">
          <StyledTextarea
            id="rawContentTextarea"
            placeholder={t("plainTextPlaceholder")}
            rows={6}
            value={rawContent}
            onChange={(e) => {
              updateRawContent(e.target.value);
            }}
            className="font-mono text-sm"
          />
          <CopyButton getContent={() => rawContent} className="absolute end-2 top-2" />
        </div>
      </div>

      <div className="mt-4">
        <StyledCheckbox
          label={t("basicAuthentication")}
          id="basicAuthFlag"
          checked={basicAuthEnabled}
          onChange={(e) => setBasicAuthEnabled(e.target.checked)}
        />
        {basicAuthEnabled && (
          <div className="flex gap-0 mt-2">
            <StyledInput
              type="text"
              placeholder={t("username")}
              aria-label={t("username")}
              value={username}
              onChange={(e) => {
                updateRawContent(buildBasicAuth(e.target.value, password));
              }}
              className="rounded-r-none"
            />
            <span className="flex items-center px-2 bg-bg-elevated border-y border-border-default text-fg-muted font-mono">
              :
            </span>
            <StyledInput
              type="text"
              placeholder={t("password")}
              aria-label={t("password")}
              value={password}
              onChange={(e) => {
                updateRawContent(buildBasicAuth(username, e.target.value));
              }}
              className="rounded-l-none"
            />
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
        <StyledSelect
          aria-label="Plain Content Charset"
          value={rawCharset}
          onChange={(e) => {
            setRawCharset(e.target.value as "ascii" | "utf-8");
          }}
          className="appearance-none rounded-full font-bold text-center"
        >
          <option value="ascii">ASCII</option>
          <option value="utf-8">UTF-8</option>
        </StyledSelect>
        <Button
          variant="primary"
          size="md"
          disabled={isDisabledEncode()}
          onClick={doEncode}
          className="rounded-full font-bold"
        >
          {tc("encode")}
          <ChevronsDown size={16} className="ms-1" />
        </Button>
        <Button
          variant="primary"
          size="md"
          disabled={isDiabledDecode()}
          onClick={doDecode}
          className="rounded-full font-bold"
        >
          {tc("decode")}
          <ChevronsUp size={16} className="ms-1" />
        </Button>
        <Button
          variant="danger"
          size="md"
          disabled={isDiabledClear()}
          onClick={() => {
            updateRawContent("");
            updateEncodedContent("");
            showToast(tc("allCleared"), "danger", 2000);
          }}
          className="rounded-full font-bold"
        >
          {tc("clearAll")}
          <X size={16} className="ms-1" />
        </Button>
      </div>

      <div className="mt-4">
        <div className="flex flex-wrap justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-purple/60" />
            <span className="font-mono text-sm font-semibold text-accent-purple">
              {tc("encodedText")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="text-danger text-xs hover:text-danger/80 transition-colors cursor-pointer"
              onClick={() => {
                setEncodedContent("");
                showToast(tc("cleared"), "danger", 2000);
              }}
            >
              {tc("clear")}
            </button>
          </div>
        </div>
        <div className="relative mt-1">
          <StyledTextarea
            id="encodedContentTextarea"
            placeholder={t("encodedOutput")}
            rows={6}
            value={encodedContent}
            onChange={(e) => {
              updateEncodedContent(e.target.value);
            }}
            className="font-mono text-sm"
          />
          <CopyButton getContent={() => encodedContent} className="absolute end-2 top-2" />
        </div>
      </div>
    </section>
  );
}

function Base64ExtraSections() {
  const t = useTranslations("base64");
  const tc = useTranslations("common");

  return (
    <>
      <div className="mb-4">
        <h2 className="font-semibold text-fg-primary text-base">{t("descriptions.howTitle")}</h2>
        <p className="text-fg-secondary text-sm mt-1 leading-relaxed">{t("descriptions.howP1")}</p>
        <ol className="list-decimal list-inside text-fg-secondary text-sm mt-1 space-y-1">
          <li>{t("descriptions.howStep1")}</li>
          <li>{t("descriptions.howStep2")}</li>
          <li>{t("descriptions.howStep3")}</li>
          <li>{t("descriptions.howStep4")}</li>
        </ol>
        <div className="mt-3 rounded-lg border border-border-default bg-bg-elevated/50 p-3">
          <table className="w-full table-fixed text-xs font-mono border-collapse">
            <caption className="caption-top pb-2 font-semibold text-fg-primary text-sm">
              {t("descriptions.tableCaption")}
            </caption>
            <thead>
              <tr className="border-b border-border-default text-fg-muted">
                {[0, 1].flatMap((i) => [
                  <th key={`v-${i}`} className="px-2 py-1 text-start font-semibold">
                    {t("descriptions.tableValue")}
                  </th>,
                  <th key={`c-${i}`} className="px-2 py-1 text-start font-semibold">
                    {t("descriptions.tableChar")}
                  </th>,
                ])}
              </tr>
            </thead>
            <tbody className="text-fg-secondary">
              {Array.from({ length: 32 }, (_, row) => (
                <tr key={row} className="odd:bg-bg-elevated/40">
                  {[0, 32].flatMap((offset) => {
                    const value = row + offset;
                    return [
                      <td key={`v-${offset}`} className="px-2 py-1 tabular-nums">
                        {value}
                      </td>,
                      <td key={`c-${offset}`} className="px-2 py-1 font-semibold text-accent-cyan">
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

      <div className="mb-4">
        <h2 className="font-semibold text-fg-primary text-base">{t("descriptions.whyTitle")}</h2>
        <div className="mt-1 space-y-1.5 text-fg-secondary text-sm leading-relaxed">
          <p>{t("descriptions.whyP1")}</p>
          <p>{t("descriptions.whyP2")}</p>
        </div>
      </div>

      <div className="mb-4">
        <h2 className="font-semibold text-fg-primary text-base">
          {tc("descriptions.limitationsTitle")}
        </h2>
        <div className="mt-1 space-y-1.5 text-fg-secondary text-sm leading-relaxed">
          <p>{t("descriptions.limitationsP1")}</p>
          <p>{t("descriptions.limitationsP2")}</p>
        </div>
      </div>
    </>
  );
}

function Description() {
  return <DescriptionSection namespace="base64" extraSections={<Base64ExtraSections />} />;
}

export default function Base64Page() {
  const t = useTranslations("tools");

  return (
    <Layout categoryLabel={t("categories.encoding")} categorySlug="encoding-conversion">
      <div className="container mx-auto px-4 pt-3 pb-6">
        <PrivacyBanner />

        <Conversion />
        <Description />
        <RelatedTools currentTool="base64" />
      </div>
    </Layout>
  );
}
