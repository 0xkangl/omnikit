import { useState, useCallback } from "react";
import type { RequestConfig, ResponseData, RequestError, HistoryEntry, TimingInfo } from "./types";
import { DEFAULT_REQUEST_CONFIG } from "./types";
import { recordHistoryEntry, useRequestHistory } from "./request-history";
import { buildRequest, parseResponse } from "./fetch-engine";

function extractTiming(url: string, startTime: number, endTime: number): TimingInfo {
  const total = endTime - startTime;
  const entries = performance.getEntriesByName(url, "resource") as PerformanceResourceTiming[];
  const entry = entries[entries.length - 1];
  if (entry && entry.responseStart > 0) {
    return {
      ttfb: Math.round(entry.responseStart - entry.startTime),
      download: Math.round(entry.responseEnd - entry.responseStart),
      total,
    };
  }
  return { total };
}

function classifyError(err: unknown, startTime: number, timeout: number | null): RequestError {
  const msg = err instanceof Error ? err.message : String(err);
  const isCors =
    err instanceof TypeError ||
    msg.includes("CORS") ||
    msg.includes("NetworkError") ||
    msg.includes("Failed to fetch");
  const isTimeout =
    err instanceof DOMException &&
    err.name === "AbortError" &&
    Date.now() - startTime >= (timeout ?? Infinity) - 500;

  return {
    message: isTimeout ? "timeout" : isCors ? "cors" : msg,
    isCors,
    isTimeout,
    timestamp: Date.now(),
  };
}

export function useHttpClient() {
  const [requestConfig, setRequestConfig] = useState<RequestConfig>(DEFAULT_REQUEST_CONFIG);
  const [response, setResponse] = useState<ResponseData | null>(null);
  const [error, setError] = useState<RequestError | null>(null);
  const [loading, setLoading] = useState(false);
  const history = useRequestHistory();
  const [timeout, setTimeoutValue] = useState<number | null>(30000);

  const sendRequest = useCallback(
    async (config?: RequestConfig) => {
      const cfg = config ?? requestConfig;
      if (!cfg.url.trim()) return;

      setLoading(true);
      setError(null);
      setResponse(null);

      const startTime = Date.now();

      try {
        const { request } = buildRequest(cfg, timeout);
        const fetchResponse = await fetch(request, { cache: "no-store" });
        let parsed = await parseResponse(fetchResponse, startTime);
        const timing = extractTiming(request.url, startTime, Date.now());
        parsed = { ...parsed, timing };

        setResponse(parsed);
        recordHistoryEntry(cfg, parsed);
      } catch (err: unknown) {
        setError(classifyError(err, startTime, timeout));
      } finally {
        setLoading(false);
      }
    },
    [requestConfig, timeout]
  );

  const restoreFromHistory = useCallback((entry: HistoryEntry) => {
    setRequestConfig(entry.request);
    setResponse(null);
    setError(null);
  }, []);

  return {
    requestConfig,
    setRequestConfig,
    response,
    error,
    loading,
    ...history,
    timeout,
    setTimeoutValue,
    sendRequest,
    restoreFromHistory,
  };
}
