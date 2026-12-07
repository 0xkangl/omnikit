// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import MarkdownPage from "@/features/markdown/markdown-page";
import { exportPng } from "../markdown/export";

vi.mock("use-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../components/description-section", () => ({ default: () => null }));
vi.mock("../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("../toast", () => ({ showToast: vi.fn() }));
vi.mock("../markdown/export", async (importOriginal) => ({
  ...await importOriginal<typeof import("../markdown/export")>(),
  downloadMd: vi.fn(),
  exportPng: vi.fn(),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it("offers Markdown download and PNG export without a PDF export action", async () => {
  render(createElement(MarkdownPage));
  fireEvent.click(screen.getByRole("button", { name: "edit" }));
  fireEvent.change(screen.getByPlaceholderText("placeholder"), {
    target: { value: "# Report" },
  });

  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "downloadFile" })
      .disabled,
  ).toBe(false);
  await waitFor(() => {
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "exportPng" })
        .disabled,
    ).toBe(false);
  });
  expect(screen.queryByRole("button", { name: "exportPdf" })).toBeNull();
});

it("gates remote images in both the preview and the PNG export source", async () => {
  const capture = vi.mocked(exportPng).mockResolvedValue(undefined);
  render(createElement(MarkdownPage));
  fireEvent.click(screen.getByRole("button", { name: "edit" }));
  const source = "![Remote chart](//example.test/chart.png)";
  fireEvent.change(screen.getByPlaceholderText("placeholder"), { target: { value: source } });
  fireEvent.click(screen.getByRole("button", { name: "preview" }));
  await screen.findByText("Remote chart");
  expect(screen.queryByRole("img", { name: "Remote chart" })).toBeNull();

  const permission = screen.getByRole<HTMLInputElement>("checkbox", { name: "allowRemoteImages" });
  expect(permission.checked).toBe(false);
  fireEvent.click(permission);
  expect((await screen.findByRole("img", { name: "Remote chart" })).getAttribute("src")).toBe(
    "//example.test/chart.png"
  );

  fireEvent.click(permission);
  expect(screen.queryByRole("img", { name: "Remote chart" })).toBeNull();
  await screen.findByText("Remote chart");
  fireEvent.click(screen.getByRole("button", { name: "exportPng" }));
  await waitFor(() => expect(capture).toHaveBeenCalledOnce());
  expect(capture.mock.calls[0][0].querySelector("img")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "edit" }));
  expect(screen.getByPlaceholderText<HTMLTextAreaElement>("placeholder").value).toBe(source);
});

it("withholds exports of a previous revision while the next preview is pending", async () => {
  render(createElement(MarkdownPage));
  fireEvent.click(screen.getByRole("button", { name: "split" }));
  const editor = screen.getByPlaceholderText("placeholder");
  fireEvent.change(editor, { target: { value: "# First revision" } });
  await screen.findByRole("heading", { name: "First revision" });
  const copy = screen.getByRole("button", { name: "copyHtml" });
  const png = screen.getByRole("button", { name: "exportPng" });
  expect(copy).toBeEnabled();
  expect(png).toBeEnabled();

  fireEvent.change(editor, { target: { value: "# Latest revision" } });
  expect.soft(copy).toBeDisabled();
  expect.soft(png).toBeDisabled();
  await screen.findByRole("heading", { name: "Latest revision" });
  expect(copy).toBeEnabled();
  expect(png).toBeEnabled();
});
