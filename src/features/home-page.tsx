import { startTransition, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTranslations } from "use-intl";
import { ArrowUpRight, CornerDownLeft, Search, X } from "lucide-react";
import Layout from "../components/layout";
import { useRecentTools } from "../hooks/use-recent-tools";
import { useSearchShortcut } from "../hooks/use-search-shortcut";
import { STORAGE_KEYS } from "../libs/storage-keys";
import {
  getToolCardMap,
  getToolCardsByKeys,
  QUICK_ACCESS_DEFAULT,
  TOOL_CATEGORIES,
} from "../libs/tools";
import type { ToolCard } from "../libs/tools";
import { searchTools } from "../libs/tools-search";
import "./home-index.css";

type ViewMode = "grouped" | "all";

function ToolRow({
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
  const option = selected !== undefined;
  return (
    <a
      href={tool.path}
      onClick={() => onVisit(tool.key)}
      className="index-row"
      role={option ? "option" : undefined}
      aria-selected={selected}
      id={option ? `home-option-${tool.key}` : undefined}
      tabIndex={option ? -1 : undefined}
    >
      <strong>{tool.title}</strong>
      <code aria-hidden="true">{sample}</code>
      {selected ? (
        <CornerDownLeft size={14} aria-hidden="true" />
      ) : (
        <ArrowUpRight size={14} aria-hidden="true" />
      )}
    </a>
  );
}

export default function HomeClient() {
  const t = useTranslations("tools");
  const home = useTranslations("home");
  const shortcut = useSearchShortcut();
  const { recentTools, trackUsage } = useRecentTools();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [view, setView] = useState<ViewMode>("grouped");
  const input = useRef<HTMLInputElement>(null);
  const cardMap = getToolCardMap(t);
  const tools = Array.from(cardMap.values());
  const searching = Boolean(query.trim());
  const matches = searching ? searchTools(query, tools) : [];
  const current = matches[activeIndex];
  const shortcuts = getToolCardsByKeys(
    recentTools.length ? recentTools.slice(0, 6) : QUICK_ACCESS_DEFAULT,
    cardMap,
  );

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) startTransition(() => setQuery(initialQuery));
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.homeViewMode);
      if (saved === "grouped" || saved === "all")
        startTransition(() => setView(saved));
    } catch {
      /* 浏览器可以禁用本地存储。 */
    }

    function focusSearch(event: globalThis.KeyboardEvent) {
      if (
        document.fullscreenElement ||
        document.querySelector('[role="dialog"][aria-modal="true"]')
      )
        return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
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
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
      return;
    if (event.key === "Escape") {
      clearSearch();
      return;
    }
    if (!current) return;
    if (event.key === "Enter") {
      event.preventDefault();
      trackUsage(current.key);
      window.location.assign(current.path);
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

  function changeView(next: ViewMode) {
    setView(next);
    try {
      localStorage.setItem(STORAGE_KEYS.homeViewMode, next);
    } catch {
      /* 当前标签中的视图选择仍然生效。 */
    }
  }

  function toolRow(tool: ToolCard, selected?: boolean) {
    return (
      <ToolRow
        key={tool.key}
        tool={tool}
        sample={home.raw(`samples.${tool.key}`)}
        selected={selected}
        onVisit={trackUsage}
      />
    );
  }

  const quickLabel = recentTools.length
    ? home("recentlyUsed")
    : home("quickAccess");
  return (
    <Layout headerPosition="sticky">
      <div className="tool-index container mx-auto px-4">
        <h1 className="index-heading">{home("subtitle")}</h1>
        <div className="index-search">
          <Search size={19} aria-hidden="true" />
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
            aria-activedescendant={
              current ? `home-option-${current.key}` : undefined
            }
            onChange={(event) => changeQuery(event.target.value)}
            onKeyDown={handleSearchKey}
          />
          {query && (
            <button
              type="button"
              className="p-2"
              onClick={clearSearch}
              aria-label={home("clearSearch")}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
          {shortcut && <kbd>{shortcut}</kbd>}
        </div>
        {searching ? (
          <section className="index-matches">
            <p className="index-status" role="status">
              {matches.length
                ? home("resultsCount", { count: matches.length })
                : home("noResults", { query })}
            </p>
            <div
              role="listbox"
              id="home-search-results"
              aria-label={home("allTools")}
            >
              {matches.map((tool, index) =>
                toolRow(tool, activeIndex === index),
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="index-quick">
              <h2 id="quick-label">{quickLabel}</h2>
              <nav aria-labelledby="quick-label">
                {shortcuts.map((tool) => (
                  <a
                    key={tool.key}
                    href={tool.path}
                    title={tool.title}
                    onClick={() => trackUsage(tool.key)}
                  >
                    <tool.icon size={14} aria-hidden="true" />
                    {home.has(`quickNames.${tool.key}`)
                      ? home(`quickNames.${tool.key}`)
                      : tool.title}
                  </a>
                ))}
              </nav>
            </section>
            <div className="index-directory-head">
              <h2>{home("allTools")}</h2>
              <div
                className="index-view"
                role="group"
                aria-label={home("viewMode")}
              >
                {(["grouped", "all"] as const).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={view === mode}
                    onClick={() => changeView(mode)}
                  >
                    {home(mode === "grouped" ? "viewGrouped" : "viewAll")}
                  </button>
                ))}
              </div>
            </div>
            {view === "grouped" ? (
              <div className="index-groups">
                {TOOL_CATEGORIES.map((category) => (
                  <section key={category.key} className="index-group">
                    <h3>{t(`categories.${category.key}`)}</h3>
                    {getToolCardsByKeys(category.tools, cardMap).map((tool) =>
                      toolRow(tool),
                    )}
                  </section>
                ))}
              </div>
            ) : (
              <div className="index-flat">
                {tools.map((tool) => toolRow(tool))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
