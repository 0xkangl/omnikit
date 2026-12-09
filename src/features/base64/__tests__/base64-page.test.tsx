// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import base64 from "../../../../public/locales/en/base64.json";
import common from "../../../../public/locales/en/common.json";
import { showToast } from "@/libs/toast";
import Base64Page from "../base64-page";

vi.mock("@/components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/description-section", () => ({ default: () => null }));
vi.mock("@/components/related-tools", () => ({ default: () => null }));
vi.mock("@/libs/toast", () => ({ showToast: vi.fn() }));

function renderBase64Page() {
  return render(
    <IntlProvider locale="en" messages={{ base64, common }}>
      <Base64Page />
    </IntlProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("live-encodes trimmed UTF-8 input and live-decodes Base64 without button clicks", () => {
  renderBase64Page();
  const plain = screen.getByPlaceholderText<HTMLTextAreaElement>(
    base64.plainTextPlaceholder,
  );
  const encoded = screen.getByPlaceholderText<HTMLTextAreaElement>(
    base64.encodedOutput,
  );

  fireEvent.change(plain, { target: { value: "  中文  " } });
  expect(encoded.value).toBe("5Lit5paH");

  fireEvent.change(encoded, { target: { value: "Y2Fmw6k=" } });
  expect(plain.value).toBe("café");
});

it("supports explicit Encode and Decode buttons including invalid Base64 error feedback", () => {
  renderBase64Page();
  const plain = screen.getByPlaceholderText<HTMLTextAreaElement>(
    base64.plainTextPlaceholder,
  );
  const encoded = screen.getByPlaceholderText<HTMLTextAreaElement>(
    base64.encodedOutput,
  );

  fireEvent.change(plain, { target: { value: "  中文  " } });
  fireEvent.click(screen.getByRole("button", { name: common.encode }));
  expect(encoded.value).toBe("5Lit5paH");

  fireEvent.change(encoded, { target: { value: "Y2Fmw6k=" } });
  fireEvent.click(screen.getByRole("button", { name: common.decode }));
  expect(plain.value).toBe("café");

  fireEvent.change(encoded, { target: { value: "!!!not-valid-base64!!!" } });
  vi.mocked(showToast).mockClear();
  fireEvent.click(screen.getByRole("button", { name: common.decode }));
  expect(
    vi
      .mocked(showToast)
      .mock.calls.some(
        ([message, kind]) =>
          message === common.invalidInput && kind === "danger",
      ),
  ).toBe(true);
});
