// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import Base64Page from "../base64-page";

vi.mock("use-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/description-section", () => ({ default: () => null }));
vi.mock("@/components/privacy-banner", () => ({ default: () => null }));
vi.mock("@/components/related-tools", () => ({ default: () => null }));
vi.mock("@/libs/toast", () => ({ showToast: vi.fn() }));

afterEach(cleanup);

it("encodes trimmed UTF-8 input and decodes new Base64 input", () => {
  render(<Base64Page />);
  const plain = screen.getByPlaceholderText<HTMLTextAreaElement>("plainTextPlaceholder");
  const encoded = screen.getByPlaceholderText<HTMLTextAreaElement>("encodedOutput");
  fireEvent.change(plain, { target: { value: "  中文  " } });
  fireEvent.click(screen.getByRole("button", { name: "encode" }));
  expect(encoded.value).toBe("5Lit5paH");
  fireEvent.change(encoded, { target: { value: "Y2Fmw6k=" } });
  fireEvent.click(screen.getByRole("button", { name: "decode" }));
  expect(plain.value).toBe("café");
});
