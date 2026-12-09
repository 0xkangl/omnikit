// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../../public/locales/en/common.json";
import urlencoder from "../../../../public/locales/en/urlencoder.json";
import { showToast } from "@/libs/toast";
import UrlencoderPage from "../urlencoder-page";

vi.mock("@/components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/related-tools", () => ({ default: () => null }));
vi.mock("@/libs/toast", () => ({ showToast: vi.fn() }));

function renderUrlencoderPage() {
  return render(
    <IntlProvider locale="en" messages={{ urlencoder, common }}>
      <UrlencoderPage />
    </IntlProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("live-encodes and live-decodes in Component mode by default", () => {
  renderUrlencoderPage();
  const plain = screen.getByPlaceholderText<HTMLTextAreaElement>(
    urlencoder.plainTextPlaceholder,
  );
  const encoded = screen.getByPlaceholderText<HTMLTextAreaElement>(
    urlencoder.encodedOutput,
  );

  fireEvent.change(plain, { target: { value: "hello world&a=1" } });
  expect(encoded.value).toBe("hello%20world%26a%3D1");

  fireEvent.change(encoded, { target: { value: "a%2Fb%20c" } });
  expect(plain.value).toBe("a/b c");
});

it("encodes spaces as + in Form mode", () => {
  renderUrlencoderPage();
  const plain = screen.getByPlaceholderText<HTMLTextAreaElement>(
    urlencoder.plainTextPlaceholder,
  );
  const encoded = screen.getByPlaceholderText<HTMLTextAreaElement>(
    urlencoder.encodedOutput,
  );

  fireEvent.change(plain, { target: { value: "hello world&a=1" } });
  fireEvent.click(
    screen.getByRole("radio", { name: urlencoder.mode.form }),
  );
  expect(encoded.value).toBe("hello+world%26a%3D1");
});

it("supports explicit Encode and Decode buttons including invalid percent-encoding feedback", () => {
  renderUrlencoderPage();
  const plain = screen.getByPlaceholderText<HTMLTextAreaElement>(
    urlencoder.plainTextPlaceholder,
  );
  const encoded = screen.getByPlaceholderText<HTMLTextAreaElement>(
    urlencoder.encodedOutput,
  );

  fireEvent.change(plain, { target: { value: "hello world&a=1" } });
  fireEvent.click(screen.getByRole("button", { name: common.encode }));
  expect(encoded.value).toBe("hello%20world%26a%3D1");

  fireEvent.change(encoded, { target: { value: "a%2Fb%20c" } });
  fireEvent.click(screen.getByRole("button", { name: common.decode }));
  expect(plain.value).toBe("a/b c");

  fireEvent.change(encoded, { target: { value: "%E0%A4%A" } });
  vi.mocked(showToast).mockClear();
  fireEvent.click(screen.getByRole("button", { name: common.decode }));
  expect(
    vi
      .mocked(showToast)
      .mock.calls.some(
        ([message, kind]) =>
          message === urlencoder.decodeFailed && kind === "danger",
      ),
  ).toBe(true);
});
