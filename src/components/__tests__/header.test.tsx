// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import common from "../../../public/locales/en/common.json";
import home from "../../../public/locales/en/home.json";
import tools from "../../../public/locales/en/tools.json";
import { PathProvider } from "../../i18n/navigation";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import Header from "../header";

const PINNED_TOOL_PATHS = [
  "/json",
  "/base64",
  "/password",
  "/jwt",
  "/diff",
  "/uuid",
] as const;

const originalShowModal = HTMLDialogElement.prototype.showModal;
const originalClose = HTMLDialogElement.prototype.close;

beforeAll(() => {
  // JSDOM 尚未实现原生 <dialog> 的 showModal/close 方法，测试环境提供最小垫片。
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close(returnValue?: string) {
      if (returnValue !== undefined) this.returnValue = returnValue;
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
});

afterAll(() => {
  HTMLDialogElement.prototype.showModal = originalShowModal;
  HTMLDialogElement.prototype.close = originalClose;
});

function findCommandSwitcher(container: ReturnType<typeof within>) {
  return container
    .queryAllByRole("button")
    .find(
      (button: HTMLElement) => button.getAttribute("aria-haspopup") === "dialog",
    );
}

function renderHeader(path = "/json") {
  return render(
    <IntlProvider locale="en" messages={{ common, home, tools }}>
      <PathProvider path={path}>
        <Header />
      </PathProvider>
    </IntlProvider>,
  );
}

function enableClipboard() {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  return { writeText };
}

function enableFullscreen() {
  const requestFullscreen = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(document, "fullscreenEnabled", {
    configurable: true,
    value: true,
  });
  Object.defineProperty(document.documentElement, "requestFullscreen", {
    configurable: true,
    value: requestFullscreen,
  });
  return { requestFullscreen };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  document.cookie = "okrun:th=; max-age=0; path=/";
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(document, "fullscreenEnabled");
  Reflect.deleteProperty(document.documentElement, "requestFullscreen");
});

it("renders brand link, pinned quick-switch links, command switcher, clear clipboard, and theme toggle", () => {
  const { writeText } = enableClipboard();
  renderHeader("/json");
  const nav = within(screen.getByRole("navigation"));

  expect(nav.getByRole("link", { name: common.nav.brand })).toHaveAttribute(
    "href",
    "/",
  );

  const pinnedHrefs = nav
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"))
    .filter((href) => href !== "/");
  expect(pinnedHrefs).toEqual([...PINNED_TOOL_PATHS]);
  expect(pinnedHrefs.indexOf("/password")).toBeLessThan(
    pinnedHrefs.indexOf("/jwt"),
  );
  expect(pinnedHrefs).not.toContain("/hashing");

  const switcher = findCommandSwitcher(nav);
  expect(switcher).toBeDefined();
  expect(switcher).toBeVisible();
  expect(switcher).toHaveAccessibleName(/tools|switch/i);

  const clearClipboard = nav.getByRole("button", {
    name: common.nav.clearClipboard,
  });
  expect(clearClipboard).toBeVisible();
  fireEvent.click(clearClipboard);
  expect(writeText).toHaveBeenCalledWith("");

  const themeToggle = nav.getByRole("button", {
    name: common.nav.switchToDark,
  });
  expect(themeToggle).toBeVisible();
  fireEvent.click(themeToggle);
  expect(
    nav.getByRole("button", { name: common.nav.switchToLight }),
  ).toBeVisible();
});

it("opens a native dialog command palette from the trigger button and Cmd+K / Ctrl+K", () => {
  const first = renderHeader("/json");
  const nav = within(screen.getByRole("navigation"));
  const switcher = findCommandSwitcher(nav);
  expect(switcher).toBeDefined();
  fireEvent.click(switcher!);

  const openedByClick = screen.getByRole("dialog");
  expect(openedByClick.tagName).toBe("DIALOG");
  expect(openedByClick).toHaveAttribute("open");
  first.unmount();

  const second = renderHeader("/json");
  fireEvent.keyDown(document, { key: "k", metaKey: true });
  const openedByMetaK = screen.getByRole("dialog");
  expect(openedByMetaK.tagName).toBe("DIALOG");
  expect(openedByMetaK).toHaveAttribute("open");
  second.unmount();

  renderHeader("/json");
  fireEvent.keyDown(document, { key: "k", ctrlKey: true });
  const openedByCtrlK = screen.getByRole("dialog");
  expect(openedByCtrlK.tagName).toBe("DIALOG");
  expect(openedByCtrlK).toHaveAttribute("open");
});

it("does not render a Fullscreen button even when fullscreen is enabled", () => {
  enableClipboard();
  enableFullscreen();
  renderHeader("/json");
  const nav = within(screen.getByRole("navigation"));

  expect(
    nav.queryByRole("button", { name: /fullscreen/i }),
  ).not.toBeInTheDocument();
});

it("does not render a clipboard onboarding dialog on mount even with recent tools and clipboard support", () => {
  enableClipboard();
  localStorage.setItem(STORAGE_KEYS.recentTools, JSON.stringify(["json"]));
  renderHeader("/json");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: common.nav.clearClipboard }),
  ).toBeVisible();
});

it("omits Clear clipboard when clipboard API is unavailable while keeping theme toggle and command switcher", () => {
  renderHeader("/json");
  const nav = within(screen.getByRole("navigation"));

  expect(
    nav.queryByRole("button", { name: common.nav.clearClipboard }),
  ).not.toBeInTheDocument();
  expect(
    nav.getByRole("button", { name: common.nav.switchToDark }),
  ).toBeVisible();
  const switcher = findCommandSwitcher(nav);
  expect(switcher).toBeDefined();
  expect(switcher).toBeVisible();
  expect(switcher).toHaveAccessibleName(/tools|switch/i);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("displays homepage-style monospace sample previews instead of raw route paths in the command palette", () => {
  renderHeader("/json");
  const nav = within(screen.getByRole("navigation"));
  const switcher = findCommandSwitcher(nav);
  expect(switcher).toBeDefined();
  fireEvent.click(switcher!);

  const dialog = within(screen.getByRole("dialog"));
  const expectations = [
    { path: "/json", sample: home.samples.json },
    { path: "/base64", sample: home.samples.base64 },
    { path: "/password", sample: home.samples.password },
  ] as const;

  for (const { path, sample } of expectations) {
    const matchingOptions = dialog
      .getAllByRole("option")
      .filter((option) => option.getAttribute("href") === path);
    expect(matchingOptions.length).toBeGreaterThan(0);

    for (const option of matchingOptions) {
      const sampleEl = within(option).getByText(sample);
      expect(sampleEl).toBeVisible();
      expect(sampleEl.tagName).toBe("CODE");
      expect(within(option).queryByText(path)).not.toBeInTheDocument();
    }
    expect(dialog.queryByText(path)).not.toBeInTheDocument();
  }
});
