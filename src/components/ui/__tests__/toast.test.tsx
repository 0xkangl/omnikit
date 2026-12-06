// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Providers } from "../../../app/providers";
import { showToast } from "../../../libs/toast";

vi.mock("use-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false }));
  render(<Providers>{null}</Providers>);
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("replaces a grouped toast and gives its replacement a full timeout", () => {
  act(() => showToast("First result", "info", 1000, "generated"));
  expect(screen.getByText("First result")).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(600));
  act(() => showToast("Updated result", "info", 1000, "generated"));
  expect(screen.queryByText("First result")).not.toBeInTheDocument();
  expect(screen.getByText("Updated result")).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(400));
  expect(screen.getByText("Updated result")).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(600));
  expect(screen.queryByText("Updated result")).not.toBeInTheDocument();
});

it("keeps ungrouped notifications and other groups when a group is updated", () => {
  act(() => {
    showToast("Copied", "success");
    showToast("Copied", "success");
    showToast("Saved", "success", 1000, "save");
    showToast("Generating", "info", 1000, "generate");
    showToast("Generated", "success", 1000, "generate");
  });

  expect(screen.getAllByText("Copied")).toHaveLength(2);
  expect(screen.getByText("Saved")).toBeInTheDocument();
  expect(screen.queryByText("Generating")).not.toBeInTheDocument();
  expect(screen.getByText("Generated")).toBeInTheDocument();
});
