import { useState, useEffect, useSyncExternalStore } from "react";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  Search,
  Sun,
  Moon,
  ClipboardX,
  Maximize,
  MoreHorizontal,
} from "lucide-react";
import { useTranslations } from "use-intl";
import { usePathname } from "../i18n/navigation";
import { useSearchShortcut } from "../hooks/use-search-shortcut";
import { useTheme } from "../libs/theme";
import { useFullscreen } from "../hooks/use-fullscreen";
import { showToast } from "../libs/toast";
import ToolsDrawer from "./tools-drawer";

export type HeaderPosition = "sticky" | "none" | "hidden";

export default function Header({ position }: { position: HeaderPosition }) {
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations("common");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const fullscreen = useFullscreen();
  const shortcut = useSearchShortcut();
  const path = usePathname();
  const clipboardSupported = useSyncExternalStore(
    () => () => {},
    () => !!navigator.clipboard,
    () => false,
  );

  useEffect(() => {
    if (path === "/" || position === "hidden") return;
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDrawerOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [path, position]);

  async function clearClipboard() {
    try {
      await navigator.clipboard.writeText("");
      showToast(t("clearedClipboard"), "success");
    } catch {
      showToast(t("clipboardClearFailed"), "danger");
    }
  }

  if (position === "hidden") return null;

  const menuItem =
    "flex w-full items-center gap-3 rounded px-3 py-2 text-left text-sm data-focus:bg-bg-elevated";
  return (
    <nav
      className={`${position === "sticky" ? "sticky top-0 z-40" : "relative z-40"} border-b border-border-default bg-bg-base`}
      aria-label={t("nav.mainNavigation")}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 md:px-8">
        <a
          href="/"
          className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-fg-primary"
        >
          <img src="/favicon.svg" alt="" width={26} height={26} />
          {t("nav.brand")}
        </a>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            aria-label={t("nav.tools")}
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-10 items-center gap-2 rounded-md border border-border-default bg-bg-surface px-3 text-sm font-medium hover:border-accent-cyan"
          >
            <Search size={15} />
            {t("nav.tools")}
            {path !== "/" && (
              <kbd
                aria-hidden="true"
                className="hidden text-xs text-fg-muted sm:inline"
              >
                {shortcut}
              </kbd>
            )}
          </button>
          <Menu>
            <MenuButton
              aria-label={t("nav.options")}
              className="flex size-10 items-center justify-center rounded-md hover:bg-bg-elevated"
            >
              <MoreHorizontal size={20} />
            </MenuButton>
            <MenuItems
              anchor="bottom end"
              className="z-50 min-w-48 rounded-lg border border-border-default bg-bg-surface p-1 text-fg-primary shadow-lg"
            >
              <MenuItem>
                <button
                  type="button"
                  className={menuItem}
                  onClick={toggleTheme}
                >
                  {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                  {t(
                    theme === "dark" ? "nav.switchToLight" : "nav.switchToDark",
                  )}
                </button>
              </MenuItem>
              {fullscreen.isSupported && (
                <MenuItem>
                  <button
                    type="button"
                    className={menuItem}
                    onClick={fullscreen.toggle}
                  >
                    <Maximize size={16} />
                    {t("nav.fullscreen")}
                  </button>
                </MenuItem>
              )}
              {clipboardSupported && (
                <MenuItem>
                  <button
                    type="button"
                    className={menuItem}
                    onClick={clearClipboard}
                  >
                    <ClipboardX size={16} />
                    {t("nav.clearClipboard")}
                  </button>
                </MenuItem>
              )}
            </MenuItems>
          </Menu>
        </div>
      </div>
      {drawerOpen && <ToolsDrawer open onClose={() => setDrawerOpen(false)} />}
    </nav>
  );
}
