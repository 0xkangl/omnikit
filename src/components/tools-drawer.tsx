import { useState, useEffect, useRef, useId, type KeyboardEvent } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Search, X, CornerDownLeft } from "lucide-react";
import { useTranslations } from "use-intl";
import { usePathname } from "../i18n/navigation";
import {
  getToolCardMap,
  getToolCardsByKeys,
  TOOL_CATEGORIES,
  QUICK_ACCESS_DEFAULT,
  type ToolCard,
} from "../libs/tools";
import { searchTools } from "../libs/tools-search";
import { useRecentTools } from "../hooks/use-recent-tools";

export default function ToolsDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const path = usePathname();
  const t = useTranslations("common");
  const tTools = useTranslations("tools");
  const { recentTools, trackUsage } = useRecentTools();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const cardMap = getToolCardMap(tTools);
  const searching = !!query.trim();
  const results = searchTools(query, Array.from(cardMap.values()));
  const groups = searching
    ? [{ name: "", tools: results }]
    : [
        {
          name: t(recentTools.length ? "nav.recentTools" : "nav.quickAccess"),
          tools: getToolCardsByKeys(
            recentTools.length ? recentTools.slice(0, 6) : QUICK_ACCESS_DEFAULT,
            cardMap,
          ),
        },
        ...TOOL_CATEGORIES.map((category) => ({
          name: tTools(`categories.${category.key}`),
          tools: getToolCardsByKeys(category.tools, cardMap),
        })),
      ];
  const items = groups.flatMap((group) => group.tools);
  const selected = searching && items.length > 0 && index < 0 ? 0 : index;
  const activeId =
    selected >= 0 && selected < items.length
      ? `${listId}-${selected}`
      : undefined;

  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (
      event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229 ||
      !items.length
    )
      return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next =
        event.key === "ArrowDown"
          ? selected + 1
          : (selected < 0 ? 0 : selected) - 1;
      setIndex((next + items.length) % items.length);
    } else if (event.key === "Enter" && activeId) {
      event.preventDefault();
      document.getElementById(activeId)?.click();
    }
  }

  function row(tool: ToolCard, position: number) {
    const Icon = tool.icon;
    return (
      <a
        role="option"
        tabIndex={-1}
        aria-selected={position === selected}
        key={tool.key}
        id={`${listId}-${position}`}
        href={tool.path}
        aria-current={path === tool.path ? "page" : undefined}
        onClick={() => trackUsage(tool.key)}
        className={`flex min-h-11 items-center gap-3 border-b border-border-subtle px-3 text-sm hover:bg-bg-elevated focus-visible:outline-accent-cyan ${position === selected ? "bg-bg-elevated text-accent-cyan" : "text-fg-primary"}`}
      >
        <Icon size={16} aria-hidden="true" className="shrink-0 text-fg-muted" />
        <span className="flex-1">{tool.title}</span>
        {position === selected && (
          <CornerDownLeft size={14} aria-hidden="true" />
        )}
      </a>
    );
  }

  let offset = 0;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      initialFocus={input}
      className="relative z-[70]"
    >
      <div className="fixed inset-0 bg-black/35" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end justify-end sm:items-stretch">
        <DialogPanel className="flex max-h-[90dvh] w-full flex-col rounded-t-xl border border-border-default bg-bg-surface text-fg-primary sm:max-h-none sm:max-w-md sm:rounded-none">
          <div className="flex items-center justify-between px-5 pt-3">
            <DialogTitle className="font-display text-xl font-semibold">
              {t("nav.tools")}
            </DialogTitle>
            <button
              type="button"
              className="grid size-11 place-items-center"
              aria-label={t("close")}
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
          <div className="mx-5 mb-3 flex items-center gap-2 rounded-md border border-border-default px-3 focus-within:border-accent-cyan">
            <Search size={16} />
            <input
              ref={input}
              data-autofocus
              role="combobox"
              aria-expanded={true}
              aria-controls={listId}
              aria-activedescendant={activeId}
              aria-autocomplete="list"
              aria-label={t("searchTools")}
              className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none"
              placeholder={t("nav.searchTools")}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setIndex(-1);
              }}
              onKeyDown={handleKeyDown}
            />
          </div>
          <div
            id={listId}
            role="listbox"
            aria-label={t("nav.tools")}
            className="min-h-0 overflow-y-auto overscroll-contain px-3 pb-5"
          >
            {groups.map((group) => {
              const start = offset;
              offset += group.tools.length;
              return (
                <div
                  key={group.name}
                  role="group"
                  aria-label={group.name || t("nav.tools")}
                >
                  {group.name && (
                    <h3 className="px-3 pb-1 pt-4 text-sm font-semibold text-fg-secondary">
                      {group.name}
                    </h3>
                  )}
                  {group.tools.map((tool, i) => row(tool, start + i))}
                </div>
              );
            })}
          </div>
          {!items.length && (
            <p role="status" className="px-6 pb-6 text-fg-muted">
              {t("nav.noMatchingTools")}
            </p>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
