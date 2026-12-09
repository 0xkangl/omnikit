import { useId, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { Search, X } from "lucide-react";
import Layout from "../../components/layout";
import {
  getLetters,
  CharacterData,
  getPunctuations,
  getCurrencies,
  getMathematical,
  getDiacritics,
  getAscii,
  getIcons,
  getPronunciations,
  PronunciationCharacterData,
} from "../../libs/htmlcode";
import { NeonTabs } from "../../components/ui/tabs";
import { CopyButton } from "../../components/ui/copy-btn";
import {
  WorkbenchFrame,
  ControlDeck,
  PaneFrame,
  MicroButton,
  scrollElementBelowHeader,
} from "../../components/workbench";
import { showToast } from "../../libs/toast";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

function encodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeHtmlEntities(encoded: string): string {
  if (!encoded) return "";
  if (typeof document === "undefined") return encoded;
  // textarea parses content as RCDATA: decodes all HTML5 named/numeric entities without executing markup
  const el = document.createElement("textarea");
  el.innerHTML = encoded;
  return el.value;
}

function CopyCodeButton({
  value,
  accent = false,
}: {
  value: string;
  accent?: boolean;
}) {
  const tc = useTranslations("common");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      showToast(tc("copied"), "success", 2000);
    } catch {
      showToast(tc("copyFailed"), "danger", 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={`${tc("copy")} ${value}`}
      className={`cursor-pointer rounded-[2px] px-1.5 py-0.5 font-mono text-[0.875rem] transition-colors duration-100 hover:bg-bg-rail hover:text-signal-accent ${
        accent ? "text-signal-accent" : "text-fg-secondary"
      }`}
    >
      {value}
    </button>
  );
}

function EntityEncoderBar() {
  const tc = useTranslations("common");
  const plainId = useId();
  const encodedId = useId();
  const [plainText, setPlainText] = useState("");
  const [encodedText, setEncodedText] = useState("");

  function handlePlainChange(value: string) {
    setPlainText(value);
    setEncodedText(encodeHtmlEntities(value));
  }

  function handleEncodedChange(value: string) {
    setEncodedText(value);
    setPlainText(decodeHtmlEntities(value));
  }

  function handleClear() {
    setPlainText("");
    setEncodedText("");
  }

  return (
    <WorkbenchFrame className="mb-4">
      <div className="grid min-w-0 grid-cols-1 gap-px md:grid-cols-2 [&>*]:min-w-0">
        <PaneFrame
          label={tc("plainText")}
          htmlFor={plainId}
          variant="input"
          active={Boolean(plainText)}
          actions={
            <>
              <CopyButton getContent={() => plainText} />
              {(plainText || encodedText) && (
                <MicroButton danger onClick={handleClear}>
                  <X size={14} aria-hidden="true" />
                  {tc("clear")}
                </MicroButton>
              )}
            </>
          }
        >
          <textarea
            id={plainId}
            rows={2}
            value={plainText}
            onChange={(e) => handlePlainChange(e.target.value)}
            placeholder='<div class="a">&</div>'
            className="w-full flex-1 resize-y bg-transparent px-3 py-2 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted focus:outline-none"
          />
        </PaneFrame>

        <PaneFrame
          label={tc("encodedText")}
          htmlFor={encodedId}
          variant="input"
          active={Boolean(encodedText)}
          actions={<CopyButton getContent={() => encodedText} />}
        >
          <textarea
            id={encodedId}
            rows={2}
            value={encodedText}
            onChange={(e) => handleEncodedChange(e.target.value)}
            placeholder={'&lt;div class=&quot;a&quot;&gt;&amp;&lt;/div&gt;'}
            className="w-full flex-1 resize-y bg-transparent px-3 py-2 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted focus:outline-none"
          />
        </PaneFrame>
      </div>
    </WorkbenchFrame>
  );
}

function PronunciationTable({ list }: { list: PronunciationCharacterData[] }) {
  const t = useTranslations("htmlcode");
  const tc = useTranslations("common");
  const [search, setSearch] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);

  function updateSearch(next: string) {
    setSearch(next);
    scrollElementBelowHeader(frameRef.current);
  }

  const q = search.trim().toLowerCase();
  const filtered = !q
    ? list
    : list.filter((data) => {
        const fields = [data.entityName, data.ipaEntityName, data.code, data.ipaCode, data.example];
        return fields.some((f) => f?.toLowerCase().includes(q));
      });

  return (
    <WorkbenchFrame ref={frameRef} className="!overflow-clip">
      <ControlDeck className="sticky top-[2.75rem] z-10">
        <div className="relative min-w-[14rem] flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-muted"
            size={15}
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={t("searchPlaceholder")}
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => updateSearch(e.target.value)}
            className="w-full rounded-[3px] border border-border-control bg-bg-readout py-1 pr-8 pl-8 text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => updateSearch("")}
              aria-label={tc("clear")}
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-fg-muted hover:text-fg-primary"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <span className="font-mono text-[0.8125rem] text-fg-muted">
          {filtered.length} / {list.length}
        </span>
      </ControlDeck>

      <div className="overflow-x-auto overscroll-x-contain bg-bg-readout">
        <table className="w-full border-collapse text-center">
          <thead className="border-b border-border-grid bg-bg-plate">
            <tr>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.character")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.entityName")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.entityCode")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.ipa")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.ipaEntityName")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.ipaEntityCode")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.example")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-grid">
            {filtered.map((data, idx) => {
              const trimmedCode = data.code.trim();
              const trimmedIpaCode = data.ipaCode?.trim() ?? "";
              return (
                <tr key={idx} className="transition-colors duration-100 hover:bg-bg-plate">
                  <td className="px-3 py-2 text-[0.875rem] font-mono text-fg-primary">
                    <span dangerouslySetInnerHTML={{ __html: data.code }} />
                  </td>
                  <td className="px-3 py-2 text-[0.875rem]">
                    {data.entityName ? (
                      <CopyCodeButton
                        value={data.entityName}
                        accent={data.entityName.startsWith("&")}
                      />
                    ) : (
                      <span className="text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[0.875rem]">
                    <CopyCodeButton value={trimmedCode} />
                  </td>
                  <td className="px-3 py-2 text-[0.875rem] font-mono text-fg-primary">
                    {data.ipaCode ? (
                      <span dangerouslySetInnerHTML={{ __html: data.ipaCode }} />
                    ) : (
                      <span className="text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[0.875rem]">
                    {data.ipaEntityName ? (
                      <CopyCodeButton
                        value={data.ipaEntityName}
                        accent={data.ipaEntityName.startsWith("&")}
                      />
                    ) : (
                      <span className="text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[0.875rem]">
                    {trimmedIpaCode ? (
                      <CopyCodeButton value={trimmedIpaCode} />
                    ) : (
                      <span className="text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[0.875rem] text-fg-secondary">
                    <span dangerouslySetInnerHTML={{ __html: data.example }} />
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[0.875rem] text-fg-muted">
                  {tc("noData")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </WorkbenchFrame>
  );
}

function CharacterTable({ list }: { list: CharacterData[] }) {
  const t = useTranslations("htmlcode");
  const tc = useTranslations("common");
  const [search, setSearch] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);

  function updateSearch(next: string) {
    setSearch(next);
    scrollElementBelowHeader(frameRef.current);
  }

  const q = search.trim().toLowerCase();
  const filtered = !q
    ? list
    : list.filter((data) => {
        const dec = data.entityNumber.toString();
        const hex = data.entityNumber.toString(16).toUpperCase();
        const char = String.fromCharCode(data.entityNumber);
        return (
          dec.includes(q) ||
          hex.toLowerCase().includes(q) ||
          char.toLowerCase().includes(q) ||
          data.description.toLowerCase().includes(q) ||
          (data.entityName?.toLowerCase().includes(q) ?? false)
        );
      });

  return (
    <WorkbenchFrame ref={frameRef} className="!overflow-clip">
      <ControlDeck className="sticky top-[2.75rem] z-10">
        <div className="relative min-w-[14rem] flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-muted"
            size={15}
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={t("searchPlaceholder")}
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => updateSearch(e.target.value)}
            className="w-full rounded-[3px] border border-border-control bg-bg-readout py-1 pr-8 pl-8 text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => updateSearch("")}
              aria-label={tc("clear")}
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-fg-muted hover:text-fg-primary"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <span className="font-mono text-[0.8125rem] text-fg-muted">
          {filtered.length} / {list.length}
        </span>
      </ControlDeck>

      <div className="overflow-x-auto overscroll-x-contain bg-bg-readout">
        <table className="w-full border-collapse text-center">
          <thead className="border-b border-border-grid bg-bg-plate">
            <tr>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.character")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.entityName")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.entityNumber")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.hexCode")}
              </th>
              <th className="px-3 py-2 text-left text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.description")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-grid">
            {filtered.map((data, idx) => {
              const char = String.fromCodePoint(data.entityNumber);
              const decEntity = `&#${data.entityNumber};`;
              const hexEntity = `&#x${data.entityNumber.toString(16).toUpperCase()};`;
              return (
                <tr key={idx} className="transition-colors duration-100 hover:bg-bg-plate">
                  <td className="px-3 py-2 text-[1rem]">
                    <CopyCodeButton value={char} />
                  </td>
                  <td className="px-3 py-2 text-[0.875rem]">
                    {data.entityName ? (
                      <CopyCodeButton
                        value={data.entityName}
                        accent={data.entityName.startsWith("&")}
                      />
                    ) : (
                      <span className="text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[0.875rem] tabular-nums">
                    <CopyCodeButton value={decEntity} />
                  </td>
                  <td className="px-3 py-2 text-[0.875rem] tabular-nums">
                    <CopyCodeButton value={hexEntity} />
                  </td>
                  <td className="px-3 py-2 text-left text-[0.875rem] text-fg-secondary">
                    {data.description}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[0.875rem] text-fg-muted">
                  {tc("noData")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </WorkbenchFrame>
  );
}

const letters = getLetters();
const punctuations = getPunctuations();
const currencies = getCurrencies();
const mathematical = getMathematical();
const diacritics = getDiacritics();
const ascii = getAscii();
const icons = getIcons();
const pronunciations = getPronunciations();

export default function HtmlCodePage() {
  const th = useTranslations("htmlcode");

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <EntityEncoderBar />

        <section>
          <NeonTabs
            tabs={[
              {
                label: th("tabs.letters"),
                content: <CharacterTable list={letters} />,
              },
              {
                label: th("tabs.punctuation"),
                content: <CharacterTable list={punctuations} />,
              },
              {
                label: th("tabs.currencies"),
                content: <CharacterTable list={currencies} />,
              },
              {
                label: th("tabs.mathematical"),
                content: <CharacterTable list={mathematical} />,
              },
              {
                label: th("tabs.pronunciations"),
                content: <PronunciationTable list={pronunciations} />,
              },
              {
                label: th("tabs.diacritics"),
                content: <CharacterTable list={diacritics} />,
              },
              {
                label: th("tabs.ascii"),
                content: <CharacterTable list={ascii} />,
              },
              {
                label: th("tabs.icons"),
                content: <CharacterTable list={icons} />,
              },
            ]}
          />
        </section>

        <RelatedTools currentTool="htmlcode" />
        <DescriptionSection namespace="htmlcode" />
      </div>
    </Layout>
  );
}
