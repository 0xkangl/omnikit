import { useSyncExternalStore, useEffect } from "react";

interface UseFullscreenReturn {
  isFullscreen: boolean;
  toggle: () => void;
  isSupported: boolean;
  requestFullscreen: () => void;
}

function subscribe(callback: () => void) {
  const handler = () => {
    try {
      if (document.fullscreenElement) {
        sessionStorage.setItem("omnikit-fullscreen", "true");
      } else {
        sessionStorage.removeItem("omnikit-fullscreen");
      }
    } catch {
      // Fullscreen works even when the browser disallows session storage.
    }
    callback();
  };
  document.addEventListener("fullscreenchange", handler);
  return () => document.removeEventListener("fullscreenchange", handler);
}

function getFullscreen() {
  return !!document.fullscreenElement;
}

function requestFullscreen() {
  if (document.fullscreenEnabled && !document.fullscreenElement) {
    void document.documentElement.requestFullscreen().catch(() => {});
  }
}

export function useFullscreen(): UseFullscreenReturn {
  const isFullscreen = useSyncExternalStore(subscribe, getFullscreen, () => false);

  const isSupported = useSyncExternalStore(
    () => () => {},
    () => typeof document !== "undefined" && !!document.fullscreenEnabled,
    () => false
  );

  useEffect(() => {
    try {
      if (!document.fullscreenElement && sessionStorage.getItem("omnikit-fullscreen") === "true") {
        requestFullscreen();
      }
    } catch {
      // No saved preference available.
    }
  }, []);

  const toggle = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      requestFullscreen();
    }
  };

  return { isFullscreen, toggle, isSupported, requestFullscreen };
}
