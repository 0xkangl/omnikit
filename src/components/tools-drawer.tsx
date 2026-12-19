import { useState, useEffect, useRef, useId, type KeyboardEvent } from "react";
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
import { ProductLink } from "./products";
import { searchProducts } from "../libs/products";
import { searchTools } from "../libs/tools-search";
import { useRecentTools } from "../hooks/use-recent-tools";

export default function ToolsDrawer({
  id,
  open,
  onClose,
}: {
  id?: string;
  open: boolean;
  onClose: () => void;
}) {
  const path = usePathname();
  const t = useTranslations("common");
  const tTools = useTranslations("tools");
  const { recentTools, trackUsage } = useRecentTools();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const listId = useId();

  const cardMap = getToolCardMap(tTools);
  const searching = !!query.trim();
  const results = searchTools(query, Array.from(cardMap.values()));
  const groups = searching
    ? [{ name: t("nav.tools"), tools: results }]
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
  const products = searchProducts(query);
  const tools = groups.flatMap((group) => group.tools);
  const items = [...tools, ...products];
  const selected = items.length > 0 ? Math.min(index, items.length - 1) : -1;
  const activeId = selected >= 0 ? `${listId}-${selected}` : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    }
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);

    // Safari fallback for light-dismiss when native closedby="any" is unavailable.
    let cleanupOutside: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupOutside = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupOutside?.();
      if (dialog.open) dialog.close();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (activeId) {
      document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeId]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || !items.length) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next =
        event.key === "ArrowDown" ? selected + 1 : (selected <= 0 ? items.length : selected) - 1;
      setIndex((next + items.length) % items.length);
    } else if (event.key === "Enter" && activeId) {
      event.preventDefault();
      document.getElementById(activeId)?.click();
    }
  }

  function renderRow(tool: ToolCard, position: number) {
    const Icon = tool.icon;
    const isSelected = position === selected;
    const isCurrent = path === tool.path;
    return (
      <a
        role="option"
        tabIndex={-1}
        aria-selected={isSelected}
        key={`${tool.key}-${position}`}
        id={`${listId}-${position}`}
        href={tool.path}
        aria-current={isCurrent ? "page" : undefined}
        onClick={() => trackUsage(tool.key)}
        onMouseEnter={() => setIndex(position)}
        className={`flex min-h-[2.375rem] items-center gap-3 border-b border-border-grid border-l-2 px-3 py-1.5 text-[0.875rem] transition-[background-color,border-color] duration-75 ${
          isSelected
            ? "border-l-signal-accent bg-bg-readout text-fg-primary font-medium"
            : "border-l-transparent text-fg-primary hover:bg-bg-readout"
        }`}
      >
        <Icon size={15} aria-hidden="true" className="shrink-0 text-fg-muted" />
        <span className="flex-1 truncate">{tool.title}</span>
        <code
          className={`shrink-0 font-mono text-[0.8125rem] text-fg-muted ${searching ? "hidden sm:inline" : ""}`}
        >
          {tool.sample}
        </code>
        {isSelected && (
          <CornerDownLeft size={13} aria-hidden="true" className="shrink-0 text-signal-accent" />
        )}
      </a>
    );
  }

  let offset = 0;

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={titleId}
      className="command-dialog"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="flex items-center justify-between border-b border-border-grid bg-bg-rail px-3.5 py-2">
        <h1 id={titleId} className="text-[0.8125rem] font-semibold text-fg-secondary">
          {t("nav.directory")}
        </h1>
        <div className="flex items-center gap-2">
          <kbd className="keycap" aria-hidden="true">
            Esc
          </kbd>
          <button
            type="button"
            className="grid h-7 w-7 place-items-center rounded-[2px] text-fg-secondary transition-colors duration-100 hover:bg-bg-plate hover:text-fg-primary cursor-pointer"
            aria-label={t("close")}
            onClick={() => dialogRef.current?.close()}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2.5 border-b border-border-grid bg-bg-readout px-3.5 py-2.5 buffer-well">
        <Search size={15} aria-hidden="true" className="shrink-0 text-signal-accent" />
        <input
          ref={inputRef}
          autoFocus
          role="combobox"
          aria-expanded={true}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-label={t("searchTools")}
          className="min-w-0 flex-1 bg-transparent text-[0.9375rem] text-fg-primary placeholder:text-fg-muted outline-none"
          placeholder={t("nav.searchTools")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      <div
        id={listId}
        role="listbox"
        aria-label={t("nav.directory")}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-bg-plate scrollbar-thin"
      >
        {groups.map((group) => {
          if (!group.tools.length) return null;
          const start = offset;
          offset += group.tools.length;
          return (
            <div
              key={group.name || "results"}
              role="group"
              aria-label={group.name || t("nav.tools")}
            >
              {group.name && (
                <div className="border-b border-border-grid bg-bg-rail px-3.5 py-1.5 text-[0.8125rem] font-semibold text-fg-secondary">
                  {group.name}
                </div>
              )}
              {group.tools.map((tool, i) => renderRow(tool, start + i))}
            </div>
          );
        })}
        {products.length > 0 && (
          <div role="group" aria-label={t("products.menu")}>
            <div className="border-b border-border-grid bg-bg-rail px-3.5 py-1.5 text-[0.8125rem] font-semibold text-fg-secondary">
              {t("products.menu")}
            </div>
            {products.map((product, i) => (
              <ProductLink
                key={product.key}
                product={product}
                id={`${listId}-${tools.length + i}`}
                selected={selected === tools.length + i}
                onMouseEnter={() => setIndex(tools.length + i)}
              />
            ))}
          </div>
        )}
        {!items.length && (
          <p role="status" className="px-4 py-8 text-center text-[0.875rem] text-fg-muted">
            {t("nav.noMatchingTools")}
          </p>
        )}
      </div>
    </dialog>
  );
}
