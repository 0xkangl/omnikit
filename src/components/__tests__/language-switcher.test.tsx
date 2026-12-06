// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import LanguageSwitcher from "../language_switcher";

const replace = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/cron",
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

it("switches language while keeping the current tool, query and fragment", async () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  window.history.replaceState(null, "", "/cron?expr=123#builder");
  render(<LanguageSwitcher />);
  fireEvent.click(screen.getByRole("button", { name: "language" }));
  fireEvent.click(await screen.findByText("日本語"));
  expect(replace).toHaveBeenCalledWith("/cron?expr=123#builder", { locale: "ja" });
});
