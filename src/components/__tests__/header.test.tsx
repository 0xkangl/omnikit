// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../public/locales/en/common.json";
import { PathProvider } from "../../i18n/navigation";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import Header from "../header";

function renderHeader() {
  return render(
    <IntlProvider locale="en" messages={{ common }}>
      <PathProvider path="/json">
        <Header position="sticky" />
      </PathProvider>
    </IntlProvider>,
  );
}

function enableShortcuts() {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const requestFullscreen = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  Object.defineProperty(document, "fullscreenEnabled", {
    configurable: true,
    value: true,
  });
  Object.defineProperty(document.documentElement, "requestFullscreen", {
    configurable: true,
    value: requestFullscreen,
  });
  return { writeText, requestFullscreen };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(document, "fullscreenEnabled");
  Reflect.deleteProperty(document.documentElement, "requestFullscreen");
});

it("exposes three named icon shortcuts with hover hints alongside Tools", () => {
  const { writeText, requestFullscreen } = enableShortcuts();
  renderHeader();
  const nav = within(screen.getByRole("navigation"));

  expect(nav.getByRole("button", { name: "Tools" })).toBeVisible();
  for (const name of ["Clear clipboard", "Fullscreen", "Switch to dark mode"]) {
    const control = nav.getByRole("button", { name });
    expect(control).toBeVisible();
    expect(control).toHaveAttribute("title", name);
    expect(control.textContent?.trim()).toBe("");
  }
  fireEvent.click(nav.getByRole("button", { name: "Clear clipboard" }));
  fireEvent.click(nav.getByRole("button", { name: "Fullscreen" }));
  expect(writeText).toHaveBeenCalledWith("");
  expect(requestFullscreen).toHaveBeenCalledOnce();
});

it("remembers dismissal of clipboard guidance across visits", () => {
  enableShortcuts();
  localStorage.setItem(STORAGE_KEYS.recentTools, JSON.stringify(["json"]));
  const firstVisit = renderHeader();
  const guidance = screen.getByRole("dialog", { name: /clear clipboard/i });
  fireEvent.click(within(guidance).getByRole("button", { name: "Got it" }));
  expect(guidance).not.toBeInTheDocument();

  firstVisit.unmount();
  renderHeader();
  expect(
    screen.queryByRole("dialog", { name: /clear clipboard/i }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Clear clipboard" })).toBeVisible();
});

it("keeps theme and Tools available when fullscreen and clipboard are unavailable", () => {
  renderHeader();
  const nav = within(screen.getByRole("navigation"));
  expect(
    nav.queryByRole("button", { name: "Fullscreen" }),
  ).not.toBeInTheDocument();
  expect(
    nav.queryByRole("button", { name: "Clear clipboard" }),
  ).not.toBeInTheDocument();
  expect(
    nav.getByRole("button", { name: "Switch to dark mode" }),
  ).toBeVisible();
  expect(nav.getByRole("button", { name: "Tools" })).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
