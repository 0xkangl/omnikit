import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { Search, X } from "lucide-react";
import Layout from "../../components/layout";
import { ControlCode, getControlCodes, getPrintableCharacters } from "../../libs/ascii";
import { Badge } from "../../components/ui/badge";
import {
  WorkbenchFrame,
  ControlDeck,
  SwitchTrack,
  MicroButton,
  scrollElementBelowHeader,
} from "../../components/workbench";
import { showToast } from "../../libs/toast";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const printableCharacters = getPrintableCharacters();
const controlCodes = getControlCodes();

type AsciiGroup = "printable" | "control";
type PrintableCategory = "all" | "digit" | "upper" | "lower" | "special";

function formatRadixPadded(code: number, radix: number, minLen: number): string {
  return code.toString(radix).toUpperCase().padStart(minLen, "0");
}

function formatBinaryGrouped(code: number): string {
  const bin = code.toString(2).padStart(8, "0");
  return `${bin.slice(0, 4)} ${bin.slice(4)}`;
}

function getCharCategory(code: number): Exclude<PrintableCategory, "all"> {
  if (code >= 48 && code <= 57) return "digit";
  if (code >= 65 && code <= 90) return "upper";
  if (code >= 97 && code <= 122) return "lower";
  return "special";
}

const CATEGORY_BADGE: Record<
  Exclude<PrintableCategory, "all">,
  { variant: "success" | "purple" | "default" | "warning"; label: string }
> = {
  digit: { variant: "success", label: "0–9" },
  upper: { variant: "purple", label: "A–Z" },
  lower: { variant: "default", label: "a–z" },
  special: { variant: "warning", label: "SYM" },
};

function CopyCellButton({
  value,
  display,
  className = "",
  title,
}: {
  value: string;
  display?: React.ReactNode;
  className?: string;
  title?: string;
}) {
  const tc = useTranslations("common");

  async function handleClick() {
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
      onClick={() => void handleClick()}
      title={title ?? `${tc("copy")} ${value}`}
      className={`cursor-pointer rounded-[2px] px-1.5 py-0.5 font-mono transition-colors duration-100 hover:bg-bg-rail hover:text-signal-accent ${className}`}
    >
      {display ?? value}
    </button>
  );
}

