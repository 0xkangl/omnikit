// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import ascii from "../../../../public/locales/en/ascii.json";
import common from "../../../../public/locales/en/common.json";
import AsciiPage from "../ascii-page";

vi.mock("@/components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/description-section", () => ({ default: () => null }));
vi.mock("@/components/related-tools", () => ({ default: () => null }));
vi.mock("@/libs/toast", () => ({ showToast: vi.fn() }));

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

function renderAsciiPage() {
  return render(
    <IntlProvider locale="en" messages={{ ascii, common }}>
      <AsciiPage />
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

  renderAsciiPage();
  const search = screen.getByPlaceholderText(ascii.searchPlaceholder);
  fireEvent.change(search, { target: { value: "65" } });

  const entityCell = screen.getByText("&#65;");
  const row = entityCell.closest("tr");
  expect(row).not.toBeNull();
  expect(within(row!).getByText("65")).toBeVisible();
  expect(within(row!).getByText("A")).toBeVisible();
  expect(screen.queryByText("&#33;")).not.toBeInTheDocument();

  expect(scrollToSpy).toHaveBeenCalled();
  const targetTop = getScrollTargetTop(scrollToSpy.mock.calls.at(-1) ?? []);
  expect(targetTop).toBeDefined();
  expect(targetTop!).toBeGreaterThanOrEqual(0);
  expect(targetTop!).toBeLessThanOrEqual(600 + -320 - 44);
});

it("does not scroll the window when the ASCII table top is already below the sticky header", () => {
  const scrollToSpy = vi.fn();
  vi.stubGlobal("scrollY", 0);
  vi.stubGlobal("scrollTo", scrollToSpy);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    createRect(160),
  );

  renderAsciiPage();
  const search = screen.getByPlaceholderText(ascii.searchPlaceholder);
  fireEvent.change(search, { target: { value: "65" } });

  expect(screen.getByText("&#65;")).toBeVisible();
  expect(scrollToSpy).not.toHaveBeenCalled();
});
