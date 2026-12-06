// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useHttpClient } from "../use-http-client";
import { DEFAULT_REQUEST_CONFIG } from "../types";

it("includes body transfer time after response headers arrive", async () => {
  let now = 1000;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  vi.stubGlobal("performance", { ...performance, now: () => now, getEntriesByName: () => [] });
  const response = new Response("ok");
  const blob = response.blob.bind(response);
  vi.spyOn(response, "blob").mockImplementation(async () => {
    const content = await blob();
    now = 1450;
    return content;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      now = 1050;
      return response;
    })
  );
  const view = renderHook(() => useHttpClient());
  try {
    await act(async () => {
      await view.result.current.sendRequest({
        ...DEFAULT_REQUEST_CONFIG,
        url: "https://service.example.invalid/",
      });
    });
    expect(view.result.current.response?.timing.total).toBe(450);
  } finally {
    view.unmount();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
