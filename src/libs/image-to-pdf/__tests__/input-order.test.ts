// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ImageToPdfPage from "@/features/image-to-pdf/image-to-pdf-page";
import { imagesToPdf } from "../main";

vi.mock("use-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values && key === "adjustedSpacing" ? `${key} ${values.margin} ${values.gap}` : key,
  useFormatter: () => ({
    number: (value: number, options: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat("en", options).format(value),
  }),
}));
vi.mock("../../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../../components/privacy-banner", () => ({ default: () => null }));
vi.mock("../../../components/description-section", () => ({ default: () => null }));
vi.mock(import("../main"), async (importOriginal) => ({
  ...(await importOriginal()),
  imagesToPdf: vi.fn(async () => new Uint8Array()),
}));

function bitmap() {
  return { width: 100, height: 60, close: vi.fn() };
}

function deferredBitmap() {
  let finish!: (image: ReturnType<typeof bitmap>) => void;
  const promise = new Promise<ReturnType<typeof bitmap>>((resolve) => {
    finish = resolve;
  });
  return { promise, resolve: finish };
}

async function selectImage(name: string, value: number) {
  const file = Object.assign(new File([new Uint8Array([value])], name, { type: "image/png" }), {
    arrayBuffer: async () => Uint8Array.of(value).buffer,
  });
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
}

beforeEach(() => {
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL() {
        return "blob:preview";
      }
      static revokeObjectURL() {}
    }
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({ fillRect() {}, strokeRect() {}, drawImage() {} }) as unknown as CanvasRenderingContext2D
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("waits for all pending selections and exports their pages in selection order", async () => {
  const slow = deferredBitmap();
  vi.stubGlobal("createImageBitmap", (file: File) =>
    file.name === "second.png" ? slow.promise : Promise.resolve(bitmap())
  );
  render(createElement(ImageToPdfPage), { reactStrictMode: true });
  await selectImage("first.png", 1);
  await selectImage("second.png", 2);
  await selectImage("third.png", 3);
  const generate = screen.getByRole<HTMLButtonElement>("button", { name: "generatePdf" });
  expect(generate.disabled).toBe(true);
  fireEvent.click(generate);
  expect(imagesToPdf).not.toHaveBeenCalled();

  await act(async () => slow.resolve(bitmap()));
  expect(generate.disabled).toBe(false);
  await act(async () => {
    fireEvent.click(generate);
  });
  const [inputs] = vi.mocked(imagesToPdf).mock.calls[0];
  expect(inputs.map((image) => new Uint8Array(image.data)[0])).toEqual([1, 2, 3]);
});

it("shows applied margin and gap only when the auto page needs an adjustment", async () => {
  vi.stubGlobal("createImageBitmap", async () => ({ ...bitmap(), width: 1, height: 1 }));
  render(createElement(ImageToPdfPage));
  await selectImage("tiny.png", 1);
  expect(screen.queryByText(/^adjustedSpacing/)).toBeNull();

  const size = screen.getByRole("option", { name: "pageSizeAuto" }).closest("select")!;
  const layout = screen.getByRole("option", { name: "layoutGrid9" }).closest("select")!;
  fireEvent.change(size, { target: { value: "auto" } });
  fireEvent.change(layout, { target: { value: "grid-9" } });

  expect(screen.getByText("adjustedSpacing 0.179 0.071")).toBeTruthy();
});

it.each(["clear", "unmount"])("releases late image decodes after %s", async (action) => {
  const slow = deferredBitmap();
  const stale = bitmap();
  vi.stubGlobal("createImageBitmap", (file: File) =>
    file.name === "stale.png" ? slow.promise : Promise.resolve(bitmap())
  );
  const view = render(createElement(ImageToPdfPage), { reactStrictMode: true });
  await selectImage("first.png", 1);
  await selectImage("stale.png", 2);
  if (action === "clear") {
    fireEvent.click(screen.getByRole("button", { name: "clearAll" }));
    await selectImage("replacement.png", 3);
  } else {
    view.unmount();
  }

  await act(async () => slow.resolve(stale));
  expect(stale.close).toHaveBeenCalledOnce();
  if (action === "clear") {
    const thumbnails = screen.getAllByRole("button", { name: /^Page / });
    expect(thumbnails.map((item) => item.getAttribute("aria-label"))).toEqual([
      "Page 1: replacement.png",
    ]);
  }
});
