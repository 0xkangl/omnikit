import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
  ReactNode,
} from "react";
import { COOKIE_KEYS } from "./storage-keys";

export type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const COOKIE_KEY = COOKIE_KEYS.theme;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function readCookieTheme(): Theme | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_KEY}=(light|dark)`));
  return match ? (match[1] as Theme) : null;
}

function writeCookieTheme(theme: Theme) {
  document.cookie = `${COOKIE_KEY}=${theme};path=/;max-age=${COOKIE_MAX_AGE};samesite=lax`;
}

function clearCookieTheme() {
  document.cookie = `${COOKIE_KEY}=;path=/;max-age=0;samesite=lax`;
}

function getSystemTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readCurrentTheme(): Theme {
  return readCookieTheme() ?? getSystemTheme();
}

function applyTheme(theme: Theme, storedOverride: Theme | null) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", storedOverride ?? "light dark");
  }
}

let listeners: Array<() => void> = [];

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function emit() {
  listeners.forEach((l) => l());
}

function getSnapshot(): Theme {
  return readCurrentTheme();
}

function performToggle(current: Theme) {
  const next: Theme = current === "light" ? "dark" : "light";
  const system = getSystemTheme();
  if (next === system) {
    clearCookieTheme();
    applyTheme(next, null);
  } else {
    writeCookieTheme(next);
    applyTheme(next, next);
  }
  emit();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => "light" as Theme);

  useLayoutEffect(() => {
    applyTheme(theme, readCookieTheme());
  }, [theme]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      if (readCookieTheme()) return;
      applyTheme(e.matches ? "dark" : "light", null);
      emit();
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const toggleTheme = () => performToggle(theme);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  const storeTheme = useSyncExternalStore(subscribe, getSnapshot, () => "light" as Theme);
  if (ctx) return ctx;
  return {
    theme: storeTheme,
    toggleTheme: () => performToggle(storeTheme),
  };
}
