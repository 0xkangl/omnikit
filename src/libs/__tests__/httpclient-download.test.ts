// @vitest-environment jsdom
import { cleanup, screen, render } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HttpClientPage from "@/features/httpclient/httpclient-page";
import { DEFAULT_REQUEST_CONFIG, type ResponseData } from "../httpclient/types";

const useHttpClient = vi.hoisted(() => vi.fn());

vi.mock("../httpclient/use-http-client", () => ({ useHttpClient }));
vi.mock("use-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));
vi.mock("../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

afterEach(cleanup);

const response: ResponseData = {
  status: 200,
  statusText: "OK",
  headers: {},
  body: "test response",
  bodyType: "text",
  size: 13,
  timing: { total: 1 },
  cookies: [],
  redirected: false,
  finalUrl: "https://example.com",
  timestamp: 0,
};

function renderResponse(transportResponse: ResponseData) {
  useHttpClient.mockReturnValue({
    requestConfig: DEFAULT_REQUEST_CONFIG,
    response: transportResponse,
    error: null,
    loading: false,
    history: [],
    timeout: null,
  });
  render(createElement(HttpClientPage));
}

describe("HTTP response download", () => {
  it("offers a text download for a text-only response", () => {
    renderResponse(response);
    expect(screen.getByRole("button", { name: "response.saveText" })).toBeDefined();
  });

  it("offers an original download for retained bytes", () => {
    renderResponse({ ...response, downloadBlob: new Blob([response.body]) });
    expect(screen.queryByText("response.proxyTextOnly")).toBeNull();
    expect(screen.getByRole("button", { name: "response.downloadOriginal" })).toBeDefined();
  });
});