function AsciiTableWorkbench() {
  const t = useTranslations("ascii");
  const tc = useTranslations("common");
  const [group, setGroup] = useState<AsciiGroup>("printable");
  const [charFilter, setCharFilter] = useState<PrintableCategory>("all");
  const [search, setSearch] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);

  function updateSearch(next: string) {
    setSearch(next);
    scrollElementBelowHeader(frameRef.current);
  }

  function updateGroup(next: AsciiGroup) {
    setGroup(next);
    scrollElementBelowHeader(frameRef.current);
  }

  function updateCharFilter(next: PrintableCategory) {
    setCharFilter(next);
    scrollElementBelowHeader(frameRef.current);
  }

  const q = search.trim().toLowerCase();

  const filteredPrintable = printableCharacters.filter((code) => {
    if (charFilter !== "all" && getCharCategory(code) !== charFilter) return false;
    if (!q) return true;
    const dec = code.toString();
    const hex = formatRadixPadded(code, 16, 2).toLowerCase();
    const oct = formatRadixPadded(code, 8, 3);
    const entity = `&#${code};`;
    const char = String.fromCharCode(code);
    return (
      dec.includes(q) ||
      hex.includes(q) ||
      `0x${hex}`.includes(q) ||
      oct.includes(q) ||
      entity.includes(q) ||
      char.toLowerCase().includes(q)
    );
  });

  const filteredControl: ControlCode[] = controlCodes.filter((item) => {
    if (!q) return true;
    const dec = item.code.toString();
    const hex = formatRadixPadded(item.code, 16, 2).toLowerCase();
    return (
      dec.includes(q) ||
      hex.includes(q) ||
      `0x${hex}`.includes(q) ||
      item.abbr.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q)
    );
  });

  const shownCount =
    group === "printable" ? filteredPrintable.length : filteredControl.length;
  const totalCount =
    group === "printable" ? printableCharacters.length : controlCodes.length;

  return (
    <WorkbenchFrame ref={frameRef} className="!overflow-clip">
      <ControlDeck className="sticky top-[2.75rem] z-10">
        <div className="flex flex-wrap items-center gap-2">
          <SwitchTrack
            ariaLabel={t("printableCharacters")}
            value={group}
            onChange={updateGroup}
            options={[
              { value: "printable", label: t("printableCharacters") },
              { value: "control", label: t("controlCodeCharts") },
            ]}
          />

          {group === "printable" && (
            <SwitchTrack
              ariaLabel="Character type"
              value={charFilter}
              onChange={updateCharFilter}
              options={[
                { value: "all", label: "All" },
                { value: "digit", label: "0–9" },
                { value: "upper", label: "A–Z" },
                { value: "lower", label: "a–z" },
                { value: "special", label: "SYM" },
              ]}
            />
          )}
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 min-w-[14rem]">
          <div className="relative flex-1 max-w-sm">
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
          <span className="font-mono text-[0.8125rem] text-fg-muted whitespace-nowrap">
            {shownCount} / {totalCount}
          </span>
        </div>
      </ControlDeck>

      <div className="overflow-x-auto overscroll-x-contain bg-bg-readout">
        {group === "printable" ? (
          <table className="w-full border-collapse text-center">
            <thead className="border-b border-border-grid bg-bg-plate">
              <tr>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.glyph")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.decimal")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.hex")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.oct")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.binary")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.html")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  Type
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-grid">
              {filteredPrintable.map((code) => {
                const cat = getCharCategory(code);
                const char = String.fromCharCode(code);
                const hex = formatRadixPadded(code, 16, 2);
                const oct = formatRadixPadded(code, 8, 3);
                const bin = formatBinaryGrouped(code);
                const entity = `&#${code};`;
                const badge = CATEGORY_BADGE[cat];
                return (
                  <tr
                    key={code}
                    className="transition-colors duration-100 hover:bg-bg-plate"
                  >
                    <td className="px-3 py-2 text-[1rem]">
                      <CopyCellButton
                        value={char}
                        display={
                          char === " " ? (
                            <span className="text-fg-muted" title="Space (U+0020)">
                              ␣
                            </span>
                          ) : (
                            <span className="font-semibold text-fg-primary">{char}</span>
                          )
                        }
                        title={char === " " ? `${tc("copy")} Space` : `${tc("copy")} ${char}`}
                      />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-secondary tabular-nums">
                      <CopyCellButton value={String(code)} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-primary tabular-nums">
                      <CopyCellButton value={`0x${hex}`} display={hex} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-secondary tabular-nums">
                      <CopyCellButton value={oct} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-secondary tabular-nums whitespace-nowrap">
                      <CopyCellButton value={code.toString(2).padStart(8, "0")} display={bin} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem]">
                      <CopyCellButton
                        value={entity}
                        className="text-signal-accent"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </td>
                  </tr>
                );
              })}
              {filteredPrintable.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[0.875rem] text-fg-muted">
                    <div className="flex flex-col items-center gap-2">
                      <span>{tc("noData")}</span>
                      <MicroButton
                        onClick={() => {
                          setSearch("");
                          setCharFilter("all");
                        }}
                      >
                        {tc("reset")}
                      </MicroButton>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse text-center">
            <thead className="border-b border-border-grid bg-bg-plate">
              <tr>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.decimal")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.hex")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.oct")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.binary")}
                </th>
                <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.abbr")}
                </th>
                <th className="px-3 py-2 text-left text-[0.8125rem] font-medium text-fg-muted">
                  {t("tableHeaders.desc")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-grid">
              {filteredControl.map((item) => {
                const hex = formatRadixPadded(item.code, 16, 2);
                const oct = formatRadixPadded(item.code, 8, 3);
                const bin = formatBinaryGrouped(item.code);
                return (
                  <tr
                    key={item.code}
                    className="transition-colors duration-100 hover:bg-bg-plate"
                  >
                    <td className="px-3 py-2 text-[0.875rem] text-fg-secondary tabular-nums">
                      <CopyCellButton value={String(item.code)} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-primary tabular-nums">
                      <CopyCellButton value={`0x${hex}`} display={hex} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-secondary tabular-nums">
                      <CopyCellButton value={oct} />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem] text-fg-secondary tabular-nums whitespace-nowrap">
                      <CopyCellButton
                        value={item.code.toString(2).padStart(8, "0")}
                        display={bin}
                      />
                    </td>
                    <td className="px-3 py-2 text-[0.875rem]">
                      <CopyCellButton
                        value={item.abbr}
                        display={
                          item.popular ? (
                            <Badge variant="warning">{item.abbr}</Badge>
                          ) : (
                            <span className="font-medium text-fg-primary">{item.abbr}</span>
                          )
                        }
                      />
                    </td>
                    <td className="px-3 py-2 text-left text-[0.875rem] text-fg-secondary">
                      {item.desc}
                    </td>
                  </tr>
                );
              })}
              {filteredControl.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[0.875rem] text-fg-muted">
                    <div className="flex flex-col items-center gap-2">
                      <span>{tc("noData")}</span>
                      <MicroButton onClick={() => setSearch("")}>{tc("reset")}</MicroButton>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </WorkbenchFrame>
  );
}

export default function AsciiPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <section>
          <AsciiTableWorkbench />
        </section>
        <RelatedTools currentTool="ascii" />
        <DescriptionSection namespace="ascii" />
      </div>
    </Layout>
  );
}
