// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { render, act } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CronPage from "@/features/cron/cron-page";
import { STORAGE_KEYS } from "../../storage-keys";

vi.mock("use-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));
vi.mock("../../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../../components/ui/accordion", () => ({ Accordion: () => null }));
vi.mock("../../../components/ui/tabs", () => ({ NeonTabs: () => null }));

afterEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.useRealTimers();
});

it("renders identical server output at different reference dates until the local clock is available", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2025-04-01T23:59:00Z"));
  const first = renderToString(createElement(CronPage));
  vi.setSystemTime(new Date("2026-07-31T00:01:00Z"));
  expect(renderToString(createElement(CronPage))).toBe(first);
});

it.each([false, true])(
  "restores the chosen configuration before persisting (shared URL: %s)",
  (share) => {
    vi.useFakeTimers();
    const stored = { mode: "spring", expression: "0 20 8 * * *", timezone: "utc" };
    const linked = { mode: "standard", expression: "0 12 * * *", timezone: "utc" };
    localStorage.setItem(STORAGE_KEYS.cron, JSON.stringify(stored));
    if (share) window.history.replaceState(null, "", "/cron?expr=0+12+*+*+*&tz=utc");
    const view = render(createElement(CronPage));
    try {
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.cron)!)).toEqual(share ? linked : stored);
      expect(view.container.querySelectorAll("tbody tr")).toHaveLength(5);
    } finally {
      view.unmount();
    }
  }
);
