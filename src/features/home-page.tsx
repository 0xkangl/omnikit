import { startTransition, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTranslations } from "use-intl";
import { CornerDownLeft, X } from "lucide-react";
import { ProductLink } from "../components/products";
import { OTHER_PRODUCTS, searchProducts } from "../libs/products";
import Layout from "../components/layout";
import { useRecentTools } from "../hooks/use-recent-tools";
import { useSearchShortcut } from "../hooks/use-search-shortcut";
import {
  getToolCardMap,
  getToolCardsByKeys,
  QUICK_ACCESS_DEFAULT,
  TOOL_CATEGORIES,
} from "../libs/tools";
import type { ToolCard } from "../libs/tools";
import { searchTools } from "../libs/tools-search";

function MatrixToolRow({
  tool,
  sample,
  selected,
  onVisit,
}: {
  tool: ToolCard;
  sample: string;
  selected?: boolean;
  onVisit: (key: string) => void;
}) {
  const Icon = tool.icon;
  const option = selected !== undefined;
  return (
    <a
      href={tool.path}
      onClick={() => onVisit(tool.key)}
      role={option ? "option" : undefined}
      aria-selected={selected}
      id={option ? `home-option-${tool.key}` : undefined}
      tabIndex={option ? -1 : undefined}
      className={`group flex min-h-[2.375rem] items-center justify-between gap-2.5 border-b border-border-grid border-l-2 px-3 py-1.5 transition-[background-color,border-color] duration-75 last:border-b-0 ${
        selected
          ? "border-l-signal-accent bg-bg-readout"
          : "border-l-transparent bg-bg-plate hover:border-l-signal-accent hover:bg-bg-readout"
      }`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon size={14} aria-hidden="true" className="shrink-0 text-fg-muted" />
        <span className="truncate text-[0.875rem] font-medium text-fg-primary">{tool.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <code
          aria-hidden="true"
          className={`font-mono text-[0.8125rem] text-fg-muted whitespace-nowrap ${option ? "hidden sm:inline" : ""}`}
        >
          {sample}
        </code>
        {selected && <CornerDownLeft size={13} aria-hidden="true" className="text-signal-accent" />}
      </span>
    </a>
  );
}

export default function HomeClient() {
  const t = useTranslations("tools");
  const common = useTranslations("common");
  const home = useTranslations("home");
  const shortcut = useSearchShortcut();
  const { recentTools, trackUsage } = useRecentTools();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const cardMap = getToolCardMap(t);
  const tools = Array.from(cardMap.values());
  const searching = Boolean(query.trim());
  const toolMatches = searching ? searchTools(query, tools) : [];
  const products = searching ? searchProducts(query) : [];
  const matches = [...toolMatches, ...products];
  const current = matches[activeIndex];
  const recentOrQuick = getToolCardsByKeys(
    recentTools.length ? recentTools.slice(0, 6) : QUICK_ACCESS_DEFAULT,
    cardMap,
  );

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) startTransition(() => setQuery(initialQuery));

    function focusSearch(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      } else if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        document.activeElement !== input.current
      ) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  function changeQuery(value: string) {
    setQuery(value);
    setActiveIndex(0);
  }

  function clearSearch() {
    changeQuery("");
    input.current?.focus();
  }

  function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
      return;
    }
    if (event.key === "Escape") {
      clearSearch();
      return;
    }
    if (!current) return;
    if (event.key === "Enter") {
      event.preventDefault();
      document.getElementById(`home-option-${current.key}`)?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = (activeIndex + direction + matches.length) % matches.length;
      setActiveIndex(next);
      document
        .getElementById(`home-option-${matches[next].key}`)
        ?.scrollIntoView?.({ block: "nearest" });
    }
  }

  const quickLabel = recentTools.length ? home("recentlyUsed") : home("quickAccess");

  return (
    <Layout masthead={null} footerPosition="compact">
      <div className="mx-auto max-w-7xl px-4 pt-5 pb-6">
        <header className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.03em] text-fg-primary sm:text-[1.75rem]">
            {home("subtitle")}
          </h1>
          <p className="font-mono text-[0.8125rem] text-fg-muted">
            {home("lead", { count: tools.length })}
          </p>
        </header>

        <div className="machined-frame">
          <div className="flex min-h-[2.75rem] items-center gap-2.5 border-b border-border-grid bg-bg-readout px-3.5 buffer-well focus-within:ring-1 focus-within:ring-inset focus-within:ring-signal-accent">
            <span
              aria-hidden="true"
              className="font-mono text-[0.875rem] font-semibold text-signal-accent select-none"
            >
              &gt;_
            </span>
            <input
              ref={input}
              role="combobox"
              type="text"
              enterKeyHint="go"
              autoComplete="off"
              value={query}
              aria-label={home("searchPlaceholder")}
              placeholder={home("searchPlaceholder")}
              aria-autocomplete="list"
              aria-controls={searching ? "home-search-results" : undefined}
              aria-expanded={searching}
              aria-activedescendant={current ? `home-option-${current.key}` : undefined}
              onChange={(event) => changeQuery(event.target.value)}
              onKeyDown={handleSearchKey}
              className="min-w-0 flex-1 bg-transparent py-2.5 text-[0.9375rem] text-fg-primary placeholder:text-fg-muted outline-none"
            />
            {query && (
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-[2px] text-fg-secondary transition-colors duration-100 hover:bg-bg-rail hover:text-fg-primary cursor-pointer"
                onClick={clearSearch}
                aria-label={home("clearSearch")}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
            <kbd aria-hidden="true" className="keycap hidden sm:inline-flex">
              /
            </kbd>
            {shortcut && (
              <kbd aria-hidden="true" className="keycap hidden sm:inline-flex">
                {shortcut}
              </kbd>
            )}
          </div>

          {searching ? (
            <section className="bg-bg-plate">
              <p
                role="status"
                className="border-b border-border-grid bg-bg-rail px-3.5 py-1.5 font-mono text-[0.8125rem] text-fg-secondary"
              >
                {matches.length
                  ? home("resultsCount", { count: matches.length })
                  : home("noResults", { query })}
              </p>
              <div role="listbox" id="home-search-results" aria-label={home("allTools")}>
                {toolMatches.length > 0 && (
                  <div role="group" aria-label={common("nav.tools")}>
                    <div className="border-b border-border-grid px-3.5 py-1.5 text-sm font-semibold text-fg-secondary">
                      {common("nav.tools")}
                    </div>
                    {toolMatches.map((tool, index) => (
                      <MatrixToolRow
                        key={tool.key}
                        tool={tool}
                        sample={home.raw(`samples.${tool.key}`)}
                        selected={activeIndex === index}
                        onVisit={trackUsage}
                      />
                    ))}
                  </div>
                )}
                {products.length > 0 && (
                  <div role="group" aria-label={common("products.menu")}>
                    <div className="border-y border-border-grid bg-bg-rail px-3.5 py-1.5 text-sm font-semibold text-fg-secondary">
                      {common("products.menu")}
                    </div>
                    {products.map((product, i) => (
                      <ProductLink
                        key={product.key}
                        product={product}
                        id={`home-option-${product.key}`}
                        selected={activeIndex === toolMatches.length + i}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          ) : (
            <>
              {recentTools.length > 0 && (
                <section
                  aria-labelledby="quick-label"
                  className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-border-grid bg-bg-rail px-3.5 py-2"
                >
                  <h2
                    id="quick-label"
                    className="mr-1 font-mono text-[0.8125rem] font-medium text-fg-muted"
                  >
                    {quickLabel}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {recentOrQuick.map((tool) => (
                      <a
                        key={tool.key}
                        href={tool.path}
                        onClick={() => trackUsage(tool.key)}
                        className="inline-flex min-h-[1.75rem] items-center gap-1.5 rounded-[3px] border border-border-grid bg-bg-plate px-2.5 text-[0.8125rem] font-medium text-fg-primary bevel-cap transition-[border-color] duration-100 hover:border-signal-accent"
                      >
                        <tool.icon size={13} aria-hidden="true" className="text-fg-muted" />
                        {home.has(`quickNames.${tool.key}`)
                          ? home(`quickNames.${tool.key}`)
                          : tool.title}
                      </a>
                    ))}
                  </div>
                </section>
              )}

              <div className="flex flex-wrap gap-px bg-border-grid">
                {TOOL_CATEGORIES.map((category) => {
                  const categoryTools = getToolCardsByKeys(category.tools, cardMap);
                  return (
                    <section
                      key={category.key}
                      className="flex grow basis-full flex-col bg-bg-plate md:basis-[49%] lg:basis-[33%]"
                    >
                      <h2 className="flex items-center justify-between border-b border-border-grid bg-bg-rail px-3.5 py-2 text-[0.8125rem] font-semibold text-fg-secondary">
                        <span>{t(`categories.${category.key}`)}</span>
                        <span className="font-mono text-[0.8125rem] font-normal text-fg-muted">
                          {categoryTools.length}
                        </span>
                      </h2>
                      <div className="flex flex-1 flex-col">
                        {categoryTools.map((tool) => (
                          <MatrixToolRow
                            key={tool.key}
                            tool={tool}
                            sample={home.raw(`samples.${tool.key}`)}
                            onVisit={trackUsage}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
              <section className="border-t border-border-grid">
                <h2 className="bg-bg-rail px-3.5 py-2 text-[0.8125rem] font-semibold text-fg-secondary">
                  {common("products.more")}
                </h2>
                <div className="grid gap-px border-t border-border-grid bg-border-grid md:grid-cols-3">
                  {OTHER_PRODUCTS.map((product) => (
                    <ProductLink key={product.key} product={product} />
                  ))}
                </div>
              </section>
              <aside className="flex flex-wrap justify-between gap-2 border-t border-border-grid bg-bg-rail px-3.5 py-2 font-mono text-[0.8125rem] text-fg-muted">
                <span>{home("status", { count: tools.length })}</span>
                <span>
                  {home("shortcuts")} / · {shortcut || "Ctrl K"}
                </span>
              </aside>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
