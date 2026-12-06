import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "../storage-keys";
import type { HistoryEntry, RequestConfig, ResponseData } from "./types";

const MAX_SESSION_HISTORY = 50;
const CHANGE_EVENT = "httpclient-history-change";
const EMPTY: HistoryEntry[] = [];
let sessionFallback: HistoryEntry[] | undefined;
let cachedSessionRaw: string | null = null;
let cachedSession: HistoryEntry[] = EMPTY;
let cachedSavedRaw = new Map<string, string>();
let cachedSaved: HistoryEntry[] = EMPTY;

function savedKeys(): string[] {
  return Object.keys(localStorage).filter((key) =>
    key.startsWith(STORAGE_KEYS.httpclientSavedHistoryPrefix)
  );
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function emitChange() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function emptySnapshot(): HistoryEntry[] {
  return EMPTY;
}

function getSessionSnapshot(): HistoryEntry[] {
  if (sessionFallback) return sessionFallback;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.httpclientSessionHistory);
    if (raw !== cachedSessionRaw) {
      cachedSession = raw ? parseHistory(raw) : EMPTY;
      cachedSessionRaw = raw;
    }
    return cachedSession;
  } catch {
    return EMPTY;
  }
}

function getSavedSnapshot(): HistoryEntry[] {
  try {
    const currentRaw = new Map<string, string>();
    for (const key of savedKeys()) {
      const value = localStorage.getItem(key);
      if (value !== null) currentRaw.set(key, value);
    }
    if (
      currentRaw.size === cachedSavedRaw.size &&
      [...currentRaw].every(([key, value]) => cachedSavedRaw.get(key) === value)
    ) {
      return cachedSaved;
    }
    cachedSavedRaw = currentRaw;
    cachedSaved = [...currentRaw.values()].flatMap((raw) => {
      try {
        const entry = JSON.parse(raw) as HistoryEntry;
        return readHistoryEntry(entry);
      } catch {
        return [];
      }
    });
    return cachedSaved;
  } catch {
    return EMPTY;
  }
}

function hasLegacyHistory(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.httpclientHistory) !== null;
  } catch {
    return false;
  }
}

function getServerHasLegacyHistory(): boolean {
  return false;
}

function readHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  if (typeof entry?.id !== "string" || typeof entry.request?.url !== "string") return [];
  const request: RequestConfig & { useProxy?: unknown } = { ...entry.request };
  delete request.useProxy;
  return [{ ...entry, request }];
}

function parseHistory(raw: string): HistoryEntry[] {
  try {
    const entries = JSON.parse(raw) as HistoryEntry[];
    return Array.isArray(entries) ? entries.flatMap(readHistoryEntry) : EMPTY;
  } catch {
    return [];
  }
}

function writeSessionHistory(entries: HistoryEntry[]) {
  const raw = JSON.stringify(entries);
  try {
    if (entries.length > 0) {
      sessionStorage.setItem(STORAGE_KEYS.httpclientSessionHistory, raw);
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.httpclientSessionHistory);
    }
    sessionFallback = undefined;
    return true;
  } catch {
    sessionFallback = entries;
    return false;
  }
}

export function recordHistoryEntry(cfg: RequestConfig, response: ResponseData): void {
  const entry: HistoryEntry = {
    id: crypto.randomUUID(),
    request: cfg,
    responseStatus: response.status,
    responseStatusText: response.statusText,
    createdAt: Date.now(),
  };
  writeSessionHistory([entry, ...getSessionSnapshot()].slice(0, MAX_SESSION_HISTORY));
  emitChange();
}

function setHistoryEntrySaved(entry: HistoryEntry, saved: boolean): boolean {
  const key = STORAGE_KEYS.httpclientSavedHistoryPrefix + entry.id;
  try {
    if (saved) {
      localStorage.setItem(key, JSON.stringify(entry));
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    return false;
  }
  emitChange();
  return true;
}

function clearLegacyHistory(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEYS.httpclientHistory);
  } catch {
    return false;
  }
  emitChange();
  return true;
}

function clearHistory(): boolean {
  const clearedSession = writeSessionHistory([]);
  let clearedSaved = false;
  try {
    for (const key of savedKeys()) localStorage.removeItem(key);
    clearedSaved = true;
  } catch {
    // Publish any deletions that succeeded before storage became unavailable.
  }
  emitChange();
  return clearedSession && clearedSaved;
}

export function useRequestHistory() {
  const session = useSyncExternalStore(subscribe, getSessionSnapshot, emptySnapshot);
  const saved = useSyncExternalStore(subscribe, getSavedSnapshot, emptySnapshot);
  const savedIds = new Set(saved.map((entry) => entry.id));
  const sessionIds = new Set(session.map((entry) => entry.id));
  const history = [...session, ...saved.filter((entry) => !sessionIds.has(entry.id))].sort(
    (a, b) => b.createdAt - a.createdAt
  );

  return {
    history,
    savedHistoryIds: savedIds,
    hasLegacyHistory: useSyncExternalStore(subscribe, hasLegacyHistory, getServerHasLegacyHistory),
    setHistoryEntrySaved,
    clearLegacyHistory,
    clearHistory,
  };
}
