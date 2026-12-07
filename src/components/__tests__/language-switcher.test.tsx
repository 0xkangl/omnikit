// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import LanguageSwitcher from "../language_switcher";

const replace = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/json",
  useRouter: () => ({ replace }),
}));
vi.mock("use-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("offers the supported languages and keeps the current tool, query and fragment when switching", async () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  window.history.replaceState(null, "", "/json?mode=tree#guide");
  render(<LanguageSwitcher />);
  fireEvent.click(screen.getByRole("button", { name: "language" }));
  const options = await screen.findAllByRole("menuitem");
  expect(new Set(options.map((option) => option.textContent))).toEqual(
    new Set(["English", "简体中文", "繁體中文"]),
  );
  fireEvent.click(screen.getByRole("menuitem", { name: "繁體中文" }));
  expect(replace).toHaveBeenCalledWith("/json?mode=tree#guide", { locale: "zh-hant" });
});
