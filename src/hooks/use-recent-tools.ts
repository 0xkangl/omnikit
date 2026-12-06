import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "../libs/storage-keys";

const MAX_RECENT_TOOLS = 10;
const EMPTY: string[] = [];

let cachedSnapshot: string[] = EMPTY;
let cachedRaw: string | null = null;

function getSnapshot(): string[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEYS.recentTools);
  } catch {
    return cachedSnapshot;
  }
  if (raw === cachedRaw) return cachedSnapshot;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const keys = Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === "string")
      : [];
    cachedSnapshot = [
      ...new Set(keys.map((key) => (key === "token-counter" ? "tokencounter" : key))),
    ].slice(0, MAX_RECENT_TOOLS);
  } catch {
    cachedSnapshot = EMPTY;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): string[] {
  return EMPTY;
}

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function emitChange() {
  for (const cb of listeners) cb();
}

export function useRecentTools() {
  const recentTools = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function trackUsage(toolKey: string) {
    const updated = [toolKey, ...getSnapshot().filter((key) => key !== toolKey)].slice(
      0,
      MAX_RECENT_TOOLS
    );
    const raw = JSON.stringify(updated);
    try {
      localStorage.setItem(STORAGE_KEYS.recentTools, raw);
      cachedRaw = raw;
    } catch {
      // The in-memory snapshot still works when persistence is unavailable.
    }
    cachedSnapshot = updated;
    emitChange();
  }

  return { recentTools, trackUsage };
}
