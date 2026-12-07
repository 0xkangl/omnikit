import { useState, useEffect, useSyncExternalStore, useRef } from "react";
import {
  LayoutGrid,
  Sun,
  Moon,
  ClipboardX,
  Maximize,
  Minimize,
  GripVertical,
  ShieldCheck,
} from "lucide-react";
import { useTheme } from "../libs/theme";
import { useTranslations } from "use-intl";
import { useFullscreen } from "../hooks/use-fullscreen";
import { useDraggable } from "../hooks/use-draggable";
import { showToast } from "../libs/toast";
import { STORAGE_KEYS } from "../libs/storage-keys";
import { useOnboarding } from "../hooks/use-onboarding";
import { useRecentTools } from "../hooks/use-recent-tools";
import { OnboardingPopover } from "./ui/onboarding-popover";
import ToolsDrawer from "./tools-drawer";

// 测量前按四个按钮、拖动手柄和两侧边框估算宽度。
const TOOLBAR_WIDTH = 210;

export default function FloatingToolbar() {
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations("common");
  const [flipping, setFlipping] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const fullscreen = useFullscreen();
  const [clipAnimating, setClipAnimating] = useState(false);
  const isClipboardSupported = useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== "undefined" && !!navigator.clipboard,
    () => false,
  );
  const clipboardBtnRef = useRef<HTMLButtonElement>(null);
  const { shouldShow: notGuided, dismiss } = useOnboarding(
    STORAGE_KEYS.onboardingClearClipboard,
  );
  const { recentTools } = useRecentTools();
  const shouldShowOnboarding =
    notGuided && recentTools.length > 0 && isClipboardSupported;

  const defaultPosition =
    typeof window !== "undefined"
      ? { x: window.innerWidth - TOOLBAR_WIDTH - 12, y: 12 }
      : { x: 0, y: 0 };

  const { ref, style, handlePointerDown } = useDraggable({
    storageKey: "floatingToolbarPosition",
    defaultPosition,
  });

  const handleClearClipboard = async () => {
    setClipAnimating(true);
    try {
      await navigator.clipboard.writeText("");
      showToast(t("clearedClipboard"), "success");
    } catch {
      showToast(t("clipboardClearFailed"), "danger");
    }
  };

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setDrawerOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      ref={ref}
      style={style}
      onPointerDown={handlePointerDown}
      role="toolbar"
      aria-label={t("floatingToolbar")}
      className="z-[40] flex items-center gap-0 bg-bg-surface/80 backdrop-blur-xl rounded-xl shadow-lg border border-border-default transition-opacity duration-200"
    >
      <div
        className="flex h-[34px] w-[30px] shrink-0 items-center justify-center text-fg-muted hover:text-accent-cyan transition-colors border-r border-border-default cursor-grab"
        aria-hidden="true"
      >
        <GripVertical size={14} />
      </div>

      <button
        type="button"
        className="flex h-[34px] items-center justify-center gap-1.5 border-r border-border-default px-2 text-sm text-fg-primary hover:bg-bg-elevated"
        onClick={() => setDrawerOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
        aria-label={t("nav.tools")}
        title={t("nav.searchToolsHint")}
      >
        <LayoutGrid size={16} />
        {t("nav.tools")}
      </button>
      {drawerOpen && <ToolsDrawer open onClose={() => setDrawerOpen(false)} />}

      {isClipboardSupported && (
        <>
          <button
            ref={clipboardBtnRef}
            type="button"
            className={`flex h-[34px] w-[34px] items-center justify-center text-fg-secondary hover:text-accent-cyan hover:bg-accent-cyan/10 transition-colors border-r border-border-default ${clipAnimating ? "nav-btn-clear" : ""} ${shouldShowOnboarding ? "onboarding-pulse" : ""}`}
            onClick={handleClearClipboard}
            onAnimationEnd={() => setClipAnimating(false)}
            aria-label={t("nav.clearClipboard")}
            title={t("nav.clearClipboard")}
          >
            <ClipboardX size={16} />
          </button>
          <OnboardingPopover
            show={shouldShowOnboarding}
            onDismiss={dismiss}
            targetRef={clipboardBtnRef}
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
          className="flex h-[34px] w-[34px] items-center justify-center text-fg-secondary hover:text-accent-cyan hover:bg-accent-cyan/10 transition-colors border-r border-border-default"
          onClick={() => fullscreen.toggle()}
          aria-label={
            fullscreen.isFullscreen
              ? t("nav.exitFullscreen")
              : t("nav.fullscreen")
          }
          title={
            fullscreen.isFullscreen
              ? t("nav.exitFullscreen")
              : t("nav.fullscreen")
          }
        >
          {fullscreen.isFullscreen ? (
            <Minimize size={16} />
          ) : (
            <Maximize size={16} />
          )}
        </button>
      )}

      <button
        type="button"
        className={`flex h-[34px] w-[34px] items-center justify-center text-fg-secondary hover:text-accent-cyan hover:bg-accent-cyan/10 transition-colors ${flipping ? "nav-btn-flip" : ""}`}
        onClick={() => {
          setFlipping(true);
          toggleTheme();
        }}
        onAnimationEnd={() => setFlipping(false)}
        aria-label={t(
          theme === "dark" ? "nav.switchToLight" : "nav.switchToDark",
        )}
      >
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </div>
  );
}
