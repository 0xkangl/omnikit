import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { OnboardingPopover } from "./ui/onboarding-popover";
import { useOnboarding } from "../hooks/use-onboarding";
import { STORAGE_KEYS } from "../libs/storage-keys";
import {
  Search,
  Sun,
  Moon,
  ClipboardX,
  Maximize,
  ShieldCheck,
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
  const [clipAnimating, setClipAnimating] = useState(false);
  const [themeAnimating, setThemeAnimating] = useState(false);
  const fullscreen = useFullscreen();
  const shortcut = useSearchShortcut();
  const showTools = usePathname() !== "/";
  const clipboardButton = useRef<HTMLButtonElement>(null);
  const { shouldShow, dismiss } = useOnboarding(
    STORAGE_KEYS.onboardingClearClipboard,
  );
  const themeLabel = t(
    theme === "dark" ? "nav.switchToLight" : "nav.switchToDark",
  );
  const clipboardSupported = useSyncExternalStore(
    () => () => {},
    () => !!navigator.clipboard,
    () => false,
  );

  useEffect(() => {
    if (!showTools || position === "hidden") return;
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDrawerOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showTools, position]);

  async function clearClipboard() {
    setClipAnimating(true);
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
      className={`${position === "sticky" ? "sticky top-0 z-40" : "relative z-40"} border-b border-border-default bg-bg-base`}
      aria-label={t("nav.mainNavigation")}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-2 lg:px-6">
        <a
          href="/"
          className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-fg-primary"
        >
          <img src="/favicon.svg" alt="" width={26} height={26} />
          {t("nav.brand")}
        </a>
        <div className="flex items-center gap-1 sm:gap-2">
          {showTools && (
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
              <kbd
                aria-hidden="true"
                className="hidden text-xs text-fg-muted sm:inline"
              >
                {shortcut}
              </kbd>
            </button>
          )}
          {clipboardSupported && (
            <>
              <button
                ref={clipboardButton}
                type="button"
                className={`nav-shortcut ${clipAnimating ? "nav-btn-clear" : ""}`}
                title={t("nav.clearClipboard")}
                aria-label={t("nav.clearClipboard")}
                onClick={clearClipboard}
                onAnimationEnd={() => setClipAnimating(false)}
              >
                <ClipboardX size={16} />
              </button>
              <OnboardingPopover
                show={shouldShow && !drawerOpen}
                onDismiss={dismiss}
                targetRef={clipboardButton}
                icon={<ShieldCheck size={16} />}
                title={t("onboarding.clearClipboardTitle")}
                description={t("onboarding.clearClipboardDesc")}
                buttonLabel={t("onboarding.gotIt")}
              />
            </>
          )}
          {fullscreen.isSupported && (
            <button
              type="button"
              className="nav-shortcut"
              title={t("nav.fullscreen")}
              aria-label={t("nav.fullscreen")}
              onClick={fullscreen.toggle}
            >
              <Maximize size={16} />
            </button>
          )}
          <button
            type="button"
            className={`nav-shortcut ${themeAnimating ? "nav-btn-flip" : ""}`}
            title={themeLabel}
            aria-label={themeLabel}
            onClick={() => {
              setThemeAnimating(true);
              toggleTheme();
            }}
            onAnimationEnd={() => setThemeAnimating(false)}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
      {showTools && drawerOpen && (
        <ToolsDrawer open onClose={() => setDrawerOpen(false)} />
      )}
    </nav>
  );
}
