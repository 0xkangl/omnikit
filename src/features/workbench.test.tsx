// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "use-intl";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import common from "../../public/locales/en/common.json";
import home from "../../public/locales/en/home.json";
import json from "../../public/locales/en/json.json";
import tools from "../../public/locales/en/tools.json";
import { PathProvider } from "../i18n/navigation";
import { STORAGE_KEYS } from "../libs/storage-keys";
import { TOOL_PATHS } from "../libs/tools";
import HomePage from "./home-page";
import JsonPage from "./json/json-page";

const PINNED_TOOL_PATHS = [
  "/json",
  "/base64",
  "/password",
  "/jwt",
  "/diff",
  "/uuid",
] as const;

function renderPage(path: "/" | "/json") {
  render(
    <IntlProvider locale="en" messages={{ common, home, json, tools }}>
      <PathProvider path={path}>{path === "/" ? <HomePage /> : <JsonPage />}</PathProvider>
    </IntlProvider>
  );
}

// JSDOM 缺少布局和滚动；箭头键的原生文本选择仍由 user-event 模拟。
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
});

afterAll(() => Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView"));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it("offers a native link to every registered tool in the home directory", () => {
  renderPage("/");
  const paths = screen.getAllByRole("link").map(link => link.getAttribute("href"));
  expect(paths).toEqual(expect.arrayContaining([...TOOL_PATHS]));
});

it("keeps product cards on the homepage without repeating them in the footer", () => {
  renderPage("/");
  const section = screen.getByRole("heading", { name: common.products.more }).closest("section");
  expect(section).not.toBeNull();
  const cards = within(section!).getAllByRole("link");
  expect(cards.map((link) => link.getAttribute("href"))).toEqual([
    "https://sqlite.omnikit.run/",
    "https://preflight.omnikit.run/",
    "https://tabstation.omnikit.run/",
  ]);

  const footer = within(screen.getByRole("contentinfo"));
  expect(footer.queryByRole("navigation", { name: "OmniKit Products" })).not.toBeInTheDocument();
  expect(footer.getByRole("link", { name: "0xkangl" })).toHaveAttribute("href", "https://0xkangl.com");
  expect(footer.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "https://0xkangl.com",
    "/tnc/terms",
    "/tnc/privacy",
    "mailto:contact@omnikit.run",
  ]);
});

it("opens the first search result on Enter and leaves IME confirmation alone", async () => {
  const user = userEvent.setup();
  renderPage("/");
  const input = screen.getByRole("combobox");
  await user.type(input, "json");
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  expect(localStorage.getItem(STORAGE_KEYS.recentTools)).toBeNull();

  await user.keyboard("{Enter}");
  expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.recentTools) ?? "[]")[0]).toBe("json");
});

it("preserves native left and right caret movement while editing a query", async () => {
  const user = userEvent.setup();
  renderPage("/");
  const input = screen.getByRole<HTMLInputElement>("combobox");
  await user.type(input, "json");
  await user.keyboard("{ArrowLeft}");
  expect(input.selectionStart).toBe(3);
  await user.keyboard("{ArrowRight}");
  expect(input.selectionStart).toBe(4);
});

it("uses the directory search without a duplicate command switcher in home navigation while exposing brand and quick-switch links", () => {
  renderPage("/");
  const nav = within(
    screen.getByRole("navigation", { name: common.nav.mainNavigation }),
  );
  expect(screen.getByRole("combobox", { name: home.searchPlaceholder })).toBeVisible();
  const switcher = nav
    .queryAllByRole("button")
    .find((button) => button.getAttribute("aria-haspopup") === "dialog");
  expect(switcher).toBeUndefined();
  expect(nav.getByRole("link", { name: common.nav.brand })).toHaveAttribute("href", "/");
  const pinnedHrefs = nav
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"))
    .filter((href) => href !== "/");
  expect(pinnedHrefs).toEqual([...PINNED_TOOL_PATHS]);
  expect(pinnedHrefs.indexOf("/password")).toBeLessThan(
    pinnedHrefs.indexOf("/jwt"),
  );
  expect(pinnedHrefs).not.toContain("/hashing");
});

it("lists Password Generator before JWT Debugger in the home Security & Crypto category", () => {
  renderPage("/");
  const securityHeading = screen.getByRole("heading", {
    level: 2,
    name: new RegExp(tools.categories.security),
  });
  const securitySection = securityHeading.closest("section");
  expect(securitySection).not.toBeNull();

  const securityHrefs = within(securitySection!)
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));
  expect(securityHrefs).toContain("/password");
  expect(securityHrefs).toContain("/jwt");
  expect(securityHrefs.indexOf("/password")).toBeLessThan(
    securityHrefs.indexOf("/jwt"),
  );
});

it("renders the home directory without Grouped or All view-mode toggle buttons", () => {
  renderPage("/");
  expect(screen.queryByRole("button", { name: /^grouped$/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^all$/i })).not.toBeInTheDocument();
});

it("shows JSON help immediately without a collapsible guide", () => {
  renderPage("/json");

  const definition = screen.getByText(json.descriptions.aeoDefinition);
  expect(definition).toBeVisible();
  expect(definition.closest("details")).toBeNull();
  expect(screen.getByRole("heading", { name: json.descriptions.whatIsTitle })).toBeVisible();
});

it("copies pretty-printed and minified JSON while retaining the original input", async () => {
  const user = userEvent.setup();
  renderPage("/json");
  const input = screen.getByRole("textbox", { name: /input/i });
  const source = '{"active":false,"count":0}';
  fireEvent.change(input, { target: { value: source } });
  await user.click(screen.getByRole("button", { name: /^format json$/i }));
  await user.click(screen.getByRole("button", { name: /^copy json$/i }));
  expect(await navigator.clipboard.readText()).toBe(JSON.stringify(JSON.parse(source), null, 2));
  expect(screen.getByRole("button", { name: /^copied$/i })).toBeVisible();
  await user.click(screen.getByRole("button", { name: /^minify( json)?$/i }));
  await user.click(screen.getByRole("button", { name: /^copy json$|^copied$/i }));
  expect(await navigator.clipboard.readText()).toBe(source);
  expect(input).toHaveValue(source);
});

it("shows a top-level null in the output instead of an empty object", async () => {
  const user = userEvent.setup();
  renderPage("/json");
  const input = screen.getByRole("textbox", { name: /input/i });
  fireEvent.change(input, { target: { value: "null" } });
  await user.click(screen.getByRole("button", { name: /^format json$/i }));
  const output = within(screen.getByRole("region", { name: /output/i }));
  expect(output.getByText("null")).toBeVisible();
});

it("does not render a Back to top button even while scrolled down", () => {
  renderPage("/");
  expect(screen.queryByRole("button", { name: /back to top/i })).not.toBeInTheDocument();
  vi.stubGlobal("scrollY", 650);
  try {
    fireEvent.scroll(window);
    expect(screen.queryByRole("button", { name: /back to top/i })).not.toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});
