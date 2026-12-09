// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import common from "../../../../public/locales/en/common.json";
import httpstatus from "../../../../public/locales/en/httpstatus.json";
import HttpStatusPage from "../httpstatus-page";

vi.mock("@/components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/description-section", () => ({ default: () => null }));
vi.mock("@/components/related-tools", () => ({ default: () => null }));
vi.mock("@/libs/toast", () => ({ showToast: vi.fn() }));

const originalMatchMedia = window.matchMedia;

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
    });
  }
});

afterAll(() => {
  if (originalMatchMedia) {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  } else {
    Reflect.deleteProperty(window, "matchMedia");
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function createRect(top: number): DOMRect {
  return {
    x: 0,
    y: top,
    top,
    bottom: top + 900,
    left: 0,
    right: 1000,
    width: 1000,
    height: 900,
    toJSON: () => ({}),
  };
}

function getScrollTargetTop(call: unknown[]): number | undefined {
  const [first, second] = call;
  if (typeof first === "number" && typeof second === "number") return second;
  if (first && typeof first === "object" && "top" in first) {
    return typeof first.top === "number" ? first.top : undefined;
  }
  return undefined;
}

function renderHttpStatusPage() {
  return render(
    <IntlProvider locale="en" messages={{ httpstatus, common }}>
      <HttpStatusPage />
    </IntlProvider>,
  );
}

it("scrolls back to the first matching row below the sticky header when searching after scrolling past the table top", () => {
  const scrollToSpy = vi.fn();
  vi.stubGlobal("scrollY", 600);
  vi.stubGlobal("scrollTo", scrollToSpy);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    createRect(-320),
  );

  renderHttpStatusPage();
  const search = screen.getByPlaceholderText(httpstatus.searchPlaceholder);
  fireEvent.change(search, { target: { value: "404" } });

  expect(screen.getByText("404")).toBeVisible();
  expect(screen.getByText("Not Found")).toBeVisible();
  expect(screen.queryByText("200")).not.toBeInTheDocument();

  expect(scrollToSpy).toHaveBeenCalled();
  const targetTop = getScrollTargetTop(scrollToSpy.mock.calls.at(-1) ?? []);
  expect(targetTop).toBeDefined();
  expect(targetTop!).toBeGreaterThanOrEqual(0);
  expect(targetTop!).toBeLessThanOrEqual(600 + -320 - 44);
});

it("does not scroll the window when the HTTP status table top is already below the sticky header", () => {
  const scrollToSpy = vi.fn();
  vi.stubGlobal("scrollY", 0);
  vi.stubGlobal("scrollTo", scrollToSpy);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    createRect(160),
  );

  renderHttpStatusPage();
  const search = screen.getByPlaceholderText(httpstatus.searchPlaceholder);
  fireEvent.change(search, { target: { value: "404" } });

  expect(screen.getByText("404")).toBeVisible();
  expect(screen.getByText("Not Found")).toBeVisible();
  expect(scrollToSpy).not.toHaveBeenCalled();
});
