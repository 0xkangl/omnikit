import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { Search, X } from "lucide-react";
import Layout from "../../components/layout";
import { Badge } from "../../components/ui/badge";
import {
  WorkbenchFrame,
  ControlDeck,
  SwitchTrack,
  MicroButton,
  scrollElementBelowHeader,
} from "../../components/workbench";
import { useIsMobile } from "../../hooks/use-is-mobile";
import { getCategory, getStatusCodes } from "../../libs/httpstatus";
import { showToast } from "../../libs/toast";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";

const statusCodes = getStatusCodes();

const CATEGORIES = ["all", "1xx", "2xx", "3xx", "4xx", "5xx", "unofficial"] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

const categoryBadgeVariant: Record<
  string,
  "default" | "success" | "purple" | "warning" | "danger"
> = {
  "1xx": "default",
  "2xx": "success",
  "3xx": "purple",
  "4xx": "warning",
  "5xx": "danger",
  unofficial: "default",
};

const sourceBadgeVariant: Record<string, "default" | "success" | "purple"> = {
  IANA: "default",
  Cloudflare: "purple",
  Nginx: "default",
  IIS: "default",
};

function StatusCodeTable() {
  const t = useTranslations("httpstatus");
  const tc = useTranslations("common");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [expandedCode, setExpandedCode] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  function updateSearch(next: string) {
    setSearch(next);
    scrollElementBelowHeader(frameRef.current);
  }

  function updateCategory(next: CategoryFilter) {
    setCategory(next);
    scrollElementBelowHeader(frameRef.current);
  }

  const byCategory =
    category === "all" ? statusCodes : statusCodes.filter((c) => getCategory(c) === category);

  const q = search.trim().toLowerCase();
  const filtered = !q
    ? byCategory
    : byCategory.filter(
        (c) =>
          c.code.toString().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          t(`codes.${c.code}.description`).toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      showToast(tc("copied"), "success", 2000);
    } catch {
      showToast(tc("copyFailed"), "danger", 2000);
    }
  }

  function handleRowHover(code: number, hasDetails: boolean) {
    if (!isMobile && hasDetails) {
      setExpandedCode(code);
    }
  }

  function handleRowLeave() {
    if (!isMobile) {
      setExpandedCode(null);
    }
  }

  function handleRowClick(code: number, hasDetails: boolean) {
    if (hasDetails) {
      setExpandedCode(expandedCode === code ? null : code);
    }
  }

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

        <div className="flex flex-wrap items-center gap-2">
          <SwitchTrack
            ariaLabel={t("categories.all")}
            value={category}
            onChange={updateCategory}
            options={CATEGORIES.map((cat) => ({
              value: cat,
              label: t(`categories.${cat}`),
            }))}
          />
          <span className="font-mono text-[0.8125rem] text-fg-muted whitespace-nowrap">
            {filtered.length} / {statusCodes.length}
          </span>
        </div>
      </ControlDeck>

      <div className="overflow-x-auto overscroll-x-contain bg-bg-readout">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border-grid bg-bg-plate">
            <tr>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted whitespace-nowrap">
                {t("tableHeaders.code")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted whitespace-nowrap">
                {t("tableHeaders.name")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted">
                {t("tableHeaders.description")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted whitespace-nowrap">
                {t("tableHeaders.spec")}
              </th>
              <th className="px-3 py-2 text-[0.8125rem] font-medium text-fg-muted whitespace-nowrap">
                {t("tableHeaders.source")}
              </th>
            </tr>
          </thead>
          {filtered.map((data, idx) => {
            const isLast = idx === filtered.length - 1;
            const cat = getCategory(data);
            const hasDetails = Boolean(data.details);
            const isExpanded = expandedCode === data.code && hasDetails;
            return (
              <tbody key={data.code}>
                <tr
                  tabIndex={hasDetails ? 0 : undefined}
                  aria-expanded={hasDetails ? isExpanded : undefined}
                  onMouseEnter={() => handleRowHover(data.code, hasDetails)}
                  onMouseLeave={handleRowLeave}
                  onClick={() => handleRowClick(data.code, hasDetails)}
                  onFocus={() => {
                    if (hasDetails) setExpandedCode(data.code);
                  }}
                  className={`border-b border-border-grid transition-colors duration-100 hover:bg-bg-plate ${
                    isLast && !isExpanded ? "border-b-0" : ""
                  } ${isExpanded ? "bg-bg-plate" : ""} ${hasDetails ? "cursor-pointer" : ""}`}
                >
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      title={`${tc("copy")} ${data.code}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        void copyCode(String(data.code));
                      }}
                      className="cursor-pointer rounded-[2px] transition-opacity duration-100 hover:opacity-80"
                    >
                      <Badge
                        variant={categoryBadgeVariant[cat]}
                        className={`font-mono ${cat === "unofficial" ? "italic" : ""}`}
                      >
                        {data.code}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-[0.875rem] font-medium text-fg-primary">
                    {data.name}
                  </td>
                  <td className="px-3 py-2.5 text-[0.875rem] text-fg-secondary">
                    {t(`codes.${data.code}.description`)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {data.spec ? (
                      <span className="font-mono text-[0.8125rem] text-fg-secondary">
                        {data.spec}
                      </span>
                    ) : (
                      <span className="text-[0.8125rem] text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Badge variant={sourceBadgeVariant[data.source || "IANA"]}>
                      {data.source || "IANA"}
                    </Badge>
                  </td>
                </tr>
                {isExpanded && data.details && (
                  <tr aria-live="polite" className="border-b border-border-grid bg-bg-plate/70">
                    <td colSpan={5} className="px-4 py-3">
                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <span className="text-[0.8125rem] font-semibold text-fg-primary">
                            {t("detailLabels.usage")}
                          </span>
                          <p className="mt-1 text-[0.875rem] leading-relaxed text-fg-secondary">
                            {t(`codes.${data.code}.details.usage`)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[0.8125rem] font-semibold text-fg-primary">
                            {t("detailLabels.commonCauses")}
                          </span>
                          <ul className="mt-1 list-disc list-inside space-y-0.5">
                            {(t.raw(`codes.${data.code}.details.commonCauses`) as string[]).map(
                              (cause, i) => (
                                <li key={i} className="text-[0.875rem] text-fg-secondary">
                                  {cause}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            );
          })}
          {filtered.length === 0 && (
            <tbody>
              <tr>
                <td colSpan={5} className="py-10 text-center text-[0.875rem] text-fg-muted">
                  <div className="flex flex-col items-center gap-2">
                    <span>{t("noResults")}</span>
                    {(search || category !== "all") && (
                      <MicroButton
                        onClick={() => {
                          setSearch("");
                          setCategory("all");
                        }}
                      >
                        {tc("reset")}
                      </MicroButton>
                    )}
                  </div>
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </WorkbenchFrame>
  );
}

export default function HttpStatusPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <section>
          <StatusCodeTable />
        </section>
        <RelatedTools currentTool="httpstatus" />
        <DescriptionSection namespace="httpstatus" />
      </div>
    </Layout>
  );
}
