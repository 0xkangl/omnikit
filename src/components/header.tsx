import { ProductMenu } from "./products";
import { useState, useEffect, useId, useSyncExternalStore } from "react";
import { Search, Sun, Moon, ClipboardX } from "lucide-react";
import { useTranslations } from "use-intl";
import { usePathname } from "../i18n/navigation";
import { useSearchShortcut } from "../hooks/use-search-shortcut";
import { useTheme } from "../libs/theme";
import { showToast } from "../libs/toast";
import { QUICK_ACCESS_DEFAULT } from "../libs/tools";
import { pathTrim } from "../utils/path";
import BrandMark from "./brand-mark";
import ToolsDrawer from "./tools-drawer";

export type HeaderPosition = "sticky" | "hidden";

const PINNED_SHORT_LABELS: Record<string, string> = {
  json: "JSON",
  base64: "Base64",
  password: "Password",
  jwt: "JWT",
  diff: "Diff",
  uuid: "UUID",
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export default function Header({ position = "sticky" }: { position?: HeaderPosition }) {
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations("common");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const shortcut = useSearchShortcut();
  const pathname = pathTrim(usePathname());
  const showTools = pathname !== "/";
  const dialogId = useId();

  const themeLabel = t(
    theme === "dark" ? "nav.switchToLight" : "nav.switchToDark",
  );
  const clipboardSupported = useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== "undefined" && !!navigator.clipboard,
    () => false,
  );

  useEffect(() => {
    if (!showTools || position === "hidden") return;
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDrawerOpen(true);
      } else if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        event.preventDefault();
        setDrawerOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showTools, position]);

  async function clearClipboard() {
    try {
      await navigator.clipboard.writeText("");
      showToast(t("clearedClipboard"), "success");
    } catch {
      showToast(t("clipboardClearFailed"), "danger");
    }
  }

  if (position === "hidden") return null;

  return (
    <nav
      className={`${position === "sticky" ? "sticky top-0 z-40" : "relative z-40"} border-b border-border-grid bg-bg-plate`}
      aria-label={t("nav.mainNavigation")}
    >
      <div className="mx-auto flex min-h-[2.75rem] max-w-7xl items-stretch justify-between">
        <div className="flex min-w-0 items-stretch">
          <a
            href="/"
            className="flex shrink-0 items-center gap-2 border-r border-border-grid px-4 text-[0.9375rem] font-bold tracking-[-0.03em] text-fg-primary transition-colors duration-100 hover:bg-bg-readout"
          >
            <BrandMark size={18} className="shrink-0" />
            {t("nav.brand")}
          </a>
          <ProductMenu />
          <div className="flex items-stretch overflow-x-auto scrollbar-none">
            {QUICK_ACCESS_DEFAULT.map((key) => {
              const href = `/${key}`;
              const active = pathname === href;
              return (
                <a
                  key={key}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center border-r border-border-grid border-t-2 px-3 text-[0.8125rem] whitespace-nowrap transition-[background-color,color] duration-100 ${
                    active
                      ? "border-t-signal-accent bg-bg-readout font-semibold text-fg-primary"
                      : "border-t-transparent font-medium text-fg-secondary hover:bg-bg-readout hover:text-fg-primary"
                  }`}
                >
                  {PINNED_SHORT_LABELS[key] ?? key}
                </a>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 px-3">
          {showTools && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              aria-controls={dialogId}
              aria-label={t("nav.tools")}
              onClick={() => setDrawerOpen(true)}
              className="inline-flex min-h-[1.875rem] items-center gap-2 rounded-[3px] border border-border-grid bg-bg-readout px-2.5 text-[0.8125rem] font-medium text-fg-secondary buffer-well transition-[border-color,color] duration-100 hover:border-border-control hover:text-fg-primary cursor-pointer"
            >
              <Search size={14} aria-hidden="true" />
              <span className="hidden sm:inline">{t("nav.tools")}</span>
              {shortcut && (
                <kbd aria-hidden="true" className="keycap hidden sm:inline-flex">
                  {shortcut}
                </kbd>
              )}
            </button>
          )}
          {clipboardSupported && (
            <button
              type="button"
              className="grid h-8 w-8 place-items-center rounded-[3px] border border-transparent text-fg-secondary transition-[background-color,border-color,color] duration-100 hover:border-border-grid hover:bg-bg-rail hover:text-fg-primary cursor-pointer"
              title={t("nav.clearClipboard")}
              aria-label={t("nav.clearClipboard")}
              onClick={clearClipboard}
            >
              <ClipboardX size={15} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="grid h-8 w-8 place-items-center rounded-[3px] border border-transparent text-fg-secondary transition-[background-color,border-color,color] duration-100 hover:border-border-grid hover:bg-bg-rail hover:text-fg-primary cursor-pointer"
            title={themeLabel}
            aria-label={themeLabel}
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <Sun size={15} aria-hidden="true" />
            ) : (
              <Moon size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {showTools && drawerOpen && (
        <ToolsDrawer
          id={dialogId}
          open
          onClose={() => setDrawerOpen(false)}
        />
      )}
    </nav>
  );
}
