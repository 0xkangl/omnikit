// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../../public/locales/en/common.json";
import htmlcode from "../../../../public/locales/en/htmlcode.json";
import HtmlCodePage from "../htmlcode-page";

vi.mock("@/components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/description-section", () => ({ default: () => null }));
vi.mock("@/components/related-tools", () => ({ default: () => null }));
vi.mock("@/libs/toast", () => ({ showToast: vi.fn() }));

function renderHtmlCodePage() {
  return render(
    <IntlProvider locale="en" messages={{ htmlcode, common }}>
      <HtmlCodePage />
    </IntlProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  Reflect.deleteProperty(navigator, "clipboard");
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

it("encodes HTML characters and decodes HTML entities in the compact encoder/decoder bar", () => {
  renderHtmlCodePage();
  const plainInput = screen.getByRole("textbox", {
    name: /plain|raw|unescaped/i,
  });
  const entityInput = screen.getByRole("textbox", {
    name: /encoded|entit|escaped/i,
  });

  fireEvent.change(plainInput, {
    target: { value: '<div class="a">&</div>' },
  });
  expect(entityInput).toHaveValue(
    "&lt;div class=&quot;a&quot;&gt;&amp;&lt;/div&gt;",
  );

  fireEvent.change(entityInput, {
    target: { value: "&lt;span&gt;&amp;&copy;&lt;/span&gt;" },
  });
  expect(plainInput).toHaveValue("<span>&©</span>");
});

it("filters the entity reference table immediately and omits A–Z anchor jump links", () => {
  renderHtmlCodePage();
  const activePanel = within(screen.getByRole("tabpanel"));

  expect(document.querySelector('a[href="#letters-A"]')).toBeNull();
  expect(activePanel.queryByRole("link", { name: "A" })).not.toBeInTheDocument();

  const search = activePanel.getByPlaceholderText(htmlcode.searchPlaceholder);
  fireEvent.change(search, { target: { value: "N-tilde" } });

  expect(activePanel.getByText("&Ntilde;")).toBeVisible();
  expect(activePanel.getByText("Capital N-tilde")).toBeVisible();
  expect(activePanel.queryByText("Capital M")).not.toBeInTheDocument();
});

it("copies the entity string to clipboard when clicking a copyable entity code cell", () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });

  renderHtmlCodePage();
  const activePanel = within(screen.getByRole("tabpanel"));
  const search = activePanel.getByPlaceholderText(htmlcode.searchPlaceholder);
  fireEvent.change(search, { target: { value: "N-tilde" } });

  fireEvent.click(activePanel.getByText("&Ntilde;"));
  expect(writeText).toHaveBeenCalledWith("&Ntilde;");
});

it("scrolls the window back below the sticky header when searching after scrolling past the table top", () => {
  const scrollToSpy = vi.fn();
  vi.stubGlobal("scrollY", 600);
  vi.stubGlobal("scrollTo", scrollToSpy);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    createRect(-320),
  );

  renderHtmlCodePage();
  const activePanel = within(screen.getByRole("tabpanel"));
  const search = activePanel.getByPlaceholderText(htmlcode.searchPlaceholder);
  fireEvent.change(search, { target: { value: "N-tilde" } });

  expect(activePanel.getByText("&Ntilde;")).toBeVisible();
  expect(scrollToSpy).toHaveBeenCalled();
  const targetTop = getScrollTargetTop(scrollToSpy.mock.calls.at(-1) ?? []);
  expect(targetTop).toBeDefined();
  expect(targetTop!).toBeGreaterThanOrEqual(0);
  expect(targetTop!).toBeLessThanOrEqual(600 + -320 - 44);
});

it("does not scroll the window when the table top is already below the sticky header", () => {
  const scrollToSpy = vi.fn();
  vi.stubGlobal("scrollY", 0);
  vi.stubGlobal("scrollTo", scrollToSpy);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    createRect(160),
  );

  renderHtmlCodePage();
  const activePanel = within(screen.getByRole("tabpanel"));
  const search = activePanel.getByPlaceholderText(htmlcode.searchPlaceholder);
  fireEvent.change(search, { target: { value: "N-tilde" } });

  expect(activePanel.getByText("&Ntilde;")).toBeVisible();
  expect(scrollToSpy).not.toHaveBeenCalled();
});
