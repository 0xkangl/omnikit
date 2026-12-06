// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "../../storage-keys";
import { DEFAULT_REQUEST_CONFIG } from "../types";
import { useHttpClient } from "../use-http-client";

const request = {
  ...DEFAULT_REQUEST_CONFIG,
  url: "https://service.example.invalid/?key=example",
  authType: "bearer" as const,
  bearerToken: "example-token",
  bodyContent: "example-body",
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal("fetch", async () => new Response("ok"));
  vi.stubGlobal("performance", { now: () => 0, getEntriesByName: () => [] });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps the complete request in the tab session without writing local storage", async () => {
  const view = renderHook(() => useHttpClient());

  await act(() => view.result.current.sendRequest(request));

  expect(view.result.current.history[0].request).toEqual(request);
  expect(localStorage.length).toBe(0);
  view.unmount();
  expect(renderHook(() => useHttpClient()).result.current.history[0].request).toEqual(request);
});

it("persists only the chosen entry and allows removing the saved copy", async () => {
  const { result } = renderHook(() => useHttpClient());
  await act(() => result.current.sendRequest(request));
  await act(() => result.current.sendRequest({ ...request, bearerToken: "session-only-token" }));

  const entry = result.current.history[1];
  act(() => {
    result.current.setHistoryEntrySaved(entry, true);
  });
  sessionStorage.clear();
  const next = renderHook(() => useHttpClient());
  expect(next.result.current.history.map((item) => item.request)).toEqual([request]);

  act(() => {
    next.result.current.setHistoryEntrySaved(entry, false);
  });
  expect(renderHook(() => useHttpClient()).result.current.history).toEqual([]);
});

it("does not restore legacy persistent entries and can delete their old storage", () => {
  localStorage.setItem(STORAGE_KEYS.httpclientHistory, JSON.stringify([{ request }]));
  const { result } = renderHook(() => useHttpClient());

  expect(result.current.history).toEqual([]);
  expect(result.current.hasLegacyHistory).toBe(true);
  act(() => {
    result.current.clearLegacyHistory();
  });
  expect(localStorage.getItem(STORAGE_KEYS.httpclientHistory)).toBeNull();
  expect(result.current.hasLegacyHistory).toBe(false);
});

it("reports a failed explicit save while keeping the session entry", async () => {
  const { result } = renderHook(() => useHttpClient());
  await act(() => result.current.sendRequest(request));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Storage is full", "QuotaExceededError");
  });

  expect(result.current.setHistoryEntrySaved(result.current.history[0], true)).toBe(false);
  expect(result.current.history[0].request).toEqual(request);
  expect(localStorage.length).toBe(0);
});

it.each(["session", "saved"])("replays %s history with a retired proxy flag directly", async (kind) => {
  const entry = { id: "old", request: { ...request, useProxy: true }, createdAt: 1,
    responseStatus: 200, responseStatusText: "OK" };
  if (kind === "session") {
    sessionStorage.setItem(STORAGE_KEYS.httpclientSessionHistory, JSON.stringify([entry]));
  } else {
    localStorage.setItem(STORAGE_KEYS.httpclientSavedHistoryPrefix + entry.id, JSON.stringify(entry));
  }
  const fetchRequest = vi.fn(async () => new Response("ok"));
  vi.stubGlobal("fetch", fetchRequest);
  const { result } = renderHook(() => useHttpClient());
  await act(() => result.current.sendRequest(result.current.history[0].request));
  expect(fetchRequest).toHaveBeenCalledTimes(1);
  const [destination] = vi.mocked(fetch).mock.calls[0];
  expect(new Request(destination).url).toBe(request.url);
});
